import type { APIRoute } from 'astro';
import { listPublishedArticles } from '../lib/articles';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const base = site?.origin ?? 'https://blog.wenjiaqi.top';
  const articles = await listPublishedArticles();

  const urls = [
    { loc: `${base}/`, lastmod: undefined as Date | undefined },
    { loc: `${base}/articles`, lastmod: articles[0]?.updated_at },
    ...articles.map((article) => ({
      loc: `${base}/articles/${article.slug}`,
      lastmod: article.updated_at,
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((entry) => {
    const lastmod = entry.lastmod
      ? `\n    <lastmod>${entry.lastmod.toISOString()}</lastmod>`
      : '';
    return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmod}\n  </url>`;
  })
  .join('\n')}
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};