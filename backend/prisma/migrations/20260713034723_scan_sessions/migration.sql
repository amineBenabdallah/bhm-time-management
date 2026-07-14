-- CreateEnum
CREATE TYPE "ScanSessionStatus" AS ENUM ('OPEN', 'COMPLETED', 'EXPIRED');

-- CreateTable
CREATE TABLE "ScanSession" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" "ScanSessionStatus" NOT NULL DEFAULT 'OPEN',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ScanSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScanPhoto" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "documentFileId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScanPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScanSession_token_key" ON "ScanSession"("token");

-- CreateIndex
CREATE INDEX "ScanSession_period_idx" ON "ScanSession"("period");

-- CreateIndex
CREATE INDEX "ScanSession_status_idx" ON "ScanSession"("status");

-- CreateIndex
CREATE INDEX "ScanSession_createdById_idx" ON "ScanSession"("createdById");

-- CreateIndex
CREATE INDEX "ScanSession_expiresAt_idx" ON "ScanSession"("expiresAt");

-- CreateIndex
CREATE INDEX "ScanPhoto_sessionId_idx" ON "ScanPhoto"("sessionId");

-- CreateIndex
CREATE INDEX "ScanPhoto_documentFileId_idx" ON "ScanPhoto"("documentFileId");

-- CreateIndex
CREATE INDEX "ScanPhoto_orderIndex_idx" ON "ScanPhoto"("orderIndex");

-- AddForeignKey
ALTER TABLE "ScanSession" ADD CONSTRAINT "ScanSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanPhoto" ADD CONSTRAINT "ScanPhoto_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ScanSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScanPhoto" ADD CONSTRAINT "ScanPhoto_documentFileId_fkey" FOREIGN KEY ("documentFileId") REFERENCES "DocumentFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
