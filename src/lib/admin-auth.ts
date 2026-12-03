import { readSecret } from './env';

/**
 * Admin endpoints are protected by a bearer token. If the secret is missing,
 * the endpoint is closed (fail closed) rather than open.
 */
export function isAdminRequest(request: Request): boolean {
  const key = readSecret('NEWSLETTER_ADMIN_KEY');
  if (!key) return false;

  const authorization = request.headers.get('Authorization');
  if (authorization === `Bearer ${key}`) return true;

  return request.headers.get('x-admin-key') === key;
}