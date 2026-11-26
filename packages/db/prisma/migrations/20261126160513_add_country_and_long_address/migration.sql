BEGIN;
-- AlterTable
ALTER TABLE "city" ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'NO';

-- AlterTable
ALTER TABLE "venue" ADD COLUMN     "longAddress" TEXT;

UPDATE "venue" SET "longAddress" = "address";

ALTER TABLE "venue" ALTER COLUMN "longAddress" SET NOT NULL;

ALTER TABLE "city" ALTER COLUMN "country" DROP DEFAULT;

COMMIT;
