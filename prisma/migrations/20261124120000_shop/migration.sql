ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Puzzle" ADD COLUMN "priceCents" INTEGER NOT NULL DEFAULT 0;

UPDATE "Puzzle" SET "priceCents" = 2495 WHERE "slug" = 'letter-wheel-on-its-edge' AND "priceCents" = 0;
UPDATE "Puzzle" SET "priceCents" = 2795 WHERE "slug" = 'letter-wheel-overhead' AND "priceCents" = 0;
UPDATE "Puzzle" SET "priceCents" = 3295 WHERE "slug" = 'the-sliders-underneath' AND "priceCents" = 0;
UPDATE "Puzzle" SET "priceCents" = 3495 WHERE "slug" = 'shift-lock-overhead' AND "priceCents" = 0;
UPDATE "Puzzle" SET "priceCents" = 2995 WHERE "slug" = 'shift-lock-from-the-side' AND "priceCents" = 0;

CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "puzzleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ShopOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'placed',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ShopOrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "puzzleId" TEXT,
    "title" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "ShopOrderItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Review_puzzleId_userId_key" ON "Review"("puzzleId", "userId");
CREATE INDEX "Review_puzzleId_createdAt_idx" ON "Review"("puzzleId", "createdAt");
CREATE INDEX "ShopOrder_userId_createdAt_idx" ON "ShopOrder"("userId", "createdAt");
CREATE INDEX "ShopOrderItem_orderId_idx" ON "ShopOrderItem"("orderId");

ALTER TABLE "Review" ADD CONSTRAINT "Review_puzzleId_fkey" FOREIGN KEY ("puzzleId") REFERENCES "Puzzle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShopOrder" ADD CONSTRAINT "ShopOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShopOrderItem" ADD CONSTRAINT "ShopOrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ShopOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
