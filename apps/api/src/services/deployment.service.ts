/**
 * src/services/deployment.service.ts
 *
 * User-scoped deployment and build-log persistence. Deployment records are
 * created by an authorized internal ingestion endpoint; no provider API is
 * called from this service.
 */

import {
  BuildLogLevel as PrismaBuildLogLevel,
  DeploymentEnvironment as PrismaDeploymentEnvironment,
  DeploymentStatus as PrismaDeploymentStatus,
  DeploymentTrigger as PrismaDeploymentTrigger,
  Prisma,
} from '@prisma/client';

import { prisma } from '../config/prisma';
import { createAlertForEvent } from './alert.service';
import type {
  BuildLogInput,
  BuildLogResponse,
  CreateDeploymentInput,
  DeploymentDetail,
  DeploymentResponse,
  DeploymentStatusCounts,
  ListBuildLogsQuery,
  ListDeploymentsQuery,
} from '../types/deployment.types';
import { ApiError } from '../utils/ApiError';
import { buildPagination, parsePagination } from '../utils/pagination';

const deploymentSelect = {
  id: true,
  projectId: true,
  providerDeploymentId: true,
  status: true,
  environment: true,
  branch: true,
  commitMessage: true,
  commitHash: true,
  triggerType: true,
  deploymentUrl: true,
  startedAt: true,
  completedAt: true,
  duration: true,
  createdAt: true,
  updatedAt: true,
  project: {
    select: {
      id: true,
      userId: true,
      name: true,
      repositoryName: true,
      productionDomain: true,
      provider: true,
    },
  },
} as const;

type DeploymentRecord = Prisma.DeploymentGetPayload<{ select: typeof deploymentSelect }>;

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toDeploymentResponse(deployment: DeploymentRecord): DeploymentResponse {
  const computedDuration =
    deployment.duration ??
    (deployment.completedAt
      ? Math.max(
          0,
          Math.round((deployment.completedAt.getTime() - deployment.startedAt.getTime()) / 1000)
        )
      : null);

  return {
    id: deployment.id,
    projectId: deployment.projectId,
    project: {
      id: deployment.project.id,
      name: deployment.project.name,
      repositoryName: deployment.project.repositoryName,
      productionDomain: deployment.project.productionDomain,
      provider: deployment.project.provider,
    },
    providerDeploymentId: deployment.providerDeploymentId,
    status: deployment.status,
    environment: deployment.environment,
    branch: deployment.branch,
    commitMessage: deployment.commitMessage,
    commitHash: deployment.commitHash,
    triggerType: deployment.triggerType,
    deploymentUrl: deployment.deploymentUrl,
    startedAt: deployment.startedAt.toISOString(),
    completedAt: iso(deployment.completedAt),
    duration: computedDuration,
    createdAt: deployment.createdAt.toISOString(),
    updatedAt: deployment.updatedAt.toISOString(),
  };
}

function buildWhere(userId: string, query: ListDeploymentsQuery): Prisma.DeploymentWhereInput {
  const search = query.search?.trim();
  return {
    project: { userId },
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.status ? { status: query.status as PrismaDeploymentStatus } : {}),
    ...(query.environment ? { environment: query.environment as PrismaDeploymentEnvironment } : {}),
    ...(search
      ? {
          OR: [
            { branch: { contains: search, mode: 'insensitive' } },
            { commitMessage: { contains: search, mode: 'insensitive' } },
            { commitHash: { contains: search, mode: 'insensitive' } },
            { project: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
}

const EMPTY_STATUS_COUNTS: DeploymentStatusCounts = {
  ready: 0,
  building: 0,
  failed: 0,
  queued: 0,
  cancelled: 0,
};

function buildOrderBy(query: ListDeploymentsQuery): Prisma.DeploymentOrderByWithRelationInput[] {
  return [
    query.sortBy === 'startedAt' ? { startedAt: query.sortOrder } : { createdAt: query.sortOrder },
    { id: 'asc' },
  ];
}

async function assertProjectOwnership(userId: string, projectId: string): Promise<void> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
}

async function assertDeploymentOwnership(userId: string, deploymentId: string): Promise<void> {
  const deployment = await prisma.deployment.findFirst({
    where: { id: deploymentId, project: { userId } },
    select: { id: true },
  });
  if (!deployment) {
    throw ApiError.notFound('Deployment not found');
  }
}

export async function listDeployments(
  userId: string,
  query: ListDeploymentsQuery
): Promise<{
  deployments: DeploymentResponse[];
  pagination: ReturnType<typeof buildPagination>;
  statusCounts: DeploymentStatusCounts;
}> {
  const { page, limit, skip } = parsePagination(query, 10);
  const where = buildWhere(userId, query);
  const statusCountWhere = buildWhere(userId, {
    ...query,
    status: undefined,
    environment: undefined,
  });

  const [deployments, total, groupedStatuses] = await Promise.all([
    prisma.deployment.findMany({
      where,
      select: deploymentSelect,
      orderBy: buildOrderBy(query),
      skip,
      take: limit,
    }),
    prisma.deployment.count({ where }),
    prisma.deployment.groupBy({
      by: ['status'],
      where: statusCountWhere,
      _count: { _all: true },
    }),
  ]);

  const statusCounts = { ...EMPTY_STATUS_COUNTS };
  for (const group of groupedStatuses) {
    statusCounts[group.status] = group._count._all;
  }

  return {
    deployments: deployments.map(toDeploymentResponse),
    pagination: buildPagination(total, page, limit),
    statusCounts,
  };
}

/** Lists deployments for one owned project; also verifies that the project exists. */
export async function listProjectDeployments(
  userId: string,
  projectId: string,
  query: ListDeploymentsQuery
): Promise<{
  deployments: DeploymentResponse[];
  pagination: ReturnType<typeof buildPagination>;
  statusCounts: DeploymentStatusCounts;
}> {
  await assertProjectOwnership(userId, projectId);
  return listDeployments(userId, { ...query, projectId });
}

export async function createDeployment(
  userId: string,
  projectId: string,
  input: CreateDeploymentInput
): Promise<DeploymentResponse> {
  await assertProjectOwnership(userId, projectId);

  const startedAt = new Date(input.startedAt);
  const completedAt = input.completedAt ? new Date(input.completedAt) : null;
  const duration =
    input.duration ??
    (completedAt
      ? Math.max(0, Math.round((completedAt.getTime() - startedAt.getTime()) / 1000))
      : null);

  try {
    const deployment = await prisma.deployment.create({
      data: {
        projectId,
        ...(input.providerDeploymentId
          ? { providerDeploymentId: input.providerDeploymentId.trim() }
          : {}),
        status: input.status as PrismaDeploymentStatus,
        environment: input.environment as PrismaDeploymentEnvironment,
        branch: input.branch.trim(),
        ...(input.commitMessage !== undefined ? { commitMessage: input.commitMessage } : {}),
        commitHash: input.commitHash.trim(),
        triggerType: input.triggerType as PrismaDeploymentTrigger,
        ...(input.deploymentUrl ? { deploymentUrl: input.deploymentUrl.trim() } : {}),
        startedAt,
        ...(completedAt ? { completedAt } : {}),
        ...(duration !== null ? { duration } : {}),
      },
      select: deploymentSelect,
    });

    if (deployment.status === 'ready' || deployment.status === 'failed') {
      await createAlertForEvent({
        userId: deployment.project.userId,
        category: deployment.status === 'ready' ? 'deployment_success' : 'deployment_failure',
        severity: deployment.status === 'ready' ? 'success' : 'critical',
        title: deployment.status === 'ready' ? 'Deployment succeeded' : 'Deployment failed',
        message: `${deployment.project.name} · ${deployment.branch} · ${deployment.commitHash.slice(0, 7)} (${deployment.environment})`,
        projectId: deployment.projectId,
        deploymentId: deployment.id,
      });
    }

    return toDeploymentResponse(deployment);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw ApiError.conflict('A deployment with this provider deployment ID already exists');
    }
    throw error;
  }
}

export async function getDeploymentDetails(
  userId: string,
  deploymentId: string
): Promise<DeploymentDetail> {
  const deployment = await prisma.deployment.findFirst({
    where: { id: deploymentId, project: { userId } },
    select: {
      ...deploymentSelect,
      _count: { select: { buildLogs: true } },
    },
  });

  if (!deployment) {
    throw ApiError.notFound('Deployment not found');
  }

  return {
    ...toDeploymentResponse(deployment),
    buildLogCount: deployment._count.buildLogs,
  };
}

export async function listBuildLogs(
  userId: string,
  deploymentId: string,
  query: ListBuildLogsQuery
): Promise<{
  logs: BuildLogResponse[];
  pagination: ReturnType<typeof buildPagination>;
}> {
  await assertDeploymentOwnership(userId, deploymentId);
  const { page, limit, skip } = parsePagination(query, 50);
  const where = { deploymentId };

  const [logs, total] = await Promise.all([
    prisma.buildLog.findMany({
      where,
      select: {
        id: true,
        deploymentId: true,
        level: true,
        message: true,
        timestamp: true,
      },
      orderBy: [{ timestamp: 'asc' }, { id: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.buildLog.count({ where }),
  ]);

  return {
    logs: logs.map((log) => ({
      id: log.id,
      deploymentId: log.deploymentId,
      level: log.level,
      message: log.message,
      timestamp: log.timestamp.toISOString(),
    })),
    pagination: buildPagination(total, page, limit),
  };
}

/**
 * Internal ingestion helper for a future provider integration. It is only
 * reachable through the authenticated, owner-scoped route and never by the
 * unauthenticated mobile client.
 */
export async function ingestBuildLogs(
  userId: string,
  deploymentId: string,
  logs: BuildLogInput[]
): Promise<{ ingested: number }> {
  await assertDeploymentOwnership(userId, deploymentId);

  await prisma.$transaction((tx) =>
    tx.buildLog.createMany({
      data: logs.map((log) => ({
        deploymentId,
        level: log.level as PrismaBuildLogLevel,
        message: log.message.trim(),
        timestamp: new Date(log.timestamp),
      })),
      skipDuplicates: true,
    })
  );

  return { ingested: logs.length };
}
