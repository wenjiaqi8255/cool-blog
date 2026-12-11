#!/usr/bin/env tsx
/**
 * Build article cover derivatives from the local cover maps.
 *
 * Sources are the author's own project screenshots / diagrams. The sources
 * live outside the repo (or in public/images); only the generated WebP
 * derivatives and the public manifest are committed.
 *
 * Usage:
 *   pnpm covers:build --map=project
 *   pnpm covers:build --map=all --dry-run
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

type RatioKey = '1x1' | '2x1' | '1x2';
type Orientation = 'landscape' | 'portrait' | 'square';

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CoverMapEntry {
  slug: string;
  title: string;
  kind: 'product' | 'terminal' | 'session' | 'diagram';
  source: string | null;
  crop: CropBox | null;
  ratio: string;
  note?: string;
}

interface ManifestEntry {
  kind: CoverMapEntry['kind'];
  orientation: Orientation;
  alt: string;
  fit: 'cover' | 'contain';
  images: Record<RatioKey, string>;
}

interface Manifest {
  version: 1;
  covers: Record<string, ManifestEntry>;
}

const RATIOS: Record<RatioKey, { width: number; height: number; orientation: Orientation }> = {
  '1x1': { width: 800, height: 800, orientation: 'square' },
  '2x1': { width: 1600, height: 800, orientation: 'landscape' },
  '1x2': { width: 800, height: 1600, orientation: 'portrait' },
};

const ROOT = process.cwd();
const PROJECT_MAP = path.join(ROOT, 'docs/content/cover-map.json');
const DEV_MAP = path.join(ROOT, 'docs/content/cover-map-dev.json');
const OUT_DIR = path.join(ROOT, 'public/images/covers');
const MANIFEST_PATH = path.join(ROOT, 'src/generated/covers.json');

function parseArgs(argv: string[]): { maps: 'project' | 'dev' | 'all'; dryRun: boolean } {
  const mapArg = argv.find((arg) => arg.startsWith('--map='))?.split('=')[1] ?? 'project';
  if (mapArg !== 'project' && mapArg !== 'dev' && mapArg !== 'all') {
    throw new Error(`Unknown map: ${mapArg}. Use project, dev or all.`);
  }
  return { maps: mapArg, dryRun: argv.includes('--dry-run') };
}

async function readMap(file: string): Promise<CoverMapEntry[]> {
  const raw = await fs.readFile(file, 'utf8');
  return JSON.parse(raw) as CoverMapEntry[];
}

function orientationForRatio(ratio: string): Orientation {
  if (ratio === '1:2') return 'portrait';
  if (ratio === '1:1') return 'square';
  return 'landscape';
}

async function assertSourceFits(source: string, crop: CropBox | null): Promise<void> {
  if (!crop) return;
  const meta = await sharp(source, { density: 192 }).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (crop.x < 0 || crop.y < 0 || crop.x + crop.w > width || crop.y + crop.h > height) {
    throw new Error(
      `Crop ${JSON.stringify(crop)} exceeds source ${width}x${height}: ${source}`
    );
  }
}

async function buildEntry(entry: CoverMapEntry, dryRun: boolean): Promise<ManifestEntry | null> {
  if (!entry.source) return null;

  const source = entry.source.replace(/^~(?=\/)/, process.env.HOME ?? '');
  await fs.access(source);
  await assertSourceFits(source, entry.crop);

  const fit: 'cover' | 'contain' = entry.kind === 'diagram' ? 'contain' : 'cover';
  const images = {} as Record<RatioKey, string>;

  for (const [ratioKey, config] of Object.entries(RATIOS) as Array<[RatioKey, typeof RATIOS[RatioKey]]>) {
    const relative = `/images/covers/${entry.slug}/${ratioKey}.webp`;
    const output = path.join(OUT_DIR, entry.slug, `${ratioKey}.webp`);
    images[ratioKey] = relative;

    if (dryRun) {
      console.log(`[dry-run] ${entry.slug} ${ratioKey} -> ${relative}`);
      continue;
    }

    await fs.mkdir(path.dirname(output), { recursive: true });

    let pipeline = sharp(source, { density: 192 });
    if (entry.crop) {
      pipeline = pipeline.extract({
        left: entry.crop.x,
        top: entry.crop.y,
        width: entry.crop.w,
        height: entry.crop.h,
      });
    }

    pipeline = pipeline.resize(config.width, config.height, {
      fit,
      position: entry.crop ? 'centre' : entry.kind === 'diagram' ? 'centre' : 'attention',
      background: '#F7F7F7',
    });

    await pipeline.webp({ quality: 82, effort: 4 }).toFile(output);
  }

  return {
    kind: entry.kind,
    orientation: orientationForRatio(entry.ratio),
    alt: `${entry.title} 封面`,
    fit,
    images,
  };
}

async function main(): Promise<void> {
  const { maps, dryRun } = parseArgs(process.argv.slice(2));
  const entries: CoverMapEntry[] = [];

  if (maps === 'project' || maps === 'all') entries.push(...(await readMap(PROJECT_MAP)));
  if (maps === 'dev' || maps === 'all') entries.push(...(await readMap(DEV_MAP)));

  // Project map wins when a slug appears in both maps.
  const bySlug = new Map<string, CoverMapEntry>();
  for (const entry of entries) {
    if (!bySlug.has(entry.slug)) bySlug.set(entry.slug, entry);
  }

  const manifest: Manifest = { version: 1, covers: {} };
  const built: string[] = [];
  const skipped: string[] = [];

  for (const entry of bySlug.values()) {
    if (!entry.source) {
      skipped.push(entry.slug);
      continue;
    }
    const manifestEntry = await buildEntry(entry, dryRun);
    if (manifestEntry) {
      manifest.covers[entry.slug] = manifestEntry;
      built.push(entry.slug);
    }
  }

  if (!dryRun) {
    await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
    await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  }

  console.log(`\nBuilt ${built.length} covers, skipped ${skipped.length} without a source.`);
  if (skipped.length) console.log(`Skipped: ${skipped.join(', ')}`);
  if (!dryRun) console.log(`Manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});