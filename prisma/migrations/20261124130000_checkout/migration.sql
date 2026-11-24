ALTER TABLE "ShopOrder" ALTER COLUMN "userId" DROP NOT NULL;

ALTER TABLE "ShopOrder" DROP CONSTRAINT "ShopOrder_userId_fkey";
ALTER TABLE "ShopOrder" ADD CONSTRAINT "ShopOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ShopOrder" ADD COLUMN "accessToken" TEXT;
UPDATE "ShopOrder" SET "accessToken" = "id" WHERE "accessToken" IS NULL;
ALTER TABLE "ShopOrder" ALTER COLUMN "accessToken" SET NOT NULL;
CREATE UNIQUE INDEX "ShopOrder_accessToken_key" ON "ShopOrder"("accessToken");

ALTER TABLE "ShopOrder" ADD COLUMN "shippingName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "phone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "address1" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "address2" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "city" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "region" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "postalCode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "country" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "shippingCents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ShopOrder" ADD COLUMN "paymentBrand" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "paymentLast4" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "paidAt" TIMESTAMP(3);

CREATE INDEX "ShopOrder_status_createdAt_idx" ON "ShopOrder"("status", "createdAt");
