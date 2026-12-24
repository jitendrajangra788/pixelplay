-- AlterTable
ALTER TABLE "Admin" ADD COLUMN "customAccess" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[];
