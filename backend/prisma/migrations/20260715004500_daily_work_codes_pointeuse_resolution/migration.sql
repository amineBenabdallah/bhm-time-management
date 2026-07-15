-- AddEnumValue
ALTER TYPE "RubriqueOperation" ADD VALUE 'DISPLACEMENT_DAYS';

-- CreateEnum
CREATE TYPE "WorkEntrySource" AS ENUM ('OCR', 'POINTEUSE', 'MANUAL');

-- AlterTable
ALTER TABLE "OcrExtractionRow" ADD COLUMN "workCode" TEXT;

-- AlterTable
ALTER TABLE "ValidatedTimeEntry"
ADD COLUMN "sourceTimeClockEntryId" TEXT,
ADD COLUMN "workCode" TEXT,
ADD COLUMN "isDisplacement" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sourceType" "WorkEntrySource" NOT NULL DEFAULT 'OCR';

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_sourceTimeClockEntryId_idx" ON "ValidatedTimeEntry"("sourceTimeClockEntryId");

-- CreateIndex
CREATE INDEX "ValidatedTimeEntry_sourceType_idx" ON "ValidatedTimeEntry"("sourceType");

-- AddForeignKey
ALTER TABLE "ValidatedTimeEntry" ADD CONSTRAINT "ValidatedTimeEntry_sourceTimeClockEntryId_fkey" FOREIGN KEY ("sourceTimeClockEntryId") REFERENCES "TimeClockEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
