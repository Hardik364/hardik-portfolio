import "server-only";
import { githubActivity, profile } from "./data";
import snapshot from "./github-snapshot.json";

/** What the "Live from GitHub" panel shows. Built on the server, so it is plain serialisable data. */
export type GitHubPulse = {
  login: string;
  url: string;
  publicRepos: number;
  /** When the account was created (ISO). */
  joined: string;
  /** The most recently pushed repositories, newest first. */
  latest: { name: string; url: string; language: string | null; pushedAt: string }[];
  /** Primary language of each shown repository, most common first. */
  languages: { name: string; count: number }[];
  /** When GitHub produced this data (ISO). */
  fetchedAt: string;
};

type RawUser = { login: string; public_repos: number; created_at: string };
type RawRepo = {
  name: string;
  html_url: string;
  language: string | null;
  pushed_at: string | null;
  fork: boolean;
  archived: boolean;
};

const REVALIDATE = 3600;

async function gh<T>(path: string, useToken = true): Promise<{ data: T; date: string | null }> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-site",
  };
  // Optional: a token with no scopes lifts the limit from 60 to 5,000 requests an hour.
  const token = useToken ? process.env.GITHUB_TOKEN : undefined;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com${path}`, {
    headers,
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(8000),
  });
  // An expired or revoked token must not freeze the panel: carry on without it.
  if (res.status === 401 && token) {
    console.warn("[github] GITHUB_TOKEN was rejected (expired or revoked?) — continuing without it");
    return gh<T>(path, false);
  }
  if (!res.ok) throw new Error(`GitHub ${path} answered ${res.status}`);
  return { data: (await res.json()) as T, date: res.headers.get("date") };
}

function summarise(user: RawUser, repos: RawRepo[], fetchedAt: string): GitHubPulse {
  const hidden = new Set([...githubActivity.hidden, user.login].map((n) => n.toLowerCase()));
  const shown = repos.filter((r) => !r.fork && !r.archived && !hidden.has(r.name.toLowerCase()));

  const latest = shown
    .filter((r) => r.pushed_at)
    .sort((a, b) => Date.parse(b.pushed_at!) - Date.parse(a.pushed_at!))
    .slice(0, 4)
    .map((r) => ({ name: r.name, url: r.html_url, language: r.language, pushedAt: r.pushed_at! }));

  const counts = new Map<string, number>();
  for (const r of shown) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const languages = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    login: user.login,
    url: `https://github.com/${user.login}`,
    publicRepos: user.public_repos,
    joined: user.created_at,
    latest,
    languages,
    fetchedAt,
  };
}

function fromSnapshot() {
  return summarise(snapshot.user, snapshot.repos, snapshot.fetchedAt);
}

/**
 * Public profile and repositories, refreshed at most once an hour.
 *
 * While building (and in development) a failed request falls back to the snapshot in
 * lib/github-snapshot.json, so the panel always renders. On a live site a failed hourly refresh
 * throws instead: Next.js then keeps serving the last page that rendered successfully.
 */
export async function getGitHubPulse(): Promise<GitHubPulse | null> {
  if (!githubActivity.show) return null;
  const login = profile.githubHandle;
  try {
    const [user, repos] = await Promise.all([
      gh<RawUser>(`/users/${login}`),
      gh<RawRepo[]>(`/users/${login}/repos?per_page=100&type=owner&sort=pushed`),
    ]);
    const date = repos.date ? new Date(repos.date) : new Date();
    return summarise(user.data, repos.data, (isNaN(+date) ? new Date() : date).toISOString());
  } catch (err) {
    const building = process.env.NEXT_PHASE === "phase-production-build";
    if (building || process.env.NODE_ENV !== "production") {
      console.warn(`[github] ${(err as Error).message} — using lib/github-snapshot.json`);
      return fromSnapshot();
    }
    throw err;
  }
}
