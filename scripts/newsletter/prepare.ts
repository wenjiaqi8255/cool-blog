#!/usr/bin/env node
/**
 * Prepare a newsletter preview for the latest published article.
 * This script NEVER sends the broadcast; it only creates a draft and emails
 * the author a preview with an approval link.
 *
 * Usage:
 *   dotenv -e .env -- tsx scripts/newsletter/prepare.ts
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import * as schema from '../../src/db/schema';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main(): Promise<void> {
  const db = drizzle(neon(requireEnv('DATABASE_URL')), { schema });

  const [latest] = await db
    .select({ slug: schema.articles.slug, title: schema.articles.title })
    .from(schema.articles)
    .where(
      and(
        eq(schema.articles.status, 'published'),
        isNull(schema.articles.deleted_at),
        sql`${schema.articles.date} <= now()`
      )
    )
    .orderBy(desc(schema.articles.date))
    .limit(1);

  if (!latest) {
    console.log('No published articles.');
    return;
  }

  const existing = await db
    .select({ id: schema.newsletterIssues.id, status: schema.newsletterIssues.status })
    .from(schema.newsletterIssues)
    .where(sql`${schema.newsletterIssues.articleSlugs} @> ARRAY[${latest.slug}]::text[]`)
    .limit(1);

  if (existing.length > 0 && ['preview_sent', 'approved', 'sent'].includes(existing[0].status)) {
    console.log(`Already prepared: ${latest.slug} (issue ${existing[0].id}, ${existing[0].status})`);
    return;
  }

  const site = process.env.PUBLIC_SITE_URL || 'https://blog.wenjiaqi.top';
  const adminKey = requireEnv('NEWSLETTER_ADMIN_KEY');

  const response = await fetch(`${site}/api/newsletter/draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminKey}`,
    },
    body: JSON.stringify({ articleSlugs: [latest.slug] }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Preview request failed (${response.status}): ${JSON.stringify(data)}`);
  }

  console.log('Preview prepared. Approve it from the email; nothing was sent to subscribers.');
  console.log(JSON.stringify(data, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});