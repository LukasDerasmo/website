/** True when public/resume.pdf existed at build time (set in vite.config.ts). */
declare const __HAS_RESUME__: boolean

/** The posts in src/posts/, made by posts-plugin.ts. */
declare module 'virtual:posts' {
  const posts: unknown[]
  export default posts
}
