import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const base = site?.origin ?? 'https://blog.wenjiaqi.top';
  return new Response(
    `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml`,
    {
      headers: {
        'Content-Type': 'text/plain'
      }
    }
  );
};