import { defineMiddleware } from 'astro:middleware';
import { redirectPaths } from './config/redirects';

/**
 * Permanent redirects for renamed and retired article URLs.
 * The slug rename script must run before this ships, or the targets 404.
 */
export const onRequest = defineMiddleware((context, next) => {
  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    return next();
  }

  const { pathname, search } = context.url;
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const target = redirectPaths[normalized];

  return target ? context.redirect(`${target}${search}`, 301) : next();
});