// Runs after `vite build`: writes every page as real HTML, so each address works on its own
// (and reads fine with JavaScript off), plus 404.html, sitemap.xml and rss.xml.
// GitHub Pages serves /projects/ from dist/projects/index.html.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = 'dist'
const SSR = '.ssr'

const { render, metaForPath, allPaths, posts, profile, SITE } = await import(pathToFileURL(join(SSR, 'entry-server.js')).href)
const template = readFileSync(join(DIST, 'index.html'), 'utf8')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function head(meta, { notFound = false } = {}) {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    notFound ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(meta.url)}" />`,
    `<meta property="og:site_name" content="${esc(profile.name)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    ...(notFound ? [] : [`<meta property="og:url" content="${esc(meta.url)}" />`]),
    `<meta property="og:image" content="${SITE}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(profile.name)}: ${esc(profile.summary)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:locale" content="en_US" />`,
    ...(meta.published ? [`<meta property="article:published_time" content="${meta.published}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${SITE}/og.png" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
  ]
  return tags.join('\n    ')
}

function page(path, out, opts) {
  const html = template.replace('<!--page-meta-->', head(metaForPath(path), opts)).replace('<!--page-html-->', render(path))
  if (html.includes('<!--page-')) throw new Error(`placeholder left in ${out}`)
  const file = join(DIST, out)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

for (const path of allPaths) page(path, path === '/' ? 'index.html' : join(path, 'index.html'))
page('/404.html', '404.html', { notFound: true })

// Sitemap: every page, with the post date as its last change.
const lastmod = new Map(posts.map((p) => [`/writing/${p.slug}/`, p.date]))
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPaths.map((p) => `  <url><loc>${SITE}${p}</loc>${lastmod.has(p) ? `<lastmod>${lastmod.get(p)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`,
)

// RSS feed of published posts, newest first.
const rfc822 = (d) => new Date(`${d}T12:00:00Z`).toUTCString()
writeFileSync(
  join(DIST, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(profile.name)}: Writing</title>
    <link>${SITE}/writing/</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Threat intelligence and research writing by ${esc(profile.name)}.</description>
    <language>en-us</language>
${posts
  .map(
    (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/writing/${p.slug}/</link>
      <guid isPermaLink="true">${SITE}/writing/${p.slug}/</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${esc(p.summary)}</description>
    </item>`,
  )
  .join('\n')}
  </channel>
</rss>
`,
)

rmSync(SSR, { recursive: true, force: true })
console.log(`prerendered ${allPaths.length} pages + 404.html, sitemap.xml (${allPaths.length} URLs), rss.xml (${posts.length} posts)`)
