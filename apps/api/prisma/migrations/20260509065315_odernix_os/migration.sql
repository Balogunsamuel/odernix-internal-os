-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MD', 'STAFF');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('SUBMITTED', 'REVIEWED', 'ACKNOWLEDGED');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ActionStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'DONE', 'OVERDUE');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekLabel" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "activities" TEXT NOT NULL,
    "challenges" TEXT NOT NULL,
    "nextPlan" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "site" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "labourCount" INTEGER NOT NULL DEFAULT 0,
    "materialsUsed" TEXT,
    "issues" TEXT,
    "photos" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "blocksProduced" INTEGER NOT NULL,
    "cementUsed" INTEGER NOT NULL DEFAULT 0,
    "labourCost" DECIMAL(12,2) NOT NULL,
    "otherCosts" DECIMAL(12,2) NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,
    "costPerBlock" DECIMAL(10,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourcePlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityName" TEXT NOT NULL,
    "site" TEXT NOT NULL,
    "plannedDate" TIMESTAMP(3) NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'PENDING',
    "estimatedCost" DECIMAL(12,2) NOT NULL,
    "riskNotes" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourcePlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceMaterial" (
    "id" TEXT NOT NULL,
    "resourcePlanId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "unitCost" DECIMAL(10,2) NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ResourceMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceLabour" (
    "id" TEXT NOT NULL,
    "resourcePlanId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "dailyRate" DECIMAL(10,2) NOT NULL,
    "days" INTEGER NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ResourceLabour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceEquipment" (
    "id" TEXT NOT NULL,
    "resourcePlanId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "dailyCost" DECIMAL(10,2) NOT NULL,
    "days" INTEGER NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ResourceEquipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActionItem" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "ownerId" TEXT,
    "ownerName" TEXT NOT NULL,
    "deadline" TIMESTAMP(3),
    "status" "ActionStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "meetingRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActionItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "WeeklyReport_userId_idx" ON "WeeklyReport"("userId");

-- CreateIndex
CREATE INDEX "WeeklyReport_weekStart_weekEnd_idx" ON "WeeklyReport"("weekStart", "weekEnd");

-- CreateIndex
CREATE INDEX "SiteLog_userId_idx" ON "SiteLog"("userId");

-- CreateIndex
CREATE INDEX "SiteLog_site_idx" ON "SiteLog"("site");

-- CreateIndex
CREATE INDEX "SiteLog_date_idx" ON "SiteLog"("date");

-- CreateIndex
CREATE INDEX "ProductionLog_userId_idx" ON "ProductionLog"("userId");

-- CreateIndex
CREATE INDEX "ProductionLog_date_idx" ON "ProductionLog"("date");

-- CreateIndex
CREATE INDEX "ResourcePlan_userId_idx" ON "ResourcePlan"("userId");

-- CreateIndex
CREATE INDEX "ResourcePlan_status_idx" ON "ResourcePlan"("status");

-- CreateIndex
CREATE INDEX "ResourcePlan_site_idx" ON "ResourcePlan"("site");

-- CreateIndex
CREATE INDEX "ResourceMaterial_resourcePlanId_idx" ON "ResourceMaterial"("resourcePlanId");

-- CreateIndex
CREATE INDEX "ResourceLabour_resourcePlanId_idx" ON "ResourceLabour"("resourcePlanId");

-- CreateIndex
CREATE INDEX "ResourceEquipment_resourcePlanId_idx" ON "ResourceEquipment"("resourcePlanId");

-- CreateIndex
CREATE INDEX "ActionItem_status_idx" ON "ActionItem"("status");

-- CreateIndex
CREATE INDEX "ActionItem_ownerId_idx" ON "ActionItem"("ownerId");

-- CreateIndex
CREATE INDEX "ActionItem_priority_idx" ON "ActionItem"("priority");

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteLog" ADD CONSTRAINT "SiteLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionLog" ADD CONSTRAINT "ProductionLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourcePlan" ADD CONSTRAINT "ResourcePlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceMaterial" ADD CONSTRAINT "ResourceMaterial_resourcePlanId_fkey" FOREIGN KEY ("resourcePlanId") REFERENCES "ResourcePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceLabour" ADD CONSTRAINT "ResourceLabour_resourcePlanId_fkey" FOREIGN KEY ("resourcePlanId") REFERENCES "ResourcePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceEquipment" ADD CONSTRAINT "ResourceEquipment_resourcePlanId_fkey" FOREIGN KEY ("resourcePlanId") REFERENCES "ResourcePlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
