import type { MetadataRoute } from 'next'

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://luminatau1.vercel.app')
).replace(/\/$/, '')

const LAST_MODIFIED = new Date('2026-12-27')
const ROUTES: { path: string; priority: number }[] = [
  { path: '/', priority: 1.0 },
  { path: '/studio', priority: 0.9 },
  { path: '/weather', priority: 0.85 },
  { path: '/diagnostics', priority: 0.85 },
  { path: '/hardware', priority: 0.85 },
  { path: '/team', priority: 0.7 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'weekly',
    priority: route.priority,
  }))
}
