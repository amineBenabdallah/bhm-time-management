-- CreateEnum
CREATE TYPE "OcrJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "OcrJob" (
    "id" TEXT NOT NULL,
    "documentFileId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "status" "OcrJobStatus" NOT NULL DEFAULT 'PENDING',
    "processorName" TEXT,
    "rawText" TEXT,
    "rawResponse" JSONB,
    "summary" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "OcrJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OcrExtractionRow" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "employeeId" TEXT,
    "matricule" TEXT,
    "employeeName" TEXT,
    "workDate" TIMESTAMP(3),
    "workedMinutes" INTEGER,
    "confidence" DOUBLE PRECISION,
    "rawText" TEXT,
    "rawData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OcrExtractionRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OcrJob_documentFileId_idx" ON "OcrJob"("documentFileId");

-- CreateIndex
CREATE INDEX "OcrJob_createdById_idx" ON "OcrJob"("createdById");

-- CreateIndex
CREATE INDEX "OcrJob_status_idx" ON "OcrJob"("status");

-- CreateIndex
CREATE INDEX "OcrJob_createdAt_idx" ON "OcrJob"("createdAt");

-- CreateIndex
CREATE INDEX "OcrExtractionRow_jobId_idx" ON "OcrExtractionRow"("jobId");

-- CreateIndex
CREATE INDEX "OcrExtractionRow_employeeId_idx" ON "OcrExtractionRow"("employeeId");

-- CreateIndex
CREATE INDEX "OcrExtractionRow_matricule_idx" ON "OcrExtractionRow"("matricule");

-- CreateIndex
CREATE INDEX "OcrExtractionRow_workDate_idx" ON "OcrExtractionRow"("workDate");

-- AddForeignKey
ALTER TABLE "OcrJob" ADD CONSTRAINT "OcrJob_documentFileId_fkey" FOREIGN KEY ("documentFileId") REFERENCES "DocumentFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OcrJob" ADD CONSTRAINT "OcrJob_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OcrExtractionRow" ADD CONSTRAINT "OcrExtractionRow_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "OcrJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OcrExtractionRow" ADD CONSTRAINT "OcrExtractionRow_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
