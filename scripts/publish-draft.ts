#!/usr/bin/env node
/**
 * Publish curated Markdown drafts into the blog database.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/publish-draft.ts --dry-run docs/content/drafts/*.md
 *   dotenv -e .env -- tsx scripts/publish-draft.ts --publish docs/content/drafts/*.md
 *
 * Safety:
 *   - dry-run is the default; --publish is required to write.
 *   - existing published slugs are skipped unless --update is passed.
 */

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { generateSlug } from '../src/lib/mcp/slugify';

interface Draft {
  file: string;
  title: string;
  slug: string;
  date: Date;
  tags: string[];
  excerpt: string | null;
  body: string;
  series: string | null;
  seriesOrder: number | null;
  status: 'draft' | 'published';
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function parseDraft(file: string): Draft {
  const raw = fs.readFileSync(file, 'utf-8');
  const { data, content } = matter(raw);

  if (!data.title || typeof data.title !== 'string') {
    throw new Error(`${file}: title is required`);
  }

  const dateValue = data.date ? new Date(data.date) : new Date();
  if (Number.isNaN(dateValue.getTime())) {
    throw new Error(`${file}: date is invalid`);
  }

  return {
    file,
    title: data.title,
    slug: data.slug || generateSlug(data.title),
    date: dateValue,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : null,
    body: content.trim(),
    series: typeof data.series === 'string' ? data.series : null,
    seriesOrder: Number.isFinite(Number(data.seriesOrder)) ? Number(data.seriesOrder) : null,
    status: data.status === 'published' ? 'published' : 'draft',
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--publish');
  const update = args.includes('--update');
  const files = args.filter((arg) => !arg.startsWith('--'));

  if (files.length === 0) {
    console.error('No draft files provided.');
    process.exit(1);
  }

  const drafts = files.map(parseDraft);
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  console.log(dryRun ? 'DRY RUN — no writes' : 'PUBLISH MODE — writing to database');
  console.log('');

  for (const draft of drafts) {
    const existing = await db
      .select({ id: schema.articles.id, status: schema.articles.status, title: schema.articles.title })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, draft.slug), isNull(schema.articles.deleted_at)))
      .limit(1);

    const label = `${draft.title}  [${draft.slug}]  ${draft.date.toISOString().slice(0, 10)}  ${draft.status}${draft.series ? `  series:${draft.series}#${draft.seriesOrder}` : ''}`;

    if (existing.length > 0) {
      const row = existing[0];
      if (!update && row.status === 'published') {
        console.log(`SKIP published: ${label}`);
        continue;
      }
      console.log(`UPDATE id=${row.id}: ${label}`);
      if (!dryRun) {
        await db
          .update(schema.articles)
          .set({
            title: draft.title,
            date: draft.date,
            tags: draft.tags,
            excerpt: draft.excerpt,
            body: draft.body,
            series: draft.series,
            series_order: draft.seriesOrder,
            status: draft.status,
            updated_at: new Date(),
          })
          .where(eq(schema.articles.id, row.id));
      }
      continue;
    }

    console.log(`CREATE: ${label}`);
    if (!dryRun) {
      await db.insert(schema.articles).values({
        title: draft.title,
        slug: draft.slug,
        date: draft.date,
        tags: draft.tags,
        excerpt: draft.excerpt,
        body: draft.body,
        series: draft.series,
        series_order: draft.seriesOrder,
        status: draft.status,
      });
    }
  }

  console.log('');
  console.log(dryRun ? 'Done. Re-run with --publish to write.' : 'Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});