/**
 * Old → new slug map for the 2026-12 cleanup.
 * Activate only after the database slugs are renamed; otherwise these paths
 * would redirect to routes that do not exist yet.
 */
export const articleSlugRedirects: Record<string, string> = {
  'livelylearn-discord-bot': 'livelylearn',
  'honeymoney-happiness-accounting-app': 'honeymoney',
  '-app-mcp-server': 'build-mcp-server-for-your-app',
  'playwright-': 'playwright-multi-process-login-state',
  'body-doubling-ai-': 'body-doubling-and-ai',
  'mozart-': 'mozart-algorithm',
  'agent-server-': 'agent-capability-boundary-server',
  'article-662129': 'swift-bidirectional-relationship-web-developer',
  'article-368318': 'why-n8n-has-no-websocket',
  'article-628802': 'jobbai-read-between-the-lines',
  'article-481071': 'betterdo-energy-first-productivity',
  'article-373045': 'livelylearn-discord-bot',
  'article-459043': 'honeymoney-happiness-accounting-app',
  'article-543372': 'happenly-guided-experience',
  'article-422160': 'datamate-tech-stack-and-communication',
  'article-375381': 'datamate-user-scenarios-and-development',
  'article-237484': 'jobbai-modal-communication',
  'article-217861': 'betterdo-dev-log-debugging-data-flow',
  'article-169373': 'developer-resources-recommendation',
  'article-995311': 'n8n-add-long-text-to-notion',
  'article-710497': 'n8n-job-automation-data-persistence',
  'article-456021': 'n8n-email-webhook',
  'article-469208': 'n8n-json-nested-data',
  'article-119513': 'expo-go-supabase-blobid-undefined',
  'article-151656': 'react-native-supabase-polyfills',
  'build-log-01---daily-summary-and-prompt': 'build-log-01-daily-summary-and-prompt',
  'article-528012': 'map-30-munich-rentals-in-10-minutes',
  'better-dos-dev-log-1---use-your-time-in-a-smart-way': 'betterdo-dev-log-1-use-your-time-smartly',
  'article-459012': 'run-llm-on-phone-offline-edge',
};

/**
 * Redirects that are not part of the slug rename map: the retired GSD issue
 * was replaced by the acceptance-signals article.
 */
export const legacyRedirects: Record<string, string> = {
  '/articles/gsd-customization-when-subagent-development-meets-progress-tracking':
    '/articles/ai-acceptance-internal-signals',
};

export const redirectPaths: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(articleSlugRedirects).map(([oldSlug, newSlug]) => [
      `/articles/${oldSlug}`,
      `/articles/${newSlug}`,
    ])
  ),
  ...legacyRedirects,
};