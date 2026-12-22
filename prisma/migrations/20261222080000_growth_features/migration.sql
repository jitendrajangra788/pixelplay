-- Growth features: Razorpay payment ids, bundle discount, WhatsApp number,
-- review photos, saved addresses, newsletter subscribers, restock alerts.

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN "whatsappNumber" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "bundleMinQty" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Setting" ADD COLUMN "bundleDiscountPercent" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ShopOrder" ADD COLUMN "bundleDiscountCents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ShopOrder" ADD COLUMN "razorpayOrderId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ShopOrder" ADD COLUMN "razorpayPaymentId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Review" ADD COLUMN "imageUrl" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "UserAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Home',
    "name" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "address1" TEXT NOT NULL DEFAULT '',
    "address2" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "region" TEXT NOT NULL DEFAULT '',
    "postalCode" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT 'IN',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT NOT NULL DEFAULT 'footer',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RestockRequest" (
    "id" TEXT NOT NULL,
    "puzzleId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RestockRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserAddress_userId_isDefault_idx" ON "UserAddress"("userId", "isDefault");

-- CreateIndex
CREATE INDEX "UserAddress_userId_createdAt_idx" ON "UserAddress"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- CreateIndex
CREATE INDEX "NewsletterSubscriber_active_createdAt_idx" ON "NewsletterSubscriber"("active", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RestockRequest_puzzleId_email_key" ON "RestockRequest"("puzzleId", "email");

-- CreateIndex
CREATE INDEX "RestockRequest_puzzleId_notifiedAt_idx" ON "RestockRequest"("puzzleId", "notifiedAt");

-- CreateIndex
CREATE INDEX "RestockRequest_notifiedAt_createdAt_idx" ON "RestockRequest"("notifiedAt", "createdAt");

-- AddForeignKey
ALTER TABLE "UserAddress" ADD CONSTRAINT "UserAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RestockRequest" ADD CONSTRAINT "RestockRequest_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "Puzzle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
