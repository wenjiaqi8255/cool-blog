#!/usr/bin/env node
/**
 * Rename legacy article slugs and move their image folders.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/rename-slugs.ts --dry-run
 *   dotenv -e .env -- tsx scripts/rename-slugs.ts --apply
 *
 * Activate src/middleware.ts redirects in the same deploy.
 */

import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull, ne } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { articleSlugRedirects } from '../src/config/redirects';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

/** Bodies stored absolute paths like /images/articles/{slug}/file.png during the Notion migration. */
function rewriteImagePaths(value: string | null, oldSlug: string, newSlug: string): { value: string | null; count: number } {
  if (!value) return { value, count: 0 };
  const from = `/images/articles/${oldSlug}/`;
  const count = value.split(from).length - 1;
  return { value: count > 0 ? value.split(from).join(`/images/articles/${newSlug}/`) : value, count };
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  console.log(apply ? 'APPLY — renaming slugs' : 'DRY RUN — no writes');

  for (const [oldSlug, newSlug] of Object.entries(articleSlugRedirects)) {
    const [article] = await db
      .select({
        id: schema.articles.id,
        title: schema.articles.title,
        body: schema.articles.body,
        image: schema.articles.image,
      })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, oldSlug), isNull(schema.articles.deleted_at)))
      .limit(1);

    if (!article) {
      console.log(`MISSING: ${oldSlug}`);
      continue;
    }

    const [conflict] = await db
      .select({ id: schema.articles.id })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, newSlug), ne(schema.articles.id, article.id)))
      .limit(1);

    if (conflict) {
      console.log(`CONFLICT: ${oldSlug} → ${newSlug} (already used by id ${conflict.id})`);
      continue;
    }

    const oldDir = path.join('public/images/articles', oldSlug);
    const newDir = path.join('public/images/articles', newSlug);
    const movesFolder = fs.existsSync(oldDir) && !fs.existsSync(newDir);
    const bodyRewrite = rewriteImagePaths(article.body, oldSlug, newSlug);
    const imageRewrite = rewriteImagePaths(article.image, oldSlug, newSlug);
    const refCount = bodyRewrite.count + imageRewrite.count;

    const notes = [
      movesFolder ? 'move image folder' : null,
      refCount > 0 ? `rewrite ${refCount} image ref${refCount === 1 ? '' : 's'}` : null,
    ].filter(Boolean);
    console.log(
      `${apply ? 'RENAME' : 'WOULD RENAME'} ${oldSlug} → ${newSlug}${notes.length ? ` (+ ${notes.join(', ')})` : ''}`
    );

    if (apply) {
      await db
        .update(schema.articles)
        .set({
          slug: newSlug,
          body: bodyRewrite.value ?? article.body,
          image: imageRewrite.value,
          updated_at: new Date(),
        })
        .where(eq(schema.articles.id, article.id));

      if (movesFolder) {
        fs.renameSync(oldDir, newDir);
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});