import { db } from '../db';
import { articles } from '../db/schema';
import { eq, and, isNull, desc, sql } from 'drizzle-orm';

/**
 * Article interface matching database schema
 */
export interface Article {
  id: number;
  title: string;
  slug: string;
  date: Date;
  tags: string[] | null;
  excerpt: string | null;
  body: string;
  image: string | null; // Optional image URL for portfolio cards
  series: string | null;
  series_order: number | null;
  status: 'draft' | 'published';
  deleted_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Returns all published, non-deleted articles sorted by date descending
 */
export async function listPublishedArticles(): Promise<Article[]> {
  const result = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.status, 'published'),
        isNull(articles.deleted_at),
        sql`${articles.date} <= now()`
      )
    )
    .orderBy(desc(articles.date));

  return result;
}

/**
 * Returns a single published article by slug, or undefined if not found
 */
export async function getPublishedArticleBySlug(slug: string): Promise<Article | undefined> {
  const result = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.slug, slug),
        eq(articles.status, 'published'),
        isNull(articles.deleted_at),
        sql`${articles.date} <= now()`
      )
    )
    .limit(1);

  return result[0];
}

/**
 * Returns all published, non-deleted articles with Project tag for portfolio display
 */
export async function listPortfolioArticles(): Promise<Article[]> {
  const result = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.status, 'published'),
        isNull(articles.deleted_at),
        sql`${articles.date} <= now()`,
        sql`${articles.tags} @> '{"Project"}'`
      )
    )
    .orderBy(desc(articles.date));

  return result;
}

/**
 * Returns the published parts of a series, ordered by series_order then date.
 */
export async function listSeriesArticles(series: string): Promise<Article[]> {
  const result = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.status, 'published'),
        isNull(articles.deleted_at),
        eq(articles.series, series),
        sql`${articles.date} <= now()`
      )
    )
    .orderBy(articles.series_order, articles.date);

  return result;
}

/**
 * Cache for portfolio articles (60 second TTL)
 */
let cachedPortfolioArticles: Article[] | null = null;
let portfolioCacheExpiry = 0;

/**
 * Returns cached portfolio articles, refreshing every 60 seconds
 */
export async function listPortfolioArticlesCached(): Promise<Article[]> {
  const now = Date.now();

  if (cachedPortfolioArticles && now < portfolioCacheExpiry) {
    return cachedPortfolioArticles;
  }

  cachedPortfolioArticles = await listPortfolioArticles();
  portfolioCacheExpiry = now + 60000; // 60 seconds

  return cachedPortfolioArticles;
}