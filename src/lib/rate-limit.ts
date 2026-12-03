import { Redis } from '@upstash/redis/cloudflare';
import { readSecret } from './env';

let redis: Redis | null = null;

function getRedis(): Redis | null {
  const url = readSecret('UPSTASH_REDIS_REST_URL');
  const token = readSecret('UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return null;
  if (!redis) redis = new Redis({ url, token });
  return redis;
}

/**
 * Fixed-window rate limit. Returns true when the request is allowed.
 * If Redis is not configured, requests are allowed (local development).
 */
export async function allowRequest(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const client = getRedis();
  if (!client) return true;

  try {
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, windowSeconds);
    }
    return count <= limit;
  } catch (error) {
    console.error('Rate limit check failed:', error);
    return true;
  }
}

export function requestIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}