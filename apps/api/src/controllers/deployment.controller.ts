/**
 * src/controllers/deployment.controller.ts
 *
 * HTTP handlers for database-backed deployment records and build logs.
 */

import { Request, Response } from 'express';

import {
  createDeployment,
  getDeploymentDetails,
  ingestBuildLogs,
  listBuildLogs,
  listDeployments,
  listProjectDeployments,
} from '../services/deployment.service';
import type {
  BuildLogInput,
  BuildLogLevel,
  CreateDeploymentInput,
  DeploymentEnvironment,
  DeploymentStatus,
  DeploymentTrigger,
  ListDeploymentsQuery,
} from '../types/deployment.types';
import { sendSuccess } from '../utils/apiResponse';
import { parseSortOrder } from '../utils/pagination';

function queryString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return value[0];
  }
  return undefined;
}

function queryInteger(value: unknown, fallback: number): number {
  const raw = queryString(value);
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function pathParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function deploymentQuery(req: Request): ListDeploymentsQuery {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const sortBy = queryString(query.sortBy);
  return {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 10),
    search: queryString(query.search)?.trim(),
    status: queryString(query.status) as DeploymentStatus | undefined,
    environment: queryString(query.environment) as DeploymentEnvironment | undefined,
    projectId: queryString(query.projectId),
    sortBy: sortBy === 'startedAt' ? 'startedAt' : 'createdAt',
    sortOrder: parseSortOrder(query.sortOrder),
  };
}

export async function createDeploymentController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: CreateDeploymentInput = {
    status: body.status as DeploymentStatus,
    environment: body.environment as DeploymentEnvironment,
    branch: String(body.branch),
    commitHash: String(body.commitHash),
    triggerType: body.triggerType as DeploymentTrigger,
    startedAt: String(body.startedAt),
  };

  if (typeof body.providerDeploymentId === 'string') {
    input.providerDeploymentId = body.providerDeploymentId;
  }
  if (typeof body.commitMessage === 'string') {
    input.commitMessage = body.commitMessage;
  }
  if (typeof body.deploymentUrl === 'string') {
    input.deploymentUrl = body.deploymentUrl;
  }
  if (typeof body.completedAt === 'string') {
    input.completedAt = body.completedAt;
  }
  if (body.duration !== undefined) {
    input.duration = Number(body.duration);
  }

  const deployment = await createDeployment(
    req.authUser!.id,
    pathParam(req.params.projectId),
    input
  );
  sendSuccess(
    res,
    deployment,
    'Deployment record created successfully (database record only; no provider deployment was triggered)',
    201
  );
}

export async function listDeploymentsController(req: Request, res: Response): Promise<void> {
  const result = await listDeployments(req.authUser!.id, deploymentQuery(req));
  sendSuccess(res, result, 'Deployments retrieved successfully');
}

export async function listProjectDeploymentsController(req: Request, res: Response): Promise<void> {
  const result = await listProjectDeployments(
    req.authUser!.id,
    pathParam(req.params.projectId),
    deploymentQuery(req)
  );
  sendSuccess(res, result, 'Project deployments retrieved successfully');
}

export async function getDeploymentController(req: Request, res: Response): Promise<void> {
  const deployment = await getDeploymentDetails(
    req.authUser!.id,
    pathParam(req.params.deploymentId)
  );
  sendSuccess(res, deployment, 'Deployment retrieved successfully');
}

export async function getBuildLogsController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const result = await listBuildLogs(req.authUser!.id, pathParam(req.params.deploymentId), {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 50),
  });
  sendSuccess(res, result, 'Build logs retrieved successfully');
}

export async function ingestBuildLogsController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as { logs?: unknown[] };
  const logs: BuildLogInput[] = (body.logs ?? []).map((entry) => {
    const log = entry as Record<string, unknown>;
    return {
      level: log.level as BuildLogLevel,
      message: String(log.message),
      timestamp: String(log.timestamp),
    };
  });

  const result = await ingestBuildLogs(req.authUser!.id, pathParam(req.params.deploymentId), logs);
  sendSuccess(res, result, 'Build logs ingested successfully (internal ingestion endpoint)', 201);
}
