-- AlterTable Video
ALTER TABLE "Video" ADD COLUMN IF NOT EXISTS "seoTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Video" ADD COLUMN IF NOT EXISTS "seoDescription" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Video" ADD COLUMN IF NOT EXISTS "focusKeyword" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Video" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "Video_sortOrder_idx" ON "Video"("sortOrder");

-- AlterTable Photo
ALTER TABLE "Photo" ADD COLUMN IF NOT EXISTS "featured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Photo" ADD COLUMN IF NOT EXISTS "published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Photo" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "Photo_published_featured_idx" ON "Photo"("published", "featured");
CREATE INDEX IF NOT EXISTS "Photo_sortOrder_idx" ON "Photo"("sortOrder");

-- AlterTable Blog
ALTER TABLE "Blog" ADD COLUMN IF NOT EXISTS "focusKeyword" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Blog" ADD COLUMN IF NOT EXISTS "featured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Blog" ADD COLUMN IF NOT EXISTS "publishAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Blog_published_featured_idx" ON "Blog"("published", "featured");
CREATE INDEX IF NOT EXISTS "Blog_publishAt_idx" ON "Blog"("publishAt");
