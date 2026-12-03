#!/usr/bin/env node
/**
 * Publish one article from a markdown file.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/publish-article.ts \
 *     --file docs/content/drafts/map-fallback-trap-v1.md \
 *     --slug map-fallback-trap \
 *     --title "地图类应用的 Fallback 陷阱" \
 *     --excerpt "看起来正常，才是最危险的状态。" \
 *     --tags "Engineering,Maps,Architecture,Fallback" \
 *     --image /images/articles/map-fallback-trap/route-card.png \
 *     --old-slug di-tu-lei-ying-yong-de-fallback-xian-jing- \
 *     --apply
 *
 * Defaults to dry-run. Existing rows are updated when --old-slug is given.
 */

import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function requireArg(name: string): string {
  const value = arg(name);
  if (!value) throw new Error(`--${name} is required`);
  return value;
}

function loadBody(file: string): string {
  let raw = fs.readFileSync(path.resolve(file), 'utf8').trim();
  if (raw.startsWith('---')) {
    raw = raw.replace(/^---[\s\S]*?---\n*/, '');
  }
  return raw.replace(/^# .+\n+/, '').trim();
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const file = requireArg('file');
  const slug = requireArg('slug');
  const title = requireArg('title');
  const excerpt = requireArg('excerpt');
  const tags = requireArg('tags').split(',').map((tag) => tag.trim()).filter(Boolean);
  const image = arg('image');
  const oldSlug = arg('old-slug');
  const series = arg('series');
  const seriesOrder = arg('series-order') ? Number(arg('series-order')) : undefined;
  const body = loadBody(file);

  const db = drizzle(neon(process.env.DATABASE_URL || ''), { schema });
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');

  const existing = oldSlug
    ? await db
        .select({ id: schema.articles.id })
        .from(schema.articles)
        .where(and(eq(schema.articles.slug, oldSlug), isNull(schema.articles.deleted_at)))
        .limit(1)
    : [];

  const conflict = await db
    .select({ id: schema.articles.id })
    .from(schema.articles)
    .where(and(eq(schema.articles.slug, slug), isNull(schema.articles.deleted_at)))
    .limit(1);

  if (conflict.length > 0 && !existing.length) {
    throw new Error(`Slug already exists: ${slug} (id ${conflict[0].id})`);
  }

  const action = existing.length > 0 ? 'UPDATE' : 'INSERT';
  console.log(
    `${apply ? action : `WOULD ${action}`} ${slug}${oldSlug ? ` (from ${oldSlug})` : ''}  ${body.length} chars`
  );

  if (!apply) {
    console.log('Dry run. Re-run with --apply to write.');
    return;
  }

  const now = new Date();
  const values = {
    slug,
    title,
    body,
    excerpt,
    tags,
    image: image ?? null,
    series: series ?? null,
    series_order: seriesOrder ?? null,
    date: now,
    status: 'published',
    updated_at: now,
  };

  if (existing.length > 0) {
    await db
      .update(schema.articles)
      .set(values)
      .where(eq(schema.articles.id, existing[0].id));
  } else {
    await db.insert(schema.articles).values({ ...values, created_at: now });
  }

  console.log('DONE');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});