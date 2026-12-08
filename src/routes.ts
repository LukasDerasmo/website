import { posts, type Post } from 'virtual:posts'
import { profile } from './data'
import { cardById, cards } from './library'

export const SITE = `https://${profile.domain}`

/** What a URL shows: the shelf, one section, one post, or nothing. */
export type Route = { kind: 'home' } | { kind: 'card'; id: string } | { kind: 'post'; slug: string } | { kind: 'missing' }

export const postBySlug = new Map(posts.map((p) => [p.slug, p]))

/** Old section links that now live inside another card. */
/** Old section addresses and where that content lives now. The build writes a redirect page at each one. */
export const movedTo: Record<string, string> = { projects: 'research', investigations: 'research', tracker: 'intelligence', 'adversary-tracker': 'intelligence' }

/** "/research/" to a route. Trailing slash optional, so "/research" works too. */
export function parsePath(pathname: string): Route {
  const parts = decodeURIComponent(pathname).split('/').filter(Boolean)
  if (parts.length === 0) return { kind: 'home' }
  const id = movedTo[parts[0]] ?? parts[0]
  if (parts.length === 1 && cardById.has(id)) return { kind: 'card', id }
  if (parts.length === 2 && parts[0] === 'writing' && postBySlug.has(parts[1])) return { kind: 'post', slug: parts[1] }
  return { kind: 'missing' }
}

export function pathOf(route: Route): string {
  switch (route.kind) {
    case 'home':
      return '/'
    case 'card':
      return `/${route.id}/`
    case 'post':
      return `/writing/${route.slug}/`
    case 'missing':
      return '/404.html'
  }
}

/** Every page the build writes to disk. */
export function allRoutes(): Route[] {
  return [
    { kind: 'home' },
    ...cards.map((c) => ({ kind: 'card' as const, id: c.id })),
    ...posts.map((p) => ({ kind: 'post' as const, slug: p.slug })),
  ]
}

const descriptions: Record<string, string> = {
  research:
    'Investigations and research by Lukas Derasmo: a Solv Protocol exploit post-mortem, Beijing’s pressure on Hong Kong and Taiwan, and credit card fraud detection.',
  intelligence:
    'Adversary Tracker drafts a Lazarus Group intelligence report every two weeks. It found 89% of a month’s real stories; Gemini with Google Search found 15%.',
  writing: 'Posts and reports by Lukas Derasmo.',
  upcoming: 'Lined up next: Intelligence Launch Intern at CrowdStrike for Summer 2027, the ROCCA Lab at Vanderbilt, and Pi Alpha Epsilon.',
  organizations: 'Lukas Derasmo’s roles at the Vanderbilt National Defense Society and Vanderbilt Blockchain, plus memberships.',
  education: 'National Security at Vanderbilt, with minors in Data Science and Economics. Class of 2029.',
  toolkit: 'Threat intelligence, investigation tools, data analysis, research and writing.',
  contact: 'Email Lukas Derasmo or connect on LinkedIn.',
}

export interface Meta {
  title: string
  description: string
  /** Absolute canonical URL; none for the 404 page. */
  url?: string
  type: 'website' | 'article'
  post?: Post
}

export function metaFor(route: Route): Meta {
  const home = `${profile.name}`
  switch (route.kind) {
    case 'home':
      return {
        title: home,
        description: `${profile.name}. National Security at Vanderbilt. Incoming Intelligence Launch Intern at CrowdStrike. ${profile.summary}`,
        url: `${SITE}/`,
        type: 'website',
      }
    case 'card': {
      const card = cardById.get(route.id)!
      const name = card.section?.subtitle ? `${card.label}: ${card.section.subtitle}` : card.label
      return { title: `${name} | ${home}`, description: descriptions[route.id], url: `${SITE}/${route.id}/`, type: 'website' }
    }
    case 'post': {
      const post = postBySlug.get(route.slug)!
      return { title: `${post.title} | ${home}`, description: post.summary, url: `${SITE}/writing/${post.slug}/`, type: 'article', post }
    }
    case 'missing':
      return { title: `Page not found | ${home}`, description: 'That page doesn’t exist.', type: 'website' }
  }
}

/** Dates for people ("Dec 6, 2026"), fixed to UTC so the server and browser agree. */
export function longDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
