-- CreateEnum
CREATE TYPE "ExportFormat" AS ENUM ('XLSX');

-- CreateEnum
CREATE TYPE "ExportStatus" AS ENUM ('GENERATED', 'FAILED');

-- CreateTable
CREATE TABLE "PayrollExport" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "format" "ExportFormat" NOT NULL DEFAULT 'XLSX',
    "status" "ExportStatus" NOT NULL DEFAULT 'GENERATED',
    "fileName" TEXT NOT NULL,
    "summary" JSONB NOT NULL,
    "calculationRunId" TEXT NOT NULL,
    "documentFileId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollExport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PayrollExport_period_idx" ON "PayrollExport"("period");

-- CreateIndex
CREATE INDEX "PayrollExport_format_idx" ON "PayrollExport"("format");

-- CreateIndex
CREATE INDEX "PayrollExport_status_idx" ON "PayrollExport"("status");

-- CreateIndex
CREATE INDEX "PayrollExport_calculationRunId_idx" ON "PayrollExport"("calculationRunId");

-- CreateIndex
CREATE INDEX "PayrollExport_documentFileId_idx" ON "PayrollExport"("documentFileId");

-- CreateIndex
CREATE INDEX "PayrollExport_createdById_idx" ON "PayrollExport"("createdById");

-- CreateIndex
CREATE INDEX "PayrollExport_createdAt_idx" ON "PayrollExport"("createdAt");

-- AddForeignKey
ALTER TABLE "PayrollExport" ADD CONSTRAINT "PayrollExport_calculationRunId_fkey" FOREIGN KEY ("calculationRunId") REFERENCES "CalculationRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollExport" ADD CONSTRAINT "PayrollExport_documentFileId_fkey" FOREIGN KEY ("documentFileId") REFERENCES "DocumentFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollExport" ADD CONSTRAINT "PayrollExport_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
