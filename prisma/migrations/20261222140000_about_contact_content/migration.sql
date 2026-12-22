-- Admin-editable About and Contact page content.

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN "aboutValues" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "aboutReasons" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "aboutCtaTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "aboutCtaText" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "contactTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "contactIntro" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "contactResponse" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "contactHours" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "contactNotes" TEXT NOT NULL DEFAULT '';
