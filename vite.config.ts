/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { marked } from 'marked'

const POSTS_DIR = fileURLToPath(new URL('./src/posts/', import.meta.url))
const VIRTUAL = 'virtual:posts'

/** Reads "key: value" frontmatter between --- lines. Values may be quoted, true/false, or a [list, of, items]. */
function frontmatter(src: string): { data: Record<string, unknown>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src)
  if (!m) return { data: {}, body: src }
  const data: Record<string, unknown> = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line.trim())
    if (!kv) continue
    const unquote = (s: string) => s.trim().replace(/^(["'])(.*)\1$/, '$2')
    const raw = kv[2].trim()
    if (raw === 'true' || raw === 'false') data[kv[1]] = raw === 'true'
    else if (raw.startsWith('[') && raw.endsWith(']'))
      data[kv[1]] = raw.slice(1, -1).split(',').map(unquote).filter(Boolean)
    else data[kv[1]] = unquote(raw)
  }
  return { data, body: src.slice(m[0].length) }
}

/**
 * Turns every Markdown file in src/posts into a post, newest first, as the module "virtual:posts".
 * Drafts are left out of production builds entirely (set DRAFTS=1 to include them), so they never reach the site.
 * The dev server shows drafts, marked as drafts, so a post can be previewed before it's published.
 */
function posts(): Plugin {
  let includeDrafts = false
  return {
    name: 'posts',
    config(_, env) {
      includeDrafts = env.command === 'serve' || process.env.DRAFTS === '1'
    },
    resolveId: (id) => (id === VIRTUAL ? '\0' + VIRTUAL : null),
    load(id) {
      if (id !== '\0' + VIRTUAL) return null
      const files = existsSync(POSTS_DIR) ? readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md')) : []
      const list = files
        .map((file) => {
          this.addWatchFile(POSTS_DIR + file)
          const { data, body } = frontmatter(readFileSync(POSTS_DIR + file, 'utf8'))
          const slug = file.replace(/\.md$/, '')
          for (const key of ['title', 'date', 'summary']) {
            if (!data[key]) throw new Error(`src/posts/${file}: frontmatter is missing "${key}"`)
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date))) throw new Error(`src/posts/${file}: date must look like 2026-12-06`)
          return {
            slug,
            title: String(data.title),
            date: String(data.date),
            summary: String(data.summary),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            draft: data.draft === true,
            pdf: data.pdf ? String(data.pdf) : undefined,
            html: marked.parse(body, { async: false }),
          }
        })
        .filter((p) => includeDrafts || !p.draft)
        .sort((a, b) => b.date.localeCompare(a.date))
      return `export const posts = ${JSON.stringify(list)}`
    },
    configureServer(server) {
      // Adding, editing or deleting a post reloads the page with the new list.
      server.watcher.add(POSTS_DIR)
      const reload = (file: string) => {
        if (!file.replace(/\\/g, '/').includes('/src/posts/')) return
        const mod = server.moduleGraph.getModuleById('\0' + VIRTUAL)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('change', reload)
      server.watcher.on('unlink', reload)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), posts()],
})
