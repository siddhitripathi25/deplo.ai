-- AlterTable
ALTER TABLE "ConnectedAccount" ADD COLUMN     "avatarUrl" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "username" TEXT;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "defaultBranch" TEXT DEFAULT 'main',
ADD COLUMN     "githubRepoId" TEXT,
ADD COLUMN     "repositoryOwner" TEXT,
ADD COLUMN     "vercelProjectId" TEXT;
