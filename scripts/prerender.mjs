// Writes every page of the site as its own static HTML file, after `vite build` has made the browser bundle.
// Each page gets its content already in the HTML (readable with JavaScript off) and its own title, description and share tags.
// Also writes 404.html, sitemap.xml, rss.xml and robots.txt. Run by `npm run build`.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// React's server renderer picks its fast production build from this, so set it before React loads.
process.env.NODE_ENV ??= 'production'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')
const { render, allRoutes, metaFor, movedTo, pathOf, posts, profile, SITE } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

const template = readFileSync(join(dist, 'index.html'), 'utf8')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function headFor(route) {
  const m = metaFor(route)
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    m.url ? `<link rel="canonical" href="${m.url}" />` : `<meta name="robots" content="noindex" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    m.url && `<meta property="og:url" content="${m.url}" />`,
    `<meta property="og:type" content="${m.type}" />`,
    m.post && `<meta property="article:published_time" content="${m.post.date}" />`,
    ...(m.post?.tags ?? []).map((t) => `<meta property="article:tag" content="${esc(t)}" />`),
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
  ]
  return tags.filter(Boolean).join('\n    ')
}

const headBlock = /<!-- page-meta[\s\S]*?<!-- \/page-meta -->/
if (!headBlock.test(template) || !template.includes('<div id="root"><!--app-->')) throw new Error('dist/index.html is missing the page-meta or app markers')

function page(route) {
  // data-page tells the browser which page this HTML was built as, so it only takes over a matching page.
  return template
    .replace(headBlock, headFor(route))
    .replace('<div id="root"><!--app-->', `<div id="root" data-page="${pathOf(route)}">${render(route)}`)
}

function write(file, contents) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, contents)
}

const routes = allRoutes()
for (const route of routes) {
  const path = pathOf(route)
  write(join(dist, path, 'index.html'), page(route))
}
write(join(dist, '404.html'), page({ kind: 'missing' }))

// Old section addresses: a small page that sends visitors (and search engines) to the new one, so old links never hit a 404.
for (const [from, to] of Object.entries(movedTo)) {
  const url = `${SITE}/${to}/`
  write(
    join(dist, from, 'index.html'),
    `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n<title>Moved</title>\n<link rel="canonical" href="${url}" />\n<meta name="robots" content="noindex" />\n<meta http-equiv="refresh" content="0; url=/${to}/" />\n<script>location.replace('/${to}/' + location.hash)</script>\n</head>\n<body><p>This page moved to <a href="/${to}/">${url}</a>.</p></body>\n</html>\n`,
  )
}

// Sitemap: every page, with post dates as last-modified.
const urls = routes.map((r) => {
  const m = metaFor(r)
  return `  <url><loc>${m.url}</loc>${m.post ? `<lastmod>${m.post.date}</lastmod>` : ''}</url>`
})
write(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)

// RSS feed of published posts, newest first.
const items = posts.map((p) => {
  const url = `${SITE}/writing/${p.slug}/`
  return [
    '    <item>',
    `      <title>${esc(p.title)}</title>`,
    `      <link>${url}</link>`,
    `      <guid isPermaLink="true">${url}</guid>`,
    `      <pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate>`,
    `      <description>${esc(p.summary)}</description>`,
    ...p.tags.map((t) => `      <category>${esc(t)}</category>`),
    '    </item>',
  ].join('\n')
})
write(
  join(dist, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(profile.name)}: Writing</title>
    <link>${SITE}/writing/</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Posts and reports by ${esc(profile.name)}.</description>
    <language>en-us</language>
${items.join('\n')}
  </channel>
</rss>
`,
)

write(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

rmSync(ssrDir, { recursive: true, force: true })
console.log(`prerendered ${routes.length} pages + 404.html, ${Object.keys(movedTo).length} redirects, sitemap.xml (${routes.length} urls), rss.xml (${posts.length} posts)`)
