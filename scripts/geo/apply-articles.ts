#!/usr/bin/env node
/**
 * Apply the two GEO article revisions to the database.
 *
 * The article bodies live in Postgres, not in this repository, so this script
 * is the bridge between the reviewed Markdown in docs/geo/articles and the
 * live rows. It is dry-run by default; pass --apply to write.
 *
 * Usage:
 *   DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts
 *   DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts --apply
 *   DATABASE_URL=... pnpm exec tsx scripts/geo/apply-articles.ts --apply --only=supabase-python-auth
 *
 * It updates body, excerpt and updated_at only. title, date, tags, series and
 * status are left alone. Before writing, the current row is saved to
 * .geo-backups/ so a revert does not depend on a database snapshot.
 */

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../../src/db/schema';

const ARTICLES_DIR = path.resolve('docs/geo/articles');
const BACKUP_DIR = path.resolve('.geo-backups');

interface GeoArticle {
  slug: string;
  title: string;
  excerpt: string;
  updated: string;
  body: string;
  file: string;
}

function arg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const match = process.argv.find((value) => value.startsWith(prefix));
  return match?.slice(prefix.length);
}

function readArticles(only?: string): GeoArticle[] {
  if (!fs.existsSync(ARTICLES_DIR)) {
    throw new Error(`Missing article directory: ${ARTICLES_DIR}`);
  }

  const files = fs
    .readdirSync(ARTICLES_DIR)
    .filter((file) => file.endsWith('.md'))
    .sort();

  const articles = files.map((file) => {
    const fullPath = path.join(ARTICLES_DIR, file);
    const parsed = matter(fs.readFileSync(fullPath, 'utf8'));
    const data = parsed.data as Record<string, unknown>;

    const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    const excerpt = typeof data.excerpt === 'string' ? data.excerpt.trim() : '';
    // YAML parses an unquoted YYYY-MM-DD as a Date.
    const updated =
      data.updated instanceof Date
        ? data.updated.toISOString().slice(0, 10)
        : typeof data.updated === 'string'
          ? data.updated.trim()
          : '';

    if (!slug || !title || !excerpt || !updated) {
      throw new Error(`${file}: frontmatter needs slug, title, excerpt and updated`);
    }

    if (Number.isNaN(new Date(`${updated}T00:00:00.000Z`).getTime())) {
      throw new Error(`${file}: updated must be YYYY-MM-DD, got "${updated}"`);
    }

    const body = parsed.content
      .trim()
      .replace(/^# .+\n+/, '')
      .trim();

    if (!body) {
      throw new Error(`${file}: body is empty`);
    }

    return { slug, title, excerpt, updated, body, file };
  });

  const selected = only ? articles.filter((article) => article.slug === only) : articles;
  if (selected.length === 0) {
    throw new Error(`No article matched ${only ? `--only=${only}` : 'the article directory'}`);
  }

  return selected;
}

function backup(row: {
  slug: string;
  body: string;
  excerpt: string | null;
  updated_at: Date;
}): string {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(BACKUP_DIR, `${row.slug}-${stamp}.json`);
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        slug: row.slug,
        body: row.body,
        excerpt: row.excerpt,
        updated_at: row.updated_at.toISOString(),
        backed_up_at: new Date().toISOString(),
      },
      null,
      2
    )
  );
  return file;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const only = arg('only');
  const articles = readArticles(only);

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }

  const db = drizzle(neon(process.env.DATABASE_URL), { schema });
  let changed = 0;

  for (const article of articles) {
    const rows = await db
      .select({
        id: schema.articles.id,
        title: schema.articles.title,
        body: schema.articles.body,
        excerpt: schema.articles.excerpt,
        updated_at: schema.articles.updated_at,
      })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, article.slug), isNull(schema.articles.deleted_at)))
      .limit(1);

    const row = rows[0];
    if (!row) {
      throw new Error(`${article.slug}: no active article row found`);
    }

    if (row.title !== article.title) {
      console.warn(
        `${article.slug}: frontmatter title differs from the database title\n` +
          `  database: ${row.title}\n` +
          `  file:     ${article.title}`
      );
    }

    const bodyChanged = row.body.trim() !== article.body;
    const excerptChanged = (row.excerpt ?? '') !== article.excerpt;
    const updatedAt = new Date(`${article.updated}T00:00:00.000Z`);
    const oldChars = row.body.length;
    const newChars = article.body.length;

    console.log(`${apply ? 'APPLY' : 'WOULD UPDATE'} ${article.slug} (id ${row.id})`);
    console.log(`  body:    ${oldChars} -> ${newChars} chars${bodyChanged ? '' : ' (unchanged)'}`);
    console.log(`  excerpt: ${excerptChanged ? 'changed' : 'unchanged'}`);
    console.log(`  updated: ${row.updated_at.toISOString().slice(0, 10)} -> ${article.updated}`);

    if (!bodyChanged && !excerptChanged) {
      console.log('  skip: nothing to write');
      continue;
    }

    changed += 1;

    if (!apply) {
      continue;
    }

    const backupFile = backup({
      slug: article.slug,
      body: row.body,
      excerpt: row.excerpt,
      updated_at: row.updated_at,
    });
    console.log(`  backup:  ${path.relative(process.cwd(), backupFile)}`);

    await db
      .update(schema.articles)
      .set({
        body: article.body,
        excerpt: article.excerpt,
        updated_at: updatedAt,
      })
      .where(eq(schema.articles.id, row.id));
  }

  console.log(
    apply
      ? `\nDone. ${changed} article(s) updated.`
      : `\nDry run. ${changed} article(s) would change. Re-run with --apply to write.`
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});