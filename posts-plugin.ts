import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { marked } from 'marked'
import type { Plugin } from 'vite'

/**
 * Reads every Markdown file in src/posts/ at build time and hands the site one module, `virtual:posts`,
 * holding ready-made HTML for each post. Drafts are left out before anything is bundled, so not even
 * their file names reach the built site, and the site ships no Markdown parser.
 *
 * Front matter (between --- lines at the top of the file):
 *   title:   required
 *   date:    required, YYYY-MM-DD
 *   summary: required, one line
 *   tags:    optional, [a, b, c]
 *   draft:   optional, true or false (default false)
 *   pdf:     optional, a path under public/, e.g. /pdfs/my-report.pdf
 *
 * Drafts are left out of the built site. They show in `npm run dev`, and in a build when INCLUDE_DRAFTS=1.
 */

export interface PostMeta {
  slug: string
  title: string
  date: string
  summary: string
  tags: string[]
  draft: boolean
  pdf?: string
}

function parseValue(raw: string): string | boolean | string[] {
  const v = raw.trim()
  if (v === 'true') return true
  if (v === 'false') return false
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean)
  }
  return v.replace(/^["'](.*)["']$/, '$1')
}

export function parsePost(source: string, file: string) {
  const text = source.replace(/^﻿/, '').replace(/\r\n/g, '\n')
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text)
  const where = `src/posts/${basename(file)}`
  if (!m) throw new Error(`${where}: missing front matter. Start the file with a --- block (see README).`)
  const fm: Record<string, string | boolean | string[]> = {}
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const i = line.indexOf(':')
    if (i < 0) throw new Error(`${where}: front matter line "${line}" needs a "key: value" shape.`)
    fm[line.slice(0, i).trim()] = parseValue(line.slice(i + 1))
  }
  for (const key of ['title', 'date', 'summary']) {
    if (typeof fm[key] !== 'string' || !fm[key]) throw new Error(`${where}: front matter needs a "${key}".`)
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date as string)) throw new Error(`${where}: date must look like 2026-12-31.`)
  if (fm.draft !== undefined && typeof fm.draft !== 'boolean') throw new Error(`${where}: draft must be true or false.`)
  const tags = fm.tags === undefined ? [] : Array.isArray(fm.tags) ? fm.tags : [String(fm.tags)]
  const slug = basename(file, '.md')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
  const meta: PostMeta = {
    slug,
    title: fm.title as string,
    date: fm.date as string,
    summary: fm.summary as string,
    tags,
    draft: fm.draft === true,
    ...(typeof fm.pdf === 'string' && fm.pdf ? { pdf: fm.pdf } : {}),
  }
  const html = marked.parse(text.slice(m[0].length), { async: false, gfm: true }) as string
  return { meta, html }
}

const ID = 'virtual:posts'
const RESOLVED = '\0virtual:posts'

export function postsPlugin(): Plugin {
  let includeDrafts = false
  let publicDir = 'public'
  let postsDir = 'src/posts'
  return {
    name: 'site-posts',
    enforce: 'pre',
    configResolved(config) {
      includeDrafts = config.command === 'serve' || process.env.INCLUDE_DRAFTS === '1'
      publicDir = config.publicDir
      postsDir = resolve(config.root, 'src/posts')
    },
    resolveId(id) {
      if (id === ID) return RESOLVED
    },
    load(id) {
      if (id !== RESOLVED) return
      this.addWatchFile(postsDir)
      const files = existsSync(postsDir) ? readdirSync(postsDir).filter((f) => f.endsWith('.md')) : []
      const posts = []
      for (const f of files) {
        const file = join(postsDir, f)
        this.addWatchFile(file)
        const { meta, html } = parsePost(readFileSync(file, 'utf8'), file)
        if (meta.pdf && !/^https?:\/\//.test(meta.pdf) && !existsSync(join(publicDir, meta.pdf))) {
          throw new Error(`src/posts/${f}: pdf "${meta.pdf}" is not in public/. Put the file at public${meta.pdf}.`)
        }
        if (meta.draft && !includeDrafts) continue
        posts.push({ ...meta, html })
      }
      return `export default ${JSON.stringify(posts)}`
    },
    // While `npm run dev` runs, adding, editing or removing a post reloads the page.
    configureServer(server) {
      server.watcher.add(postsDir)
      const reload = (file: string) => {
        if (!file.endsWith('.md') || !resolve(file).startsWith(postsDir)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('change', reload)
      server.watcher.on('unlink', reload)
    },
  }
}
