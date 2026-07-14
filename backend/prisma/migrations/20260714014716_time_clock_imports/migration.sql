-- CreateEnum
CREATE TYPE "TimeClockImportStatus" AS ENUM ('IMPORTED', 'HAS_ERRORS');

-- CreateTable
CREATE TABLE "TimeClockImport" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "status" "TimeClockImportStatus" NOT NULL,
    "summary" JSONB NOT NULL,
    "documentFileId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TimeClockImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeClockEntry" (
    "id" TEXT NOT NULL,
    "importId" TEXT NOT NULL,
    "employeeId" TEXT,
    "matricule" TEXT,
    "fullName" TEXT,
    "workDate" TIMESTAMP(3),
    "checkIn" TEXT,
    "checkOut" TEXT,
    "workedMinutes" INTEGER,
    "errors" JSONB NOT NULL,
    "rawData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TimeClockEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimeClockImport_period_idx" ON "TimeClockImport"("period");

-- CreateIndex
CREATE INDEX "TimeClockImport_status_idx" ON "TimeClockImport"("status");

-- CreateIndex
CREATE INDEX "TimeClockImport_documentFileId_idx" ON "TimeClockImport"("documentFileId");

-- CreateIndex
CREATE INDEX "TimeClockImport_createdById_idx" ON "TimeClockImport"("createdById");

-- CreateIndex
CREATE INDEX "TimeClockEntry_importId_idx" ON "TimeClockEntry"("importId");

-- CreateIndex
CREATE INDEX "TimeClockEntry_employeeId_idx" ON "TimeClockEntry"("employeeId");

-- CreateIndex
CREATE INDEX "TimeClockEntry_matricule_idx" ON "TimeClockEntry"("matricule");

-- CreateIndex
CREATE INDEX "TimeClockEntry_workDate_idx" ON "TimeClockEntry"("workDate");

-- AddForeignKey
ALTER TABLE "TimeClockImport" ADD CONSTRAINT "TimeClockImport_documentFileId_fkey" FOREIGN KEY ("documentFileId") REFERENCES "DocumentFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeClockImport" ADD CONSTRAINT "TimeClockImport_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeClockEntry" ADD CONSTRAINT "TimeClockEntry_importId_fkey" FOREIGN KEY ("importId") REFERENCES "TimeClockImport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeClockEntry" ADD CONSTRAINT "TimeClockEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
