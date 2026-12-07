/** Posts from src/posts/*.md, built by the "posts" plugin in vite.config.ts. Newest first; drafts only in dev. */
declare module 'virtual:posts' {
  export interface Post {
    slug: string
    title: string
    /** YYYY-MM-DD */
    date: string
    summary: string
    tags: string[]
    draft: boolean
    /** Path to a PDF in public/, such as /writing/solv-report.pdf. */
    pdf?: string
    /** The post body, already turned from Markdown into HTML. */
    html: string
  }
  export const posts: Post[]
}
