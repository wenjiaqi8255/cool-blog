#!/usr/bin/env node
/**
 * Remove Notion export artifacts from article bodies without deleting text.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/cleanup-notion-artifacts.ts --dry-run
 *   dotenv -e .env -- tsx scripts/cleanup-notion-artifacts.ts --apply
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function clean(body: string): { body: string; changes: string[] } {
  const changes: string[] = [];
  let next = body;

  const asideTags = (next.match(/<\/?aside[^>]*>/g) ?? []).length;
  if (asideTags) {
    next = next.replace(/<\/?aside[^>]*>/g, '');
    changes.push(`removed ${asideTags} <aside> tags`);
  }

  const figureTags = (next.match(/<\/?figure[^>]*>/g) ?? []).length;
  if (figureTags) {
    next = next.replace(/<\/?figure[^>]*>/g, '');
    changes.push(`removed ${figureTags} <figure> tags`);
  }

  const encoded = (next.match(/%E2%80%94/g) ?? []).length;
  if (encoded) {
    next = next.replace(/%E2%80%94/g, '—');
    changes.push(`decoded ${encoded} encoded em dashes`);
  }

  const statusLines = (next.match(/^>\s*\*\*状态[:：].*\*\*\s*$/gm) ?? []).length;
  if (statusLines) {
    next = next.replace(/^>\s*\*\*状态[:：].*\*\*\s*$/gm, '');
    changes.push(`removed ${statusLines} draft-status lines`);
  }

  return { body: next, changes };
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  const rows = await db
    .select({
      id: schema.articles.id,
      slug: schema.articles.slug,
      body: schema.articles.body,
      status: schema.articles.status,
    })
    .from(schema.articles)
    .where(isNull(schema.articles.deleted_at));

  console.log(apply ? 'APPLY — writing cleaned bodies' : 'DRY RUN — no writes');

  for (const row of rows) {
    const result = clean(row.body ?? '');
    if (result.changes.length === 0) continue;

    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${row.slug} (${row.status}): ${result.changes.join('; ')}`);
    if (apply) {
      await db
        .update(schema.articles)
        .set({ body: result.body, updated_at: new Date() })
        .where(eq(schema.articles.id, row.id));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});