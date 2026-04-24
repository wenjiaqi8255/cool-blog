-- Replace unconditional unique constraint with partial unique index
-- This allows soft-deleted articles to share slugs with new articles
ALTER TABLE "articles" DROP CONSTRAINT IF EXISTS "articles_slug_unique";
CREATE UNIQUE INDEX "articles_slug_active_unique" ON "articles" ("slug") WHERE "deleted_at" IS NULL;
