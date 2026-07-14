-- CreateEnum
CREATE TYPE "ValidationStatus" AS ENUM ('DRAFT', 'VALIDATED', 'BLOCKED');

-- CreateTable
CREATE TABLE "ValidatedTimeEntry" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "sourceOcrRowId" TEXT,
    "employeeId" TEXT,
    "matricule" TEXT,
    "employeeName" TEXT,
    "workDate" TIMESTAMP(3),
    "workedMinutes" INTEGER,
    "isAbsence" BOOLEAN NOT NULL DEFAULT false,
    "status" "ValidationStatus" NOT NULL DEFAULT 'DRAFT',
    "errors" JSONB NOT NULL,
    "notes" TEXT,
    "validatedById" TEXT,
    "validatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ValidatedTimeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ValidatedTimeEntry_sourceOcrRowId_key" ON "ValidatedTimeEntry"("sourceOcrRowId");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_period_idx" ON "ValidatedTimeEntry"("period");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_status_idx" ON "ValidatedTimeEntry"("status");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_employeeId_idx" ON "ValidatedTimeEntry"("employeeId");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_matricule_idx" ON "ValidatedTimeEntry"("matricule");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_workDate_idx" ON "ValidatedTimeEntry"("workDate");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_validatedById_idx" ON "ValidatedTimeEntry"("validatedById");

-- AddForeignKey
ALTER TABLE "ValidatedTimeEntry" ADD CONSTRAINT "ValidatedTimeEntry_sourceOcrRowId_fkey" FOREIGN KEY ("sourceOcrRowId") REFERENCES "OcrExtractionRow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValidatedTimeEntry" ADD CONSTRAINT "ValidatedTimeEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValidatedTimeEntry" ADD CONSTRAINT "ValidatedTimeEntry_validatedById_fkey" FOREIGN KEY ("validatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
