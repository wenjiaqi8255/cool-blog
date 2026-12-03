#!/usr/bin/env node
/**
 * Archive or delete low-value drafts (soft delete; they were never published).
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/archive-drafts.ts          # dry run
 *   dotenv -e .env -- tsx scripts/archive-drafts.ts --apply
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq, isNull } from 'drizzle-orm';
import * as schema from '../src/db/schema';

const slugArg = process.argv.includes('--slugs')
  ? process.argv[process.argv.indexOf('--slugs') + 1]
  : undefined;

const drafts = slugArg
  ? slugArg.split(',').map((slug) => ({ slug: slug.trim(), reason: '合并后归档源草稿' }))
  : [
  { slug: '-llm', reason: '时序综述，与博客主线不符，归档' },
  {
    slug: 'gsd-superpowers-pocock-skillssan-ge-kuang-jia-de-he-xin-zhe-xue-cha-zai-na-',
    reason: '与已发布的三技能系统文重复，归档',
  },
  { slug: 'slug-reuse-test', reason: '测试数据，删除' },
  { slug: 'article-444880', reason: '嵌入式 SOP，先归档等作者决定' },
];

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const db = drizzle(neon(process.env.DATABASE_URL), { schema });

  console.log(apply ? 'APPLY — archiving drafts' : 'DRY RUN — no writes');

  for (const draft of drafts) {
    const [row] = await db
      .select({ id: schema.articles.id, title: schema.articles.title })
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, draft.slug), isNull(schema.articles.deleted_at)))
      .limit(1);

    if (!row) {
      console.log(`MISSING: ${draft.slug}`);
      continue;
    }

    console.log(`${apply ? 'ARCHIVE' : 'WOULD ARCHIVE'} ${draft.slug} — ${draft.reason}`);
    if (apply) {
      await db
        .update(schema.articles)
        .set({ status: 'draft', deleted_at: new Date(), updated_at: new Date() })
        .where(eq(schema.articles.id, row.id));
    }
  }

  console.log(apply ? 'DONE' : 'Dry run complete. Re-run with --apply to write.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});