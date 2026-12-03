// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import StatsCard from '../../../components/cards/StatsCard.astro';

describe('StatsCard', () => {
  it('renders label, title, and value', async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(StatsCard, {
      props: { label: 'Blog Traffic', title: 'Visitor Count', value: '1,234' },
    });

    expect(result).toContain('Blog Traffic');
    expect(result).toContain('Visitor Count');
    expect(result).toContain('1,234');
  });
});