#!/usr/bin/env node
/**
 * Refresh the homepage portfolio by tagging recent project articles.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/portfolio-refresh.ts --dry-run
 *   dotenv -e .env -- tsx scripts/portfolio-refresh.ts --apply
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

const updates = [
  { slug: 'cenv-claude-code-provider-switcher', add: ['Project', 'featured'] },
  { slug: 'browser-harness-guide', add: ['Project', 'featured'] },
  { slug: '-app-mcp-server', add: ['Project', 'featured'] },
  { slug: 'similarity-engine-ai', add: ['Project'] },
  { slug: 'vibetrip-x-cloudflare', add: ['Project'] },
  { slug: 'gsd-customization-when-subagent-development-meets-progress-tracking', add: ['Project'] },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  console.log(apply ? 'APPLY — writing portfolio tags' : 'DRY RUN — no writes');

  for (const item of updates) {
    const [article] = await db
      .select({ id: schema.articles.id, title: schema.articles.title, tags: schema.articles.tags })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, item.slug), isNull(schema.articles.deleted_at)))
      .limit(1);

    if (!article) {
      console.log(`MISSING: ${item.slug}`);
      continue;
    }

    const tags = Array.from(new Set([...(article.tags ?? []), ...item.add]));
    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${item.slug}: [${tags.join(', ')}]`);

    if (apply) {
      await db
        .update(schema.articles)
        .set({ tags, updated_at: new Date() })
        .where(eq(schema.articles.id, article.id));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});