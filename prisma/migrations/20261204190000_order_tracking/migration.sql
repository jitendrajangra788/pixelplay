-- AlterTable
ALTER TABLE "ShopOrder" ADD COLUMN IF NOT EXISTS "trackingCode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN IF NOT EXISTS "packedAt" TIMESTAMP(3);
ALTER TABLE "ShopOrder" ADD COLUMN IF NOT EXISTS "shippedAt" TIMESTAMP(3);
ALTER TABLE "ShopOrder" ADD COLUMN IF NOT EXISTS "deliveredAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ShopOrder_email_createdAt_idx" ON "ShopOrder"("email", "createdAt");
