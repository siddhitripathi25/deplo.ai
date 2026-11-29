/**
 * src/controllers/project.controller.ts
 *
 * HTTP handlers for project management. Request data is normalized here and
 * all ownership decisions are made in the user-scoped service layer.
 */

import { Request, Response } from 'express';

import {
  connectVercelProject,
  createProject,
  deleteProject,
  getProjectDetails,
  getProviderDeployment,
  getProviderDeployments,
  importGitHubRepository,
  listProjects,
  updateProject,
} from '../services/project.service';
import type {
  ConnectVercelInput,
  CreateProjectInput,
  DeploymentStatus,
  ImportGitHubRepoInput,
  ListProjectsQuery,
  ProjectProvider,
  UpdateProjectInput,
} from '../types/project.types';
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

export async function createProjectController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: CreateProjectInput = {
    name: String(body.name),
    repositoryName: String(body.repositoryName),
    repositoryUrl: String(body.repositoryUrl),
    framework: String(body.framework),
    productionDomain: String(body.productionDomain),
    provider: body.provider as ProjectProvider,
  };

  const project = await createProject(req.authUser!.id, input);
  sendSuccess(res, project, 'Project created successfully', 201);
}

export async function listProjectsController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const filters: ListProjectsQuery = {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 10),
    search: queryString(query.search),
    status: queryString(query.status) as DeploymentStatus | undefined,
    provider: queryString(query.provider) as ProjectProvider | undefined,
    sortOrder: parseSortOrder(query.sortOrder),
  };

  const result = await listProjects(req.authUser!.id, filters);
  sendSuccess(res, result, 'Projects retrieved successfully');
}

export async function getProjectController(req: Request, res: Response): Promise<void> {
  const project = await getProjectDetails(req.authUser!.id, pathParam(req.params.projectId));
  sendSuccess(res, project, 'Project retrieved successfully');
}

export async function updateProjectController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: UpdateProjectInput = {};
  for (const field of [
    'name',
    'framework',
    'repositoryName',
    'repositoryUrl',
    'productionDomain',
  ] as const) {
    if (body[field] !== undefined) {
      input[field] = String(body[field]);
    }
  }

  const project = await updateProject(req.authUser!.id, pathParam(req.params.projectId), input);
  sendSuccess(res, project, 'Project updated successfully');
}

export async function deleteProjectController(req: Request, res: Response): Promise<void> {
  await deleteProject(req.authUser!.id, pathParam(req.params.projectId));
  sendSuccess(
    res,
    {
      projectId: pathParam(req.params.projectId),
      cascaded: ['deployments', 'buildLogs', 'monitoredWebsites', 'monitoringChecks', 'incidents'],
      alerts: 'links set to null',
    },
    'Project deleted successfully'
  );
}

export async function importGitHubRepositoryController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: ImportGitHubRepoInput = {
    repositoryName: String(body.repositoryName || ''),
    repositoryUrl: String(body.repositoryUrl || ''),
    repositoryOwner: body.repositoryOwner ? String(body.repositoryOwner) : undefined,
    defaultBranch: body.defaultBranch ? String(body.defaultBranch) : undefined,
    framework: body.framework ? String(body.framework) : undefined,
    githubRepoId: body.githubRepoId ? String(body.githubRepoId) : undefined,
    productionDomain: body.productionDomain ? String(body.productionDomain) : undefined,
  };

  const project = await importGitHubRepository(req.authUser!.id, input);
  sendSuccess(res, project, 'GitHub repository imported successfully', 201);
}

export async function connectVercelProjectController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: ConnectVercelInput = {
    vercelProjectId: String(body.vercelProjectId || ''),
  };

  const project = await connectVercelProject(
    req.authUser!.id,
    pathParam(req.params.projectId),
    input
  );
  sendSuccess(res, project, 'Connected to Vercel project successfully');
}

export async function getProviderDeploymentsController(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? queryInteger(req.query.limit, 10) : 10;
  const result = await getProviderDeployments(
    req.authUser!.id,
    pathParam(req.params.projectId),
    { limit }
  );
  sendSuccess(res, result, 'Provider deployments retrieved successfully');
}

export async function getProviderDeploymentController(req: Request, res: Response): Promise<void> {
  const deployment = await getProviderDeployment(
    req.authUser!.id,
    pathParam(req.params.projectId),
    pathParam(req.params.deploymentId)
  );
  sendSuccess(res, deployment, 'Provider deployment retrieved successfully');
}
