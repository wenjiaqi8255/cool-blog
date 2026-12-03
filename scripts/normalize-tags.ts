#!/usr/bin/env node
/**
 * Normalize the tag vocabulary across existing articles.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/normalize-tags.ts --dry-run
 *   dotenv -e .env -- tsx scripts/normalize-tags.ts --apply
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

const RENAME: Record<string, string> = {
  Log: 'Dev Log',
  React_Native: 'React Native',
  expo: 'Expo',
  工具设计: 'Tool Design',
  工具: 'Tool Design',
  architecture: 'Architecture',
  LLM: 'AI',
  机器学习: 'ML',
  时序: 'ML',
  因果推断: 'ML',
  综述: 'Research',
  MaBot: 'Product',
  engineering: 'Engineering',
  maps: 'Maps',
  transit: 'Transit',
  fallback: 'Fallback',
};

const DROP = new Set(['Thinking']);

function normalize(tags: string[]): string[] {
  const next: string[] = [];
  for (const tag of tags) {
    if (DROP.has(tag)) continue;
    const renamed = RENAME[tag] ?? tag;
    if (!next.includes(renamed)) next.push(renamed);
  }
  return next;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  const rows = await db
    .select({
      id: schema.articles.id,
      slug: schema.articles.slug,
      tags: schema.articles.tags,
      status: schema.articles.status,
    })
    .from(schema.articles)
    .where(isNull(schema.articles.deleted_at));

  console.log(apply ? 'APPLY — writing normalized tags' : 'DRY RUN — no writes');

  for (const row of rows) {
    const current = row.tags ?? [];
    const next = normalize(current);
    if (JSON.stringify(current) === JSON.stringify(next)) continue;

    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${row.slug} (${row.status})`);
    console.log(`  before: [${current.join(', ')}]`);
    console.log(`  after:  [${next.join(', ')}]`);

    if (apply) {
      await db
        .update(schema.articles)
        .set({ tags: next, updated_at: new Date() })
        .where(eq(schema.articles.id, row.id));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});