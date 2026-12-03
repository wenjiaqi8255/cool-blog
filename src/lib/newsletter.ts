import MarkdownIt from 'markdown-it';
import markdownItHighlightjs from 'markdown-it-highlightjs';
import hljs from 'highlight.js';
import type { Article } from './articles';

export class NewsletterNotConfiguredError extends Error {
  constructor() {
    super('Newsletter is not configured');
    this.name = 'NewsletterNotConfiguredError';
  }
}

export function createToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const md = new MarkdownIt({ html: false, linkify: true, typographer: true });
// Bare filenames like SUMMARY.md look like domains to linkify; keep them as text.
md.linkify.set({ fuzzyLink: false });
md.use(markdownItHighlightjs, { hljs, auto: false });

export interface IssueContent {
  subject: string;
  html: string;
}

/**
 * Remove the article's own leading H1 when it repeats the title already
 * printed by the newsletter layout.
 */
function stripLeadingTitle(body: string, title: string): string {
  const normalizedTitle = title.replace(/\s+/g, ' ').trim();
  const lines = body.replace(/\r\n/g, '\n').split('\n');

  let index = 0;
  while (index < lines.length && lines[index].trim() === '') index++;

  const heading = (lines[index]?.trim() ?? '').match(/^#\s+(.+?)\s*#*$/);
  if (heading && heading[1].replace(/\s+/g, ' ').trim() === normalizedTitle) {
    lines.splice(index, 1);
    return lines.join('\n').replace(/^\n+/, '');
  }

  return body;
}

/**
 * Build a newsletter issue from one or more articles.
 * `unsubscribeUrl` is the explicit link for previews; broadcasts use the
 * Resend placeholder instead.
 */
export function buildIssueContent(
  articles: Article[],
  siteOrigin: string,
  unsubscribeUrl: string
): IssueContent {
  const first = articles[0];
  const subject =
    articles.length === 1
      ? first.title
      : `最近更新：${first.title} 等 ${articles.length} 篇`;

  const showArticleTitles = articles.length > 1;

  const articleBlocks = articles
    .map((article) => {
      const url = `${siteOrigin}/articles/${article.slug}`;
      const body = md.render(stripLeadingTitle(article.body, article.title));
      return `
        <section style="margin: 0 0 40px 0;">
          ${
            showArticleTitles
              ? `<h2 style="margin: 0 0 12px 0; font-size: 22px; line-height: 1.3; color: #111111;">
            <a href="${url}" style="color: #111111; text-decoration: none;">${escapeHtml(article.title)}</a>
          </h2>`
              : ''
          }
          <div style="font-size: 15px; line-height: 1.7; color: #333333;">${body}</div>
          <p style="margin: 16px 0 0 0;">
            <a href="${url}" style="color: #111111; font-size: 14px;">阅读全文 →</a>
          </p>
        </section>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f5f5f5;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 640px; background-color: #ffffff; border-radius: 8px;">
          <tr>
            <td style="padding: 40px 32px;">
              <p style="margin: 0 0 8px 0; color: #999999; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase;">温嘉琪的博客</p>
              <h1 style="margin: 0 0 32px 0; font-size: 28px; line-height: 1.3; color: #111111;">${escapeHtml(subject)}</h1>
              ${articleBlocks}
              <hr style="border: none; border-top: 1px solid #eeeeee; margin: 32px 0 24px 0;">
              <p style="margin: 0; color: #999999; font-size: 12px; line-height: 1.6;">
                你收到这封邮件，是因为你订阅了温嘉琪的博客。<br>
                <a href="${unsubscribeUrl}" style="color: #999999;">退订</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html };
}