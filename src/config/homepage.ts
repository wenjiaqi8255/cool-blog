import type { Article } from '../lib/articles';
import { coverForSlot, getCover } from '../lib/covers';
import type { RecentGithubActivity } from '../lib/github';
import { normalizeImagePath } from '../lib/images';
import type { CardConfig, CardPlacement, CardVariant } from './cards';

export interface HomepageArticleSlot {
  kind: 'article';
  slug: string;
  media: 'image' | 'text';
  variant: CardVariant;
  placement: CardPlacement;
  /** Optional editorial category override shown under the title. */
  metaTag?: string;
  /** Fallback title if the article is absent from a sparse fixture. */
  fallbackTitle: string;
}

export interface HomepageFunctionalSlot {
  kind: 'recent' | 'stats' | 'quote' | 'archive' | 'now' | 'now-tile' | 'banner';
  id: string;
  variant: CardVariant;
  placement: CardPlacement;
}

export type HomepageSlotSpec = HomepageArticleSlot | HomepageFunctionalSlot;

export interface NowConfig {
  text: string;
  tileLines: string[];
  tileStatus: string;
  updatedAt: string;
}

export interface BuildHomepageCardsInput {
  articles: Article[];
  recentArticles: Article[];
  totalPublishedCount: number;
  githubActivity: RecentGithubActivity | null;
  visitorCount: number | null;
  now: NowConfig;
}

/**
 * Explicit A2 homepage composition: 4 columns, 380px row module, 10 rows,
 * 13 articles (11 image + 2 text) interleaved with 7 quiet/functional tiles
 * so every 900px screen shows at most 4 articles.
 */
export const HOMEPAGE_A2_SLOTS: HomepageSlotSpec[] = [
  // Screen 1 (Rows 1–2): 3 articles
  {
    kind: 'article',
    slug: 'hummy',
    media: 'image',
    variant: 'dark',
    placement: { col: 1, row: 1, w: 2, h: 2 },
    fallbackTitle: 'Hummy：把哼出来的旋律，变成能编辑的音符',
  },
  {
    kind: 'article',
    slug: 'preference-finder',
    media: 'image',
    variant: 'light',
    placement: { col: 3, row: 1, w: 2, h: 1 },
    fallbackTitle: 'Preference Finder：你说不清喜欢什么，但选得出这张比那张好',
  },
  {
    kind: 'article',
    slug: 'betterdo-energy-first-productivity',
    media: 'image',
    variant: 'dark',
    placement: { col: 3, row: 2, w: 2, h: 1 },
    metaTag: 'Product',
    fallbackTitle: 'BetterDo：精力优先，才是真正的效率革命',
  },

  // Quiet / functional band (Row 3)
  {
    kind: 'recent',
    id: 'recent',
    variant: 'light',
    placement: { col: 1, row: 3, w: 2, h: 1 },
  },
  {
    kind: 'stats',
    id: 'visitor-stats',
    variant: 'light',
    placement: { col: 3, row: 3, w: 1, h: 1 },
  },
  {
    kind: 'quote',
    id: 'quote',
    variant: 'light',
    placement: { col: 4, row: 3, w: 1, h: 1 },
  },

  // Screen 2 (Rows 4–5): 4 articles + archive tile
  {
    kind: 'article',
    slug: 'manitodo',
    media: 'image',
    variant: 'dark',
    placement: { col: 1, row: 4, w: 1, h: 2 },
    fallbackTitle: 'Manitodo：先让目标以“已经实现”的语气出现',
  },
  {
    kind: 'article',
    slug: 'similarity-engine-ai',
    media: 'image',
    variant: 'light',
    placement: { col: 2, row: 4, w: 2, h: 1 },
    fallbackTitle: 'Similarity Engine：我赢了 AI，然后开始想一个更难的问题',
  },
  {
    kind: 'article',
    slug: 'game-attention-is-all-you-need',
    media: 'image',
    variant: 'dark',
    placement: { col: 4, row: 4, w: 1, h: 1 },
    fallbackTitle: 'Game: Attention is All You Need…?',
  },
  {
    kind: 'article',
    slug: 'jobbai-read-between-the-lines',
    media: 'image',
    variant: 'light',
    placement: { col: 2, row: 5, w: 2, h: 1 },
    metaTag: 'Product',
    fallbackTitle: 'JobbAI：读懂潜台词，以应聘者为中心重新定义找工作',
  },
  {
    kind: 'archive',
    id: 'archive',
    variant: 'light',
    placement: { col: 4, row: 5, w: 1, h: 1 },
  },

  // Breathing strip (Row 6)
  {
    kind: 'now',
    id: 'now-banner',
    variant: 'dark',
    placement: { col: 1, row: 6, w: 4, h: 1 },
  },

  // Screen 3 (Rows 7–8): 4 articles + now quiet tile
  {
    kind: 'article',
    slug: 'mabot',
    media: 'image',
    variant: 'dark',
    placement: { col: 1, row: 7, w: 1, h: 2 },
    fallbackTitle: 'MaBot：一个人做事的时候，有个声音在',
  },
  {
    kind: 'article',
    slug: 'vibetrip-x-cloudflare',
    media: 'image',
    variant: 'light',
    placement: { col: 2, row: 7, w: 2, h: 1 },
    metaTag: 'Architecture',
    fallbackTitle: 'VibeTrip x Cloudflare：技术选型笔记',
  },
  {
    kind: 'article',
    slug: 'livelylearn',
    media: 'image',
    variant: 'dark',
    placement: { col: 4, row: 7, w: 1, h: 1 },
    fallbackTitle: 'LivelyLearn：两个 AI 在你面前聊天，然后你加入',
  },
  {
    kind: 'article',
    slug: 'map-30-munich-rentals-in-10-minutes',
    media: 'image',
    variant: 'light',
    placement: { col: 2, row: 8, w: 2, h: 1 },
    fallbackTitle: '10分钟把慕尼黑的30个私人出租屋标在谷歌地图上',
  },
  {
    kind: 'now-tile',
    id: 'now-tile',
    variant: 'dark',
    placement: { col: 4, row: 8, w: 1, h: 1 },
  },

  // Screen 4 (Rows 9–10): 2 text articles + full archive banner
  {
    kind: 'article',
    slug: 'browser-harness-guide',
    media: 'text',
    variant: 'dark',
    placement: { col: 1, row: 9, w: 2, h: 1 },
    fallbackTitle: 'Browser Harness：让 AI 直接操控你正在用的浏览器',
  },
  {
    kind: 'article',
    slug: 'build-mcp-server-for-your-app',
    media: 'text',
    variant: 'light',
    placement: { col: 3, row: 9, w: 2, h: 1 },
    fallbackTitle: '给自己的 app 做 MCP Server',
  },
  {
    kind: 'banner',
    id: 'all-articles-banner',
    variant: 'light',
    placement: { col: 1, row: 10, w: 4, h: 1 },
  },
];

export const HOMEPAGE_ARTICLE_SLUGS: string[] = HOMEPAGE_A2_SLOTS.filter(
  (slot): slot is HomepageArticleSlot => slot.kind === 'article'
).map((slot) => slot.slug);

function formatArticleDate(date: Date | string): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return String(date);
  return parsed.toISOString().slice(0, 10);
}

function resolveMetaTag(article: Article | undefined, explicit?: string): string {
  if (explicit) return explicit;
  const tag = article?.tags?.find((t) => t !== 'Project' && t !== 'featured');
  return tag ?? 'Project';
}

function buildArticleCard(
  slot: HomepageArticleSlot,
  article: Article | undefined
): CardConfig {
  const { col, row, w, h } = slot.placement;
  const title = article?.title ?? slot.fallbackTitle;
  const metaTag = resolveMetaTag(article, slot.metaTag);
  const date = article ? formatArticleDate(article.date) : undefined;

  const cover = getCover(slot.slug);
  const slottedCover = slot.media === 'image' ? coverForSlot(slot.slug, w, h) : null;
  const image =
    slot.media === 'image'
      ? slottedCover ??
        (article?.image ? normalizeImagePath(article.image, slot.slug) : null)
      : null;

  const type = slot.media === 'image' && image ? 'image' : 'text';

  return {
    id: slot.slug,
    type,
    span: w,
    row: h === 2 ? 2 : undefined,
    variant: slot.variant,
    placement: slot.placement,
    props: {
      title,
      metaTag,
      date,
      // Homepage article cards omit excerpts; full summaries live in the modal/article page.
      isModalTrigger: Boolean(article),
      link: article ? '#' : `/articles/${slot.slug}`,
      ...(type === 'image'
        ? {
            image,
            imageAlt: cover?.alt ?? title,
            coverFit: cover?.fit ?? 'cover',
          }
        : {}),
    },
  };
}

export function buildHomepageCards(input: BuildHomepageCardsInput): CardConfig[] {
  const articleBySlug = new Map(input.articles.map((article) => [article.slug, article]));
  const totalCountText = String(input.totalPublishedCount);

  return HOMEPAGE_A2_SLOTS.map((slot): CardConfig => {
    if (slot.kind === 'article') {
      return buildArticleCard(slot, articleBySlug.get(slot.slug));
    }

    const base = {
      id: slot.id,
      span: slot.placement.w,
      row: slot.placement.h === 2 ? (2 as const) : undefined,
      variant: slot.variant,
      placement: slot.placement,
    };

    switch (slot.kind) {
      case 'recent':
        return {
          ...base,
          type: 'recent',
          props: {
            articles: input.recentArticles,
            github: input.githubActivity,
          },
        };
      case 'stats':
        return {
          ...base,
          type: 'stats',
          props: {
            label: 'REPO ACTIVITY',
            title: 'Visitor Count',
            value:
              input.visitorCount !== null
                ? input.visitorCount.toLocaleString()
                : '---',
          },
        };
      case 'quote':
        return {
          ...base,
          type: 'quote',
          props: {
            label: 'MANIFESTO',
            lines: ['COMPUTING', 'AS CRAFT.'],
            source: 'WEN',
          },
        };
      case 'archive':
        return {
          ...base,
          type: 'archive',
          props: {
            label: 'ARTICLES',
            count: totalCountText,
            linkText: '全部文章',
            link: '/articles',
          },
        };
      case 'now':
        return {
          ...base,
          type: 'now',
          props: {
            mode: 'strip',
            label: 'NOW',
            text: `NOW / 正在做：${input.now.text}`,
          },
        };
      case 'now-tile':
        return {
          ...base,
          type: 'now-tile',
          props: {
            mode: 'tile',
            label: 'NOW',
            lines: input.now.tileLines,
            status: input.now.tileStatus,
          },
        };
      case 'banner':
        return {
          ...base,
          type: 'banner',
          props: {
            title: '全部文章',
            metaTag: 'ARCHIVE',
            countText: `${totalCountText} 篇`,
            link: '/articles',
          },
        };
    }
  });
}
