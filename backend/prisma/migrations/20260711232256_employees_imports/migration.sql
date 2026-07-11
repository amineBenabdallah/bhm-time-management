-- CreateEnum
CREATE TYPE "EmployeeImportStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EmployeeImportAction" AS ENUM ('NEW', 'UPDATE', 'UNCHANGED', 'REACTIVATE', 'INVALID');

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "matricule" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "fullName" TEXT NOT NULL,
    "jobTitle" TEXT,
    "department" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "importedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeImport" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "status" "EmployeeImportStatus" NOT NULL DEFAULT 'PENDING',
    "summary" JSONB NOT NULL,
    "createdById" TEXT NOT NULL,
    "confirmedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),

    CONSTRAINT "EmployeeImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeImportRow" (
    "id" TEXT NOT NULL,
    "importId" TEXT NOT NULL,
    "employeeId" TEXT,
    "matricule" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "fullName" TEXT,
    "jobTitle" TEXT,
    "department" TEXT,
    "action" "EmployeeImportAction" NOT NULL,
    "errors" JSONB NOT NULL,
    "rawData" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeImportRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Employee_matricule_key" ON "Employee"("matricule");

-- CreateIndex
CREATE INDEX "Employee_fullName_idx" ON "Employee"("fullName");

-- CreateIndex
CREATE INDEX "Employee_isActive_idx" ON "Employee"("isActive");

-- CreateIndex
CREATE INDEX "Employee_department_idx" ON "Employee"("department");

-- CreateIndex
CREATE INDEX "EmployeeImport_period_idx" ON "EmployeeImport"("period");

-- CreateIndex
CREATE INDEX "EmployeeImport_status_idx" ON "EmployeeImport"("status");

-- CreateIndex
CREATE INDEX "EmployeeImport_createdById_idx" ON "EmployeeImport"("createdById");

-- CreateIndex
CREATE INDEX "EmployeeImport_confirmedById_idx" ON "EmployeeImport"("confirmedById");

-- CreateIndex
CREATE INDEX "EmployeeImportRow_importId_idx" ON "EmployeeImportRow"("importId");

-- CreateIndex
CREATE INDEX "EmployeeImportRow_employeeId_idx" ON "EmployeeImportRow"("employeeId");

-- CreateIndex
CREATE INDEX "EmployeeImportRow_action_idx" ON "EmployeeImportRow"("action");

-- CreateIndex
CREATE INDEX "EmployeeImportRow_matricule_idx" ON "EmployeeImportRow"("matricule");

-- AddForeignKey
ALTER TABLE "EmployeeImport" ADD CONSTRAINT "EmployeeImport_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeImport" ADD CONSTRAINT "EmployeeImport_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeImportRow" ADD CONSTRAINT "EmployeeImportRow_importId_fkey" FOREIGN KEY ("importId") REFERENCES "EmployeeImport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeImportRow" ADD CONSTRAINT "EmployeeImportRow_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
