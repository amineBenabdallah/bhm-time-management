-- CreateEnum
CREATE TYPE "CalculationRunStatus" AS ENUM ('COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "RubriqueValueType" AS ENUM ('HOURS', 'DAYS', 'AMOUNT', 'COUNT');

-- CreateEnum
CREATE TYPE "RubriqueOperation" AS ENUM ('SUM_WORKED_MINUTES', 'NORMAL_HOURS', 'OVERTIME_HOURS', 'ABSENCE_HOURS', 'SHORTFALL_HOURS', 'HOLIDAY_WORKED_HOURS', 'FIXED_ZERO');

-- CreateTable
CREATE TABLE "PayrollRubrique" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "valueType" "RubriqueValueType" NOT NULL DEFAULT 'HOURS',
    "operation" "RubriqueOperation" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollRubrique_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalculationRun" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" "CalculationRunStatus" NOT NULL DEFAULT 'COMPLETED',
    "summary" JSONB NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "CalculationRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalculationLine" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "rubriqueId" TEXT NOT NULL,
    "valueMinutes" INTEGER,
    "valueNumber" DECIMAL(12,2) NOT NULL,
    "rawData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CalculationLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "label" TEXT NOT NULL,
    "isPaid" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PayrollRubrique_code_key" ON "PayrollRubrique"("code");

-- CreateIndex
CREATE INDEX "PayrollRubrique_isActive_idx" ON "PayrollRubrique"("isActive");

-- CreateIndex
CREATE INDEX "PayrollRubrique_sortOrder_idx" ON "PayrollRubrique"("sortOrder");

-- CreateIndex
CREATE INDEX "CalculationRun_period_idx" ON "CalculationRun"("period");

-- CreateIndex
CREATE INDEX "CalculationRun_status_idx" ON "CalculationRun"("status");

-- CreateIndex
CREATE INDEX "CalculationRun_createdById_idx" ON "CalculationRun"("createdById");

-- CreateIndex
CREATE INDEX "CalculationRun_createdAt_idx" ON "CalculationRun"("createdAt");

-- CreateIndex
CREATE INDEX "CalculationLine_period_idx" ON "CalculationLine"("period");

-- CreateIndex
CREATE INDEX "CalculationLine_employeeId_idx" ON "CalculationLine"("employeeId");

-- CreateIndex
CREATE INDEX "CalculationLine_rubriqueId_idx" ON "CalculationLine"("rubriqueId");

-- CreateIndex
CREATE UNIQUE INDEX "CalculationLine_runId_employeeId_rubriqueId_key" ON "CalculationLine"("runId", "employeeId", "rubriqueId");

-- CreateIndex
CREATE UNIQUE INDEX "Holiday_date_key" ON "Holiday"("date");

-- CreateIndex
CREATE INDEX "Holiday_date_idx" ON "Holiday"("date");

-- AddForeignKey
ALTER TABLE "CalculationRun" ADD CONSTRAINT "CalculationRun_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalculationLine" ADD CONSTRAINT "CalculationLine_runId_fkey" FOREIGN KEY ("runId") REFERENCES "CalculationRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalculationLine" ADD CONSTRAINT "CalculationLine_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalculationLine" ADD CONSTRAINT "CalculationLine_rubriqueId_fkey" FOREIGN KEY ("rubriqueId") REFERENCES "PayrollRubrique"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
