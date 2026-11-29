/**
 * apps/mobile/data/mockDeployments.ts
 *
 * Temporary mock deployment data simulating developer cloud builds.
 * Architecture is ready for live API integration in future phases.
 */

import { Deployment } from '../types/deployment';

export const mockDeployments: Deployment[] = [
  {
    id: 'dep_8a4c1f92',
    projectId: 'proj_web',
    projectName: 'deplo-web',
    status: 'ready',
    branch: 'main',
    commitSha: '8a4c1f9',
    commitMessage: 'feat: optimize edge asset streaming',
    environment: 'production',
    url: 'https://deplo-web.deplo.app',
    duration: '38s',
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(), // 12 mins ago
    author: 'Alex Rivers',
    regions: ['iad1', 'sfo1', 'fra1'],
    buildLogs: [
      '[00:00:01] Cloning repository deplo-ai/web...',
      '[00:00:04] Resolving dependencies with bun...',
      '[00:00:12] Next.js v15.1.0 building production bundle...',
      '[00:00:26] Generated 42 static pages and 8 edge API routes',
      '[00:00:32] Uploading edge serverless functions...',
      '[00:00:38] Deployment ready at https://deplo-web.deplo.app (38s)',
    ],
  },
  {
    id: 'dep_3b91fa01',
    projectId: 'proj_api',
    projectName: 'deplo-core-api',
    status: 'building',
    branch: 'feat/webhook-retries',
    commitSha: '3b91fa0',
    commitMessage: 'fix: exponential backoff for failed webhook events',
    environment: 'preview',
    url: 'https://deplo-core-api-preview.deplo.app',
    duration: '1m 12s',
    createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(), // 2 mins ago
    author: 'Sarah Chen',
    regions: ['iad1', 'sin1'],
    buildLogs: [
      '[00:00:01] Starting preview build on branch feat/webhook-retries...',
      '[00:00:05] Running Prisma schema generation & database migration test...',
      '[00:00:18] Compiling TypeScript with strict mode check...',
      '[00:00:44] Running automated test suite (34 passed)...',
      '[00:01:10] Packaging Docker container image for preview cluster...',
    ],
  },
  {
    id: 'dep_7e28cb44',
    projectId: 'proj_docs',
    projectName: 'developer-docs',
    status: 'failed',
    branch: 'fix/broken-anchor-links',
    commitSha: '7e28cb4',
    commitMessage: 'docs: update API authentication guide and code samples',
    environment: 'preview',
    url: 'https://developer-docs-preview.deplo.app',
    duration: '22s',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
    author: 'Marcus Lee',
    regions: ['iad1'],
    buildLogs: [
      '[00:00:01] Initializing Astro SSG builder...',
      '[00:00:07] Validating markdown frontmatter and content collections...',
      '[00:00:18] Error: Invalid link reference detected in auth-guide.md:42',
      '[00:00:20] Build failed with exit code 1. Process aborted.',
    ],
  },
  {
    id: 'dep_1d09ec88',
    projectId: 'proj_admin',
    projectName: 'control-plane-admin',
    status: 'queued',
    branch: 'main',
    commitSha: '1d09ec8',
    commitMessage: 'chore: bump dependencies and security patches',
    environment: 'production',
    url: 'https://admin.deplo.app',
    createdAt: new Date(Date.now() - 1000 * 60 * 1).toISOString(), // 1 min ago
    author: 'Alex Rivers',
    regions: ['iad1', 'sfo1', 'fra1', 'hnd1'],
    buildLogs: [
      '[00:00:00] Deployment request queued in edge pipeline worker...',
      '[00:00:00] Waiting for available build runner...',
    ],
  },
  {
    id: 'dep_55a2b109',
    projectId: 'proj_analytics',
    projectName: 'analytics-collector',
    status: 'ready',
    branch: 'main',
    commitSha: '55a2b10',
    commitMessage: 'perf: batch Redis telemetry events every 200ms',
    environment: 'production',
    url: 'https://telemetry.deplo.app',
    duration: '24s',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago
    author: 'Elena Gomez',
    regions: ['iad1', 'fra1', 'sin1'],
    buildLogs: [
      '[00:00:01] Compiling Go serverless binary...',
      '[00:00:10] Container image tagged and validated',
      '[00:00:24] Deployed to telemetry edge routers (24s)',
    ],
  },
];
