import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';

const platform = process.env.DEPLOY_PLATFORM || 'node';
const siteUrl = process.env.PUBLIC_SITE_URL || 'https://blog.wenjiaqi.top';

export default defineConfig({
  site: siteUrl,
  output: 'server',
  env: {
    schema: {
      DATABASE_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      RESEND_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      RESEND_FROM_EMAIL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      RESEND_SEGMENT_ID: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      NEWSLETTER_ADMIN_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      NEWSLETTER_PREVIEW_EMAIL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      MCP_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      GITHUB_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      UPSTASH_REDIS_REST_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      UPSTASH_REDIS_REST_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
  },
  server: platform === 'node' ? {
    port: 4321,
    host: true
  } : undefined,
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    }
  },
  adapter: platform === 'cloudflare' ? cloudflare() : node({ mode: 'standalone' }),
  integrations: [
    react(),
  ],
  vite: {
    envPrefix: 'PUBLIC_',
    ssr: {
      noExternal: ['@fontsource/inter', '@fontsource/jetbrains-mono']
    },
    optimizeDeps: {
      exclude: ['drizzle-orm', '@neondatabase/serverless', '@modelcontextprotocol/sdk']
    }
  }
});
