import type { APIRoute } from 'astro';
import { branding } from '../config/branding';

export const GET: APIRoute = ({ site }) => {
  const base = site?.origin ?? 'https://blog.wenjiaqi.top';
  return new Response(
    `# ${branding.siteName}
# ${branding.siteDescription}
# 所有公开页面允许抓取；AI 搜索爬虫显式放行。

User-agent: *
Allow: /

# AI 搜索爬虫：决定内容能否被检索、引用
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

# 传统搜索爬虫：也是 AI 答案的常见来源
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Baiduspider
Allow: /

# GPTBot 只用于训练，不参与搜索引用；保持默认放行，不单独列出。

Sitemap: ${base}/sitemap.xml`,
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8'
      }
    }
  );
};