/**
 * Runtime secret access that works on Cloudflare Workers and Node.
 *
 * On Workers, secrets are not copied into process.env by the Astro adapter.
 * Astro's getSecret() reads from the runtime env bindings. Locally, getSecret()
 * reads .env/.dev.vars, with process.env as a fallback for plain Node scripts.
 */

import { getSecret } from 'astro:env/server';

type SecretKey =
  | 'DATABASE_URL'
  | 'RESEND_API_KEY'
  | 'RESEND_FROM_EMAIL'
  | 'RESEND_SEGMENT_ID'
  | 'NEWSLETTER_ADMIN_KEY'
  | 'NEWSLETTER_PREVIEW_EMAIL'
  | 'MCP_API_KEY'
  | 'GITHUB_TOKEN'
  | 'UPSTASH_REDIS_REST_URL'
  | 'UPSTASH_REDIS_REST_TOKEN';

export function readSecret(key: SecretKey): string | undefined {
  try {
    const value = getSecret(key);
    if (value) return value;
  } catch {
    // Astro env bindings are unavailable in some script/test contexts.
  }

  if (typeof process !== 'undefined') {
    return process.env?.[key] || undefined;
  }

  return undefined;
}

export function getResendApiKey(): string | undefined {
  return readSecret('RESEND_API_KEY');
}

export function getResendFromEmail(): string {
  return readSecret('RESEND_FROM_EMAIL') || 'onboarding@resend.dev';
}

export function getMcpApiKey(): string | undefined {
  return readSecret('MCP_API_KEY');
}

export function isEmailConfigured(): boolean {
  return Boolean(getResendApiKey());
}