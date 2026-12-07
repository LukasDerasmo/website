import published from 'virtual:posts'

/** Writing: every Markdown file in src/posts/, compiled by posts-plugin.ts. Drafts are left out of a build. */
export interface Post {
  slug: string
  title: string
  /** YYYY-MM-DD */
  date: string
  summary: string
  tags: string[]
  draft: boolean
  pdf?: string
  html: string
}

/** Published posts (and drafts while running `npm run dev`), newest first. */
export const posts: Post[] = [...(published as Post[])].sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date)))

export const postBySlug = new Map(posts.map((p) => [p.slug, p]))

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** 2026-03-05 -> 5 March 2026, the date style the rest of the site uses. Plain string work, so server and browser agree. */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}
