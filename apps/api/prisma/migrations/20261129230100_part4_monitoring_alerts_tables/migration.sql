-- AlterTable
ALTER TABLE "Incident" ADD COLUMN     "durationSeconds" INTEGER,
ADD COLUMN     "reason" TEXT,
ALTER COLUMN "status" SET DEFAULT 'open';

-- AlterTable
ALTER TABLE "MonitoredWebsite" ADD COLUMN     "checkIntervalSeconds" INTEGER NOT NULL DEFAULT 300,
ADD COLUMN     "displayName" TEXT,
ADD COLUMN     "isEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "MonitoringCheck" ADD COLUMN     "errorMessage" TEXT;

-- CreateIndex
CREATE INDEX "Alert_userId_category_idx" ON "Alert"("userId", "category");

-- CreateIndex
CREATE INDEX "Alert_userId_isRead_createdAt_idx" ON "Alert"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "Incident_monitoredWebsiteId_status_idx" ON "Incident"("monitoredWebsiteId", "status");

-- CreateIndex
CREATE INDEX "MonitoredWebsite_projectId_isEnabled_idx" ON "MonitoredWebsite"("projectId", "isEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "MonitoredWebsite_projectId_url_key" ON "MonitoredWebsite"("projectId", "url");

-- CreateIndex
CREATE INDEX "MonitoringCheck_monitoredWebsiteId_status_idx" ON "MonitoringCheck"("monitoredWebsiteId", "status");

-- CreateIndex
CREATE INDEX "MonitoringCheck_checkedAt_idx" ON "MonitoringCheck"("checkedAt");
