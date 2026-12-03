import { readSecret } from './env';

export interface RecentGithubActivity {
  repo: string;
  type: string;
  createdAt: string;
}

const CACHE_TTL = 60 * 60 * 1000;
let cached: { value: RecentGithubActivity | null; at: number } | null = null;

/**
 * Latest public push event for the site owner. Returns null on any failure so
 * the homepage can fall back to articles only.
 */
export async function getRecentGithubActivity(
  username = 'wenjiaqi8255'
): Promise<RecentGithubActivity | null> {
  if (cached && Date.now() - cached.at < CACHE_TTL) {
    return cached.value;
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Cool-Blog',
  };
  const token = readSecret('GITHUB_TOKEN');
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(
      `https://api.github.com/users/${username}/events/public?per_page=10`,
      { headers }
    );
    if (!response.ok) throw new Error(`GitHub ${response.status}`);

    const events = (await response.json()) as Array<{
      type?: string;
      created_at?: string;
      repo?: { name?: string };
    }>;

    const push = events.find((event) => event.type === 'PushEvent' && event.repo?.name);
    const value = push
      ? {
          repo: push.repo!.name!,
          type: push.type!,
          createdAt: push.created_at!,
        }
      : null;

    cached = { value, at: Date.now() };
    return value;
  } catch (error) {
    console.error('Failed to fetch GitHub activity:', error);
    cached = { value: null, at: Date.now() };
    return null;
  }
}

export function clearGithubCache(): void {
  cached = null;
}