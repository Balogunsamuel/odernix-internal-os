/*
  Warnings:

  - You are about to drop the `WeeklyReport` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "WeeklyReport" DROP CONSTRAINT "WeeklyReport_userId_fkey";

-- DropTable
DROP TABLE "WeeklyReport";

-- CreateTable
CREATE TABLE "MonthlyReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "monthLabel" TEXT NOT NULL,
    "activities" TEXT NOT NULL,
    "challenges" TEXT NOT NULL,
    "nextPlan" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MonthlyReport_userId_idx" ON "MonthlyReport"("userId");

-- CreateIndex
CREATE INDEX "MonthlyReport_month_year_idx" ON "MonthlyReport"("month", "year");

-- CreateIndex
CREATE INDEX "MonthlyReport_status_idx" ON "MonthlyReport"("status");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyReport_userId_month_year_key" ON "MonthlyReport"("userId", "month", "year");

-- CreateIndex
CREATE INDEX "ActionItem_status_deadline_idx" ON "ActionItem"("status", "deadline");

-- CreateIndex
CREATE INDEX "ProductionLog_userId_date_idx" ON "ProductionLog"("userId", "date");

-- CreateIndex
CREATE INDEX "SiteLog_userId_date_idx" ON "SiteLog"("userId", "date");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- AddForeignKey
ALTER TABLE "MonthlyReport" ADD CONSTRAINT "MonthlyReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
