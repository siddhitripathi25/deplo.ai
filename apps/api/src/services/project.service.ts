/**
 * src/services/project.service.ts
 *
 * User-scoped project management business logic. All Prisma queries include an
 * owner filter based on the authenticated user ID passed by the controller.
 */

import {
  DeploymentStatus as PrismaDeploymentStatus,
  Prisma,
  ProjectProvider as PrismaProjectProvider,
} from '@prisma/client';

import { prisma } from '../config/prisma';
import { vercelIntegrationService } from './vercelIntegration.service';
import type {
  ConnectVercelInput,
  CreateProjectInput,
  ImportGitHubRepoInput,
  LatestDeploymentSummary,
  ListProjectsQuery,
  MonitoringSummary,
  ProjectDetail,
  ProjectListItem,
  ProjectSummary,
  UpdateProjectInput,
} from '../types/project.types';
import { ApiError } from '../utils/ApiError';
import { buildPagination, parsePagination } from '../utils/pagination';

const projectSelect = {
  id: true,
  name: true,
  repositoryName: true,
  repositoryUrl: true,
  repositoryOwner: true,
  defaultBranch: true,
  githubRepoId: true,
  framework: true,
  productionDomain: true,
  provider: true,
  providerProjectId: true,
  vercelProjectId: true,
  createdAt: true,
  updatedAt: true,
} as const;

type ProjectRecord = Prisma.ProjectGetPayload<{ select: typeof projectSelect }>;

const latestDeploymentSelect = {
  id: true,
  status: true,
  environment: true,
  branch: true,
  commitMessage: true,
  deploymentUrl: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
} as const;

const RECENT_DEPLOYMENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toProjectSummary(project: ProjectRecord): ProjectSummary {
  return {
    id: project.id,
    name: project.name,
    repositoryName: project.repositoryName,
    repositoryUrl: project.repositoryUrl,
    repositoryOwner: project.repositoryOwner,
    defaultBranch: project.defaultBranch,
    githubRepoId: project.githubRepoId,
    framework: project.framework,
    productionDomain: project.productionDomain,
    provider: project.provider,
    providerProjectId: project.providerProjectId,
    vercelProjectId: project.vercelProjectId,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

type LatestDeploymentRecord = Prisma.DeploymentGetPayload<{
  select: typeof latestDeploymentSelect;
}>;

function toLatestDeployment(
  deployment: LatestDeploymentRecord | null
): LatestDeploymentSummary | null {
  if (!deployment) {
    return null;
  }
  return {
    id: deployment.id,
    status: deployment.status,
    environment: deployment.environment,
    branch: deployment.branch,
    commitMessage: deployment.commitMessage,
    deploymentUrl: deployment.deploymentUrl,
    startedAt: deployment.startedAt.toISOString(),
    completedAt: iso(deployment.completedAt),
    createdAt: deployment.createdAt.toISOString(),
  };
}

function duplicateWhere(userId: string, input: Partial<CreateProjectInput>, excludeId?: string) {
  const conditions: Prisma.ProjectWhereInput[] = [];
  if (input.repositoryUrl) {
    conditions.push({ repositoryUrl: { equals: input.repositoryUrl.trim(), mode: 'insensitive' } });
  }
  if (input.productionDomain) {
    conditions.push({
      productionDomain: { equals: input.productionDomain.trim(), mode: 'insensitive' },
    });
  }
  if (input.repositoryName) {
    conditions.push({
      repositoryName: { equals: input.repositoryName.trim(), mode: 'insensitive' },
    });
  }

  return {
    userId,
    ...(excludeId ? { id: { not: excludeId } } : {}),
    ...(conditions.length > 0 ? { OR: conditions } : {}),
  } satisfies Prisma.ProjectWhereInput;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export async function listProjects(
  userId: string,
  query: ListProjectsQuery
): Promise<{
  projects: ProjectListItem[];
  pagination: ReturnType<typeof buildPagination>;
  statusCounts: { ready: number; failed: number; building: number };
}> {
  const { page, limit, skip } = parsePagination(query, 10);
  const where: Prisma.ProjectWhereInput = {
    userId,
    ...(query.search ? { name: { contains: query.search.trim(), mode: 'insensitive' } } : {}),
    ...(query.provider ? { provider: query.provider as PrismaProjectProvider } : {}),
    ...(query.status
      ? { deployments: { some: { status: query.status as PrismaDeploymentStatus } } }
      : {}),
  };

  const [projects, total, readyProjects, failedProjects, buildingProjects] = await Promise.all([
    prisma.project.findMany({
      where,
      select: {
        ...projectSelect,
        _count: { select: { deployments: true, monitoredWebsites: true } },
        deployments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: latestDeploymentSelect,
        },
      },
      orderBy: { createdAt: query.sortOrder },
      skip,
      take: limit,
    }),
    prisma.project.count({ where }),
    prisma.project.count({
      where: { userId, deployments: { some: { status: 'ready' } } },
    }),
    prisma.project.count({
      where: { userId, deployments: { some: { status: 'failed' } } },
    }),
    prisma.project.count({
      where: { userId, deployments: { some: { status: 'building' } } },
    }),
  ]);

  return {
    projects: projects.map((project) => ({
      ...toProjectSummary(project),
      deploymentCount: project._count.deployments,
      monitoredWebsiteCount: project._count.monitoredWebsites,
      latestDeployment: toLatestDeployment(project.deployments[0] ?? null),
    })),
    pagination: buildPagination(total, page, limit),
    statusCounts: {
      ready: readyProjects,
      failed: failedProjects,
      building: buildingProjects,
    },
  };
}

export async function createProject(
  userId: string,
  input: CreateProjectInput
): Promise<ProjectSummary> {
  const duplicate = await prisma.project.findFirst({
    where: duplicateWhere(userId, input),
    select: { id: true },
  });
  if (duplicate) {
    throw ApiError.conflict(
      'A project with the same repository name, repository URL, or production domain already exists'
    );
  }

  try {
    const project = await prisma.project.create({
      data: {
        userId,
        name: input.name.trim(),
        repositoryName: input.repositoryName.trim(),
        repositoryUrl: input.repositoryUrl.trim(),
        framework: input.framework.trim(),
        productionDomain: input.productionDomain.trim(),
        provider: input.provider as PrismaProjectProvider,
      },
      select: projectSelect,
    });
    return toProjectSummary(project);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw ApiError.conflict('A project with these provider details already exists');
    }
    throw error;
  }
}

export async function getProjectDetails(userId: string, projectId: string): Promise<ProjectDetail> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: {
      ...projectSelect,
      _count: { select: { deployments: true, monitoredWebsites: true } },
      monitoredWebsites: {
        select: {
          status: true,
          uptimePercentage: true,
          averageResponseTime: true,
          lastCheckedAt: true,
        },
      },
    },
  });

  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  const since = new Date(Date.now() - RECENT_DEPLOYMENT_WINDOW_MS);
  const [latestDeployment, recentCount, statusCounts] = await Promise.all([
    prisma.deployment.findFirst({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      select: latestDeploymentSelect,
    }),
    prisma.deployment.count({ where: { projectId, createdAt: { gte: since } } }),
    prisma.deployment.groupBy({
      by: ['status'],
      where: { projectId },
      _count: { _all: true },
    }),
  ]);

  const ready = statusCounts.find((item) => item.status === 'ready')?._count._all ?? 0;
  const failed = statusCounts.find((item) => item.status === 'failed')?._count._all ?? 0;

  return {
    ...toProjectSummary(project),
    deploymentCounts: {
      total: project._count.deployments,
      recent: recentCount,
      ready,
      failed,
    },
    latestDeployment: toLatestDeployment(latestDeployment),
    monitoring: toMonitoringSummary(project.monitoredWebsites),
  };
}

type MonitoringRecord = {
  status: string;
  uptimePercentage: Prisma.Decimal;
  averageResponseTime: number;
  lastCheckedAt: Date | null;
};

function toMonitoringSummary(websites: MonitoringRecord[]): MonitoringSummary | null {
  if (websites.length === 0) {
    return null;
  }

  const uptimes = websites.map((site) => Number(site.uptimePercentage));
  const responseTimes = websites.map((site) => site.averageResponseTime);
  const checkedDates = websites
    .map((site) => site.lastCheckedAt?.getTime() ?? 0)
    .filter((value) => value > 0);

  return {
    monitoredWebsiteCount: websites.length,
    operationalCount: websites.filter((site) => site.status === 'operational').length,
    degradedCount: websites.filter((site) => site.status === 'degraded').length,
    downCount: websites.filter((site) => site.status === 'down').length,
    unknownCount: websites.filter((site) => site.status === 'unknown').length,
    uptimePercentage: uptimes.reduce((sum, value) => sum + value, 0) / uptimes.length,
    averageResponseTimeMs: Math.round(
      responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length
    ),
    lastCheckedAt:
      checkedDates.length > 0 ? new Date(Math.max(...checkedDates)).toISOString() : null,
  };
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: UpdateProjectInput
): Promise<ProjectSummary> {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
  if (!existing) {
    throw ApiError.notFound('Project not found');
  }

  if (input.repositoryName || input.repositoryUrl || input.productionDomain) {
    const duplicate = await prisma.project.findFirst({
      where: duplicateWhere(userId, input, projectId),
      select: { id: true },
    });
    if (duplicate) {
      throw ApiError.conflict(
        'Another project already uses that repository name, repository URL, or production domain'
      );
    }
  }

  const data: Prisma.ProjectUpdateInput = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.framework !== undefined) data.framework = input.framework.trim();
  if (input.repositoryName !== undefined) data.repositoryName = input.repositoryName.trim();
  if (input.repositoryUrl !== undefined) data.repositoryUrl = input.repositoryUrl.trim();
  if (input.productionDomain !== undefined) data.productionDomain = input.productionDomain.trim();

  const updated = await prisma.project.update({
    where: { id: projectId },
    data,
    select: projectSelect,
  });
  return toProjectSummary(updated);
}

/**
 * Deletes only a project owned by the authenticated user. PostgreSQL cascades
 * remove its deployments, build logs, monitored websites, checks, and
 * incidents; related alerts remain but their project/deployment links become
 * null through the existing `SET NULL` foreign keys.
 */
export async function deleteProject(userId: string, projectId: string): Promise<void> {
  const result = await prisma.project.deleteMany({ where: { id: projectId, userId } });
  if (result.count === 0) {
    throw ApiError.notFound('Project not found');
  }
}

/**
 * Imports a repository from the user's connected GitHub account.
 * Prevents duplicate imports based on githubRepoId or repositoryUrl.
 */
export async function importGitHubRepository(
  userId: string,
  input: ImportGitHubRepoInput
): Promise<ProjectSummary> {
  const repoName = input.repositoryName.trim();
  const repoUrl = input.repositoryUrl.trim();
  const githubRepoId = input.githubRepoId ? String(input.githubRepoId).trim() : null;

  // 1. Check for duplicate imports for this user
  const duplicateConditions: Prisma.ProjectWhereInput[] = [{ userId, repositoryUrl: repoUrl }];
  if (githubRepoId) {
    duplicateConditions.push({ userId, githubRepoId });
  }

  const existing = await prisma.project.findFirst({
    where: {
      OR: duplicateConditions,
    },
    select: { id: true, name: true },
  });

  if (existing) {
    throw ApiError.conflict(`Repository is already imported as project "${existing.name}"`);
  }

  // Also check if domain or name conflict exists
  const domainSlug = repoName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const defaultDomain = input.productionDomain?.trim() || `https://${domainSlug}.deplo.app`;

  // Detect or fallback framework
  let framework = input.framework?.trim() || 'Other';
  const lowerName = repoName.toLowerCase();
  if (lowerName.includes('next') || lowerName.includes('dashboard')) {
    framework = 'Next.js';
  } else if (lowerName.includes('vite') || lowerName.includes('react')) {
    framework = 'React';
  } else if (lowerName.includes('vue') || lowerName.includes('nuxt')) {
    framework = 'Vue';
  } else if (lowerName.includes('svelte')) {
    framework = 'Svelte';
  } else if (
    lowerName.includes('api') ||
    lowerName.includes('service') ||
    lowerName.includes('server')
  ) {
    framework = 'Node.js';
  }

  const project = await prisma.project.create({
    data: {
      userId,
      name: repoName,
      repositoryName: repoName,
      repositoryUrl: repoUrl,
      repositoryOwner: input.repositoryOwner?.trim() || null,
      defaultBranch: input.defaultBranch?.trim() || 'main',
      githubRepoId,
      framework,
      productionDomain: defaultDomain,
      provider: 'github',
    },
    select: projectSelect,
  });

  return toProjectSummary(project);
}

/**
 * Connects an existing project to a Vercel project.
 */
export async function connectVercelProject(
  userId: string,
  projectId: string,
  input: ConnectVercelInput
): Promise<ProjectSummary> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true, name: true, productionDomain: true },
  });

  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  const vercelProjectId = input.vercelProjectId.trim();

  // Validate the Vercel project exists in user's Vercel account
  const { projects } = await vercelIntegrationService.listProjects(userId);
  const vercelProject = projects.find(
    (p) => p.id === vercelProjectId || p.name === vercelProjectId
  );

  if (!vercelProject) {
    throw ApiError.badRequest(
      'Selected Vercel project was not found in your connected Vercel account'
    );
  }

  // Update project with Vercel connection
  const updateData: Prisma.ProjectUpdateInput = {
    vercelProjectId: vercelProject.id,
    providerProjectId: vercelProject.id,
  };

  if (vercelProject.framework) {
    updateData.framework = vercelProject.framework;
  }

  if (vercelProject.domains && vercelProject.domains.length > 0) {
    const primaryDomain = vercelProject.domains[0];
    updateData.productionDomain = primaryDomain.startsWith('http')
      ? primaryDomain
      : `https://${primaryDomain}`;
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: updateData,
    select: projectSelect,
  });

  return toProjectSummary(updated);
}

/**
 * Fetches real deployment records from the connected Vercel provider.
 */
export async function getProviderDeployments(
  userId: string,
  projectId: string,
  options: { limit?: number } = {}
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true, name: true, vercelProjectId: true },
  });

  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  if (!project.vercelProjectId) {
    return {
      connected: false,
      vercelProjectId: null,
      deployments: [],
      message: 'Project is not connected to a Vercel deployment provider.',
    };
  }

  const deployments = await vercelIntegrationService.getProjectDeployments(
    userId,
    project.vercelProjectId,
    options
  );

  return {
    connected: true,
    vercelProjectId: project.vercelProjectId,
    deployments,
  };
}

/**
 * Fetches a single provider deployment from Vercel by deployment ID.
 */
export async function getProviderDeployment(
  userId: string,
  projectId: string,
  deploymentId: string
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true, vercelProjectId: true },
  });

  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  return vercelIntegrationService.getDeployment(userId, deploymentId);
}
