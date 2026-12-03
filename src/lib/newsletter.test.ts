import { describe, expect, it } from 'vitest';
import { buildIssueContent, createToken, hashToken } from './newsletter';
import type { Article } from './articles';

const article = {
  id: 1,
  title: '测试文章',
  slug: 'test-article',
  date: new Date('2026-12-09'),
  tags: ['AI'],
  excerpt: '一段摘要',
  body: '# 测试文章\n\n正文内容',
  image: null,
  status: 'published',
  deleted_at: null,
  created_at: new Date(),
  updated_at: new Date(),
} as Article;

describe('newsletter tokens', () => {
  it('creates unique URL-safe tokens', () => {
    const a = createToken();
    const b = createToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('hashes tokens deterministically', async () => {
    const token = createToken();
    const first = await hashToken(token);
    const second = await hashToken(token);
    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe('buildIssueContent', () => {
  it('builds a subject and html with the article and unsubscribe link', () => {
    const issue = buildIssueContent([article], 'https://blog.wenjiaqi.top', 'https://blog.wenjiaqi.top/unsub');
    expect(issue.subject).toBe('测试文章');
    expect(issue.html).toContain('测试文章');
    expect(issue.html).toContain('https://blog.wenjiaqi.top/articles/test-article');
    expect(issue.html).toContain('https://blog.wenjiaqi.top/unsub');
  });

  it('uses a multi-article subject', () => {
    const issue = buildIssueContent(
      [article, { ...article, id: 2, title: '第二篇', slug: 'second' }],
      'https://blog.wenjiaqi.top',
      'https://blog.wenjiaqi.top/unsub'
    );
    expect(issue.subject).toContain('最近更新');
    expect(issue.subject).toContain('2 篇');
  });

  it('prints the article title once and drops the duplicate body heading', () => {
    const issue = buildIssueContent([article], 'https://blog.wenjiaqi.top', 'https://blog.wenjiaqi.top/unsub');
    expect(issue.html.match(/测试文章/g)).toHaveLength(1);
    expect(issue.html).not.toContain('一段摘要');
  });

  it('keeps bare markdown filenames as text instead of linkifying them', () => {
    const issue = buildIssueContent(
      [{ ...article, body: '# 测试文章\n\n先改 SUMMARY.md，再改 PLAN.md。' }],
      'https://blog.wenjiaqi.top',
      'https://blog.wenjiaqi.top/unsub'
    );
    expect(issue.html).toContain('SUMMARY.md');
    expect(issue.html).not.toContain('http://SUMMARY.md');
    expect(issue.html).not.toContain('http://PLAN.md');
  });
});