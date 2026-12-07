import { profile } from './data'
import { cardById, cards } from './library'
import { postBySlug, posts, type Post } from './posts'

export const SITE = 'https://lukasderasmo.com'

export type View =
  | { kind: 'home' }
  | { kind: 'card'; id: string }
  | { kind: 'post'; post: Post }
  | { kind: 'notfound' }

/** Section and post addresses always end in a slash, matching the folders GitHub Pages serves. */
export const cardPath = (id: string) => `/${id}/`
export const postPath = (slug: string) => `/writing/${slug}/`

export function viewFromPath(pathname: string): View {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  // GitHub Pages also answers /projects/index.html with the Projects page.
  if (parts.at(-1) === 'index.html') parts.pop()
  if (parts.length === 0) return { kind: 'home' }
  if (parts.length === 1 && cardById.has(parts[0])) return { kind: 'card', id: parts[0] }
  if (parts.length === 2 && parts[0] === 'writing') {
    const post = postBySlug.get(parts[1])
    if (post) return { kind: 'post', post }
  }
  return { kind: 'notfound' }
}

export function pathOf(view: View): string {
  if (view.kind === 'card') return cardPath(view.id)
  if (view.kind === 'post') return postPath(view.post.slug)
  return '/'
}

export interface Meta {
  title: string
  description: string
  /** Absolute canonical URL. */
  url: string
  type: 'website' | 'article'
  published?: string
}

const descriptions: Record<string, string> = {
  projects: 'Investigations and research by Lukas Derasmo: a Solv Protocol exploit post-mortem, democratic resilience in Taiwan and Hong Kong, and fraud detection.',
  writing: 'Threat intelligence and research writing by Lukas Derasmo.',
  upcoming: 'What Lukas Derasmo has lined up: Intelligence Launch Intern at CrowdStrike, the ROCCA Lab, and Pi Alpha Epsilon.',
  organizations: 'Lukas Derasmo’s roles in the Vanderbilt National Defense Society and Vanderbilt Blockchain, plus memberships.',
  education: 'Lukas Derasmo studies National Security at Vanderbilt, with minors in Data Science and Economics. Coursework and honors.',
  toolkit: 'Tools and methods Lukas Derasmo uses: OSINT, MITRE ATT&CK, blockchain forensics, Python, SQL and more.',
  contact: 'Contact Lukas Derasmo by email or LinkedIn.',
}

const HOME_DESCRIPTION =
  'Lukas Derasmo studies National Security at Vanderbilt and is an incoming Intelligence Launch Intern at CrowdStrike. Threat research, geopolitics, cyber and financial crime.'

export function metaFor(view: View): Meta {
  switch (view.kind) {
    case 'home':
      return { title: profile.name, description: HOME_DESCRIPTION, url: `${SITE}/`, type: 'website' }
    case 'card': {
      const card = cardById.get(view.id)!
      return { title: `${card.label} · ${profile.name}`, description: descriptions[view.id], url: SITE + cardPath(view.id), type: 'website' }
    }
    case 'post':
      return {
        title: `${view.post.title} · ${profile.name}`,
        description: view.post.summary,
        url: SITE + postPath(view.post.slug),
        type: 'article',
        published: view.post.date,
      }
    case 'notfound':
      return { title: `Page not found · ${profile.name}`, description: 'This page does not exist.', url: '', type: 'website' }
  }
}

/** Every page the build writes out, in sitemap order. */
export const allPaths = ['/', ...cards.map((c) => cardPath(c.id)), ...posts.map((p) => postPath(p.slug))]

/** Keeps the tab title and share tags in step after an in-page navigation. */
export function applyMeta(meta: Meta) {
  document.title = meta.title
  const set = (selector: string, attr: string, value: string) => document.head.querySelector(selector)?.setAttribute(attr, value)
  set('meta[name="description"]', 'content', meta.description)
  set('link[rel="canonical"]', 'href', meta.url)
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[property="og:url"]', 'content', meta.url)
  set('meta[property="og:type"]', 'content', meta.type)
  set('meta[name="twitter:title"]', 'content', meta.title)
  set('meta[name="twitter:description"]', 'content', meta.description)
}
