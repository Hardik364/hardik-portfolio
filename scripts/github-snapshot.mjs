// Refreshes lib/github-snapshot.json: the saved copy of your public GitHub data that the
// "Live from GitHub" panel falls back to when the API can't be reached while building.
//
//   npm run snapshot
//
// Your handle is read from lib/data.ts (profile.githubHandle). GitHub allows 60 anonymous
// requests an hour; set GITHUB_TOKEN (a token with no scopes) to lift that to 5,000.
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const login = readFileSync(new URL("lib/data.ts", root), "utf8").match(/githubHandle:\s*"([^"]+)"/)?.[1];
if (!login) throw new Error("Couldn't find profile.githubHandle in lib/data.ts");

const headers = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "portfolio-site",
};
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const limited = (res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0";
    const hint =
      limited && reset
        ? ` — rate limit reached, try again after ${new Date(reset * 1000).toLocaleTimeString()}`
        : res.status === 401
          ? " — GITHUB_TOKEN was rejected; renew it or unset it"
          : "";
    throw new Error(`GitHub ${path} answered ${res.status}${hint}`);
  }
  return { data: await res.json(), date: res.headers.get("date") };
}

// The same two requests the site makes in lib/github.ts.
const [user, repos] = await Promise.all([
  gh(`/users/${login}`),
  gh(`/users/${login}/repos?per_page=100&type=owner&sort=pushed`),
]);

const snapshot = {
  fetchedAt: new Date(repos.date ?? Date.now()).toISOString(),
  user: { login: user.data.login, public_repos: user.data.public_repos, created_at: user.data.created_at },
  repos: repos.data.map((r) => ({
    name: r.name,
    html_url: r.html_url,
    language: r.language,
    pushed_at: r.pushed_at,
    fork: r.fork,
    archived: r.archived,
  })),
};

writeFileSync(new URL("lib/github-snapshot.json", root), JSON.stringify(snapshot, null, 2) + "\n");
console.log(`lib/github-snapshot.json: ${snapshot.repos.length} repositories for ${snapshot.user.login}`);
