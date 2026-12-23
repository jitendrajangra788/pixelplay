-- AlterTable
ALTER TABLE "Setting" ADD COLUMN "homeEyebrow" TEXT NOT NULL DEFAULT 'Challenge · Solve · Evolve',
ADD COLUMN "homeTitle" TEXT NOT NULL DEFAULT 'Premium Intelligence',
ADD COLUMN "homeTitleAccent" TEXT NOT NULL DEFAULT 'Puzzles',
ADD COLUMN "homeSubtitle" TEXT NOT NULL DEFAULT 'Mechanical · Logical · Educational',
ADD COLUMN "homeCtaLabel" TEXT NOT NULL DEFAULT 'Shop Now',
ADD COLUMN "homeCtaHref" TEXT NOT NULL DEFAULT '/puzzles',
ADD COLUMN "homeBannerImage" TEXT NOT NULL DEFAULT '',
ADD COLUMN "homeFeaturedIds" TEXT NOT NULL DEFAULT '',
ADD COLUMN "homeSections" TEXT NOT NULL DEFAULT 'benefits,featured,categories,steps,guide',
ADD COLUMN "homeHiddenSections" TEXT NOT NULL DEFAULT '';
