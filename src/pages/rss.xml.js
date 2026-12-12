import rss from '@astrojs/rss';
import { listPublishedArticles } from '../lib/articles';
import { branding } from '../config/branding';

export async function GET(context) {
  const articles = await listPublishedArticles();

  const items = articles.map((article) => ({
    title: article.title,
    pubDate: article.date,
    description: article.excerpt || '',
    link: `/articles/${article.slug}`,
    content: article.body,
  }));

  return rss({
    title: branding.siteName,
    description: branding.siteDescription,
    site: context.site,
    items,
    customData: '<language>zh-cn</language>',
  });
}