/**
 * Normalize legacy Notion image references.
 *
 * The migration stored bare filenames like `hero.png` in article bodies and
 * image fields. Requesting those from the site root produced 500s.
 */

export function normalizeImagePath(src: string, slug?: string): string {
  const value = src.trim();
  if (!value) return value;
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:')) return value;
  if (value.startsWith('/images/')) return value;

  const filename = value.replace(/^\.?\//, '');
  return slug ? `/images/articles/${slug}/${filename}` : `/${filename}`;
}

export function extractFirstImage(body: string, slug?: string): string | null {
  const mdMatch = body.match(/!\[.*?\]\((.*?)\)/);
  if (mdMatch) return normalizeImagePath(mdMatch[1], slug);

  const htmlMatch = body.match(/<img.*?src=["'](.*?)["']/);
  if (htmlMatch) return normalizeImagePath(htmlMatch[1], slug);

  return null;
}

export function normalizeBodyImages(body: string, slug: string): string {
  return body
    .replace(/(!\[[^\]]*\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (_match, before, src, after) => {
      return `${before}${normalizeImagePath(src, slug)}${after}`;
    })
    .replace(/(<img[^>]+src=["'])([^"']+)(["'])/g, (_match, before, src, after) => {
      return `${before}${normalizeImagePath(src, slug)}${after}`;
    });
}