import { describe, it, expect } from 'vitest';
import { articleSlugRedirects, legacyRedirects, redirectPaths } from './redirects';

describe('article redirects', () => {
  it('maps every renamed slug to a different /articles/ path', () => {
    const entries = Object.entries(articleSlugRedirects);
    expect(entries.length).toBeGreaterThan(0);

    for (const [oldSlug, newSlug] of entries) {
      expect(oldSlug).not.toBe(newSlug);
      expect(redirectPaths[`/articles/${oldSlug}`]).toBe(`/articles/${newSlug}`);
    }
  });

  it('does not point two old URLs at different results for the same key', () => {
    const keys = Object.keys(redirectPaths);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('redirects the retired GSD URL to the replacement article', () => {
    expect(
      legacyRedirects['/articles/gsd-customization-when-subagent-development-meets-progress-tracking']
    ).toBe('/articles/ai-acceptance-internal-signals');
  });
});