#!/usr/bin/env tsx
/**
 * Validate the generated cover manifest and (optionally) the published article
 * coverage.
 *
 * Default mode checks that every manifest entry is complete and every file is
 * a readable WebP with the expected dimensions. It reports missing covers but
 * does not fail on them, because the archive is still being filled.
 *
 * Strict mode (`--strict`) fails if any published article has no real cover.
 * That is the release gate.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { neon } from '@neondatabase/serverless';

type RatioKey = '1x1' | '2x1' | '1x2';

interface ManifestEntry {
  kind: 'product' | 'terminal' | 'session' | 'diagram';
  orientation: 'landscape' | 'portrait' | 'square';
  alt: string;
  fit: 'cover' | 'contain';
  images: Record<RatioKey, string>;
}

interface Manifest {
  version: 1;
  covers: Record<string, ManifestEntry>;
}

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'src/generated/covers.json');
const PUBLIC_DIR = path.join(ROOT, 'public');
const EXPECTED: Record<RatioKey, { width: number; height: number }> = {
  '1x1': { width: 800, height: 800 },
  '2x1': { width: 1600, height: 800 },
  '1x2': { width: 800, height: 1600 },
};
const MAX_BYTES = 300 * 1024;

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

async function readManifest(): Promise<Manifest> {
  const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
  return JSON.parse(raw) as Manifest;
}

async function checkEntry(slug: string, entry: ManifestEntry, seen: Map<string, string>): Promise<string[]> {
  const errors: string[] = [];
  const allowedKinds = new Set(['product', 'terminal', 'session', 'diagram']);
  const allowedOrientations = new Set(['landscape', 'portrait', 'square']);
  const allowedFits = new Set(['cover', 'contain']);

  if (!allowedKinds.has(entry.kind)) errors.push(`${slug}: invalid kind ${entry.kind}`);
  if (!allowedOrientations.has(entry.orientation)) errors.push(`${slug}: invalid orientation`);
  if (!allowedFits.has(entry.fit)) errors.push(`${slug}: invalid fit`);
  if (!entry.alt?.trim()) errors.push(`${slug}: empty alt`);

  for (const [ratioKey, expected] of Object.entries(EXPECTED) as Array<[RatioKey, typeof EXPECTED[RatioKey]]>) {
    const publicPath = entry.images?.[ratioKey];
    if (!publicPath) {
      errors.push(`${slug}: missing ${ratioKey} image entry`);
      continue;
    }

    if (seen.has(publicPath)) {
      errors.push(`${slug}: duplicate image source with ${seen.get(publicPath)} (${publicPath})`);
    }
    seen.set(publicPath, slug);

    const absolute = path.join(PUBLIC_DIR, publicPath.replace(/^\//, ''));
    try {
      const stat = await fs.stat(absolute);
      if (stat.size > MAX_BYTES) {
        errors.push(`${slug}/${ratioKey}: ${(stat.size / 1024).toFixed(0)}KB exceeds ${MAX_BYTES / 1024}KB`);
      }
      const meta = await sharp(absolute).metadata();
      if (meta.format !== 'webp') errors.push(`${slug}/${ratioKey}: not WebP (${meta.format})`);
      if (meta.width !== expected.width || meta.height !== expected.height) {
        errors.push(
          `${slug}/${ratioKey}: expected ${expected.width}x${expected.height}, got ${meta.width}x${meta.height}`
        );
      }
    } catch (error) {
      errors.push(`${slug}/${ratioKey}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return errors;
}

async function listPublishedSlugs(): Promise<string[] | null> {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  const sql = neon(url);
  const rows = (await sql`
    SELECT slug FROM articles
    WHERE status = 'published' AND deleted_at IS NULL
    ORDER BY slug
  `) as Array<{ slug: string }>;
  return rows.map((row) => row.slug);
}

async function main(): Promise<void> {
  const strict = process.argv.includes('--strict');
  const manifest = await readManifest();
  const entries = Object.entries(manifest.covers);
  const errors: string[] = [];
  const seen = new Map<string, string>();

  for (const [slug, entry] of entries) {
    errors.push(...(await checkEntry(slug, entry, seen)));
  }

  const published = await listPublishedSlugs();
  const missing = published ? published.filter((slug) => !manifest.covers[slug]) : [];

  console.log(`Manifest: ${entries.length} covers`);
  if (published) {
    console.log(`Published articles: ${published.length}`);
    console.log(`Coverage: ${published.length - missing.length}/${published.length}`);
    if (missing.length) console.log(`Missing (${missing.length}): ${missing.join(', ')}`);
  } else {
    console.log('DATABASE_URL not set; skipped published-article coverage.');
  }

  if (errors.length) {
    console.error(`\n${errors.length} problem(s):`);
    for (const error of errors) console.error(`  - ${error}`);
    fail('Cover validation failed.');
  }

  if (strict && missing.length) {
    fail(`Strict mode: ${missing.length} published article(s) have no real cover.`);
  }

  console.log('\n✓ Manifest and derivative files are valid.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});