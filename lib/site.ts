// Absolute base URL for link previews, the sitemap and robots.txt.
// Set NEXT_PUBLIC_SITE_URL to your domain; on Vercel the production URL is picked up automatically.
// An empty value counts as unset, and a bare domain ("hardikbajaj.dev") gets https:// added.
const raw =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const siteUrl = (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, "");
