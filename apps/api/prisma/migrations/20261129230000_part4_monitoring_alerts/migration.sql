-- AlterEnum: values used by Part 7 monitoring, incident, and alert records.
-- Enum values are committed in their own migration because PostgreSQL forbids
-- using a new enum value in the same transaction that declares it.
ALTER TYPE "AlertCategory" ADD VALUE 'deployment_success';
ALTER TYPE "AlertCategory" ADD VALUE 'deployment_failure';
ALTER TYPE "AlertCategory" ADD VALUE 'website_down';
ALTER TYPE "AlertCategory" ADD VALUE 'website_recovered';
ALTER TYPE "IncidentStatus" ADD VALUE 'open';
ALTER TYPE "MonitoringStatus" ADD VALUE 'up';
