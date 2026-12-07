// End-to-end QA for the built site. Run with: npm run build && npm run qa
// Serves dist/ the way GitHub Pages does and drives it in a real (headless) browser at several screen sizes.
// Checks every page's address, deep links, back/forward, the drawings (play once, then stop; still with reduced motion),
// keyboard use, tap sizes, sideways overflow, console errors, the HTML without JavaScript, and every link.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import { serve } from './serve.mjs'

const PORT = Number(process.env.QA_PORT ?? 47319)
/** Folder to test; QA_DIST lets you check another build, e.g. one made with npm run build:drafts. */
const DIST = process.env.QA_DIST ?? 'dist'
const BASE = `http://127.0.0.1:${PORT}`
const OUT = process.env.QA_OUT ?? 'qa-output'
const SHOTS = process.env.QA_SHOTS !== '0'
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean)

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 720 },
  { name: 'tablet-768', width: 768, height: 1024, isMobile: true, hasTouch: true },
  { name: 'phone-390', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'phone-360', width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'phone-320', width: 320, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
]

const CARDS = ['projects', 'writing', 'upcoming', 'organizations', 'education', 'toolkit', 'contact']
const title = (id) => id[0].toUpperCase() + id.slice(1)

/** Text that must be in each page's HTML before any script runs. */
const MUST_HAVE = {
  '/': ['Lukas Derasmo', 'Studying how bad actors exploit', 'Based in Nashville, TN.'],
  '/projects/': ['Solv Protocol Exploit Post-Mortem', 'double-mint bug', 'Tornado Cash', 'Credit Card Fraud Detection'],
  '/writing/': ['Writing'],
  '/upcoming/': ['CrowdStrike', 'Intelligence Launch Intern', 'ROCCA'],
  '/organizations/': ['Vanderbilt National Defense Society', 'Memberships'],
  '/education/': ['Vanderbilt University', 'Coursework', 'Honors'],
  '/toolkit/': ['Threat intelligence', 'MetaSleuth'],
  '/contact/': ['lukas.derasmo@vanderbilt.edu', 'linkedin.com/in/lukas-derasmo', 'github.com/LukasDerasmo'],
}

const failures = []
const warnings = []
const notes = []
const fail = (where, msg) => failures.push(`[${where}] ${msg}`)
const warn = (where, msg) => warnings.push(`[${where}] ${msg}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Every page in dist/, as the address it is served at. */
function builtPages() {
  const out = []
  const walk = (dir, rel) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p, `${rel}${f}/`)
      else if (f === 'index.html') out.push(rel)
    }
  }
  walk(DIST, '/')
  return out.sort()
}

async function horizontalOverflow(page) {
  return page.evaluate(() => {
    const out = []
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide in a ${innerWidth}px window`)
    const main = document.querySelector('main')
    if (main && main.scrollWidth > main.clientWidth + 1) out.push(`main pane scrolls sideways (${main.scrollWidth} > ${main.clientWidth})`)
    return out
  })
}

/** Visible, focusable controls whose touch area (including a .hit ::after) is under 44 x 44 px. Links inside running text are exempt (WCAG 2.5.8). */
async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, a[href]')]
      .filter((el) => !el.closest('[aria-hidden="true"], .post-body, .skip-link') && el.getAttribute('tabindex') !== '-1')
      .map((el) => {
        const r = el.getBoundingClientRect()
        const after = getComputedStyle(el, '::after')
        const aw = after.content !== 'none' && after.position === 'absolute' ? parseFloat(after.width) || 0 : 0
        const ah = after.content !== 'none' && after.position === 'absolute' ? parseFloat(after.height) || 0 : 0
        let w = Math.max(r.width, aw)
        let h = Math.max(r.height, ah)
        // Probe the enlarged area for real: something (a clipping parent, a neighbor) may cover it.
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const owns = (x, y) => {
          const hit = document.elementFromPoint(x, y)
          return !!hit && (hit === el || el.contains(hit))
        }
        // Skip controls that are scrolled out of sight (e.g. in the sideways section strip): not tappable right now.
        if (!owns(cx, cy)) return null
        if (r.height < 44 && h >= 44 && !(owns(cx, cy - 21) && owns(cx, cy + 21))) h = r.height
        if (r.width < 44 && w >= 44 && !(owns(cx - 21, cy) && owns(cx + 21, cy))) w = r.width
        return { el, r, w, h }
      })
      .filter(Boolean)
      .filter(({ r }) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight)
      .filter(({ w, h }) => w < 43.5 || h < 43.5)
      .map(({ el, w, h }) => `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(w)}x${Math.round(h)}`),
  )
}

const view = (page) =>
  page.evaluate(() => ({
    path: location.pathname,
    h1: [...document.querySelectorAll('main h1')].map((h) => h.textContent.trim()),
    title: document.title,
  }))

/** Waits for every animation to finish; returns how long that took, or -1 if something is still running. */
async function settle(page, limit = 9000) {
  const t0 = Date.now()
  try {
    await page.waitForFunction(() => document.getAnimations().length === 0, { timeout: limit, polling: 100 })
    return Date.now() - t0
  } catch {
    return -1
  }
}

async function runViewport(browser, vp, pages) {
  const page = await browser.newPage()
  await page.setViewport(vp)
  const errors = []
  // Failed loads are reported by the response handler below (with their address), so skip Chrome's generic console line.
  page.on('console', (m) => (m.type() === 'error' || /hydrat/i.test(m.text())) && !/^Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`))
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`))
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/nope/') && errors.push(`HTTP ${r.status()}: ${r.url()}`))
  const shot = (name) => SHOTS && page.screenshot({ path: join(OUT, `${vp.name}-${name}.png`) })

  // ---- Every page, loaded cold from its own address ----
  for (const path of pages) {
    const res = await page.goto(BASE + path, { waitUntil: 'networkidle0' })
    if (res.status() !== 200) fail(vp.name, `${path} answered ${res.status()}`)
    const v = await view(page)
    if (v.path !== path) fail(vp.name, `${path} ended up at ${v.path}`)
    if (v.h1.length !== 1) fail(vp.name, `${path}: ${v.h1.length} h1 headings`)
    const card = path.split('/')[1]
    if (CARDS.includes(card) && path === `/${card}/` && v.h1[0] !== title(card)) fail(vp.name, `${path}: heading is "${v.h1[0]}"`)
    const anims = await page.evaluate(() => document.getAnimations().map((a) => a.effect.getComputedTiming().iterations))
    if (anims.some((n) => n === Infinity)) fail(vp.name, `${path}: an animation loops forever`)
    const ms = await settle(page)
    if (ms < 0) fail(vp.name, `${path}: animations still running after 9 s`)
    else if (vp.name === 'desktop-1440') notes.push(`${path}: ${anims.length} animation(s) at load, all finished ${ms} ms later`)
    await shot(path === '/' ? 'home' : path.slice(1, -1).replace(/\//g, '-'))
    for (const msg of await horizontalOverflow(page)) fail(vp.name, `${path}: ${msg}`)
    if (vp.hasTouch) for (const t of await smallTargets(page)) fail(vp.name, `${path}: tap target under 44px: ${t}`)
  }

  // ---- 404 ----
  const nf = await page.goto(BASE + '/nope/', { waitUntil: 'networkidle0' })
  if (nf.status() !== 404) fail(vp.name, `/nope/ answered ${nf.status()}, expected 404`)
  if (!(await view(page)).h1.includes('Page not found')) fail(vp.name, '/nope/ does not show "Page not found"')

  // ---- /section/index.html is the same page ----
  await page.goto(BASE + '/projects/index.html', { waitUntil: 'networkidle0' })
  if ((await view(page)).h1[0] !== 'Projects') fail(vp.name, '/projects/index.html does not show Projects')

  // ---- Old #section links move to the section's address ----
  await page.goto(BASE + '/#research', { waitUntil: 'networkidle0' })
  await sleep(200)
  if ((await view(page)).path !== '/projects/') fail(vp.name, '/#research did not move to /projects/')

  // ---- Carousel: the visible Previous / Next keys and the Open link (no dragging needed) ----
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  const openLabel = () => page.$eval('section[aria-label="Sections"] a.btn-ink', (a) => a.textContent.trim())
  if ((await openLabel()) !== 'Open Projects') fail(vp.name, `front label is "${await openLabel()}"`)
  await page.click('button[aria-label^="Next section"]')
  await sleep(700)
  if ((await openLabel()) !== 'Open Writing') fail(vp.name, `Next key: label is "${await openLabel()}"`)
  const replay = await page.evaluate(() => document.getAnimations().length)
  if (replay === 0) fail(vp.name, 'bringing a panel forward did not play its drawing')
  await page.click('button[aria-label^="Previous section"]')
  await sleep(700)
  if ((await openLabel()) !== 'Open Projects') fail(vp.name, `Previous key: label is "${await openLabel()}"`)
  await page.click('section[aria-label="Sections"] a.btn-ink')
  await sleep(300)
  if ((await view(page)).path !== '/projects/') fail(vp.name, 'Open link did not open /projects/')

  // ---- Back and forward ----
  await page.goBack()
  await sleep(300)
  if ((await view(page)).path !== '/') fail(vp.name, `Back went to ${(await view(page)).path}`)
  await page.goForward()
  await sleep(300)
  {
    const v = await view(page)
    if (v.path !== '/projects/' || v.h1[0] !== 'Projects') fail(vp.name, `Forward went to ${v.path} (${v.h1[0]})`)
    if (v.title !== 'Projects · Lukas Derasmo') fail(vp.name, `title after Forward is "${v.title}"`)
  }

  // ---- Section menu: sidebar on desktop, toolbar strip on smaller screens. Real links. ----
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  const desktop = await page.evaluate(() => innerWidth * 1 >= 1024)
  for (const id of CARDS) {
    const link = await page.evaluateHandle(
      (id, desktop) =>
        [...document.querySelectorAll(desktop ? 'aside nav a' : 'header a')].find((a) => a.getAttribute('href') === `/${id}/` && a.offsetParent) ?? null,
      id,
      desktop,
    )
    const el = link.asElement()
    if (!el) {
      fail(vp.name, `no visible menu link to /${id}/`)
      continue
    }
    await el.evaluate((a) => a.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
    await el.click()
    await sleep(200)
    const v = await view(page)
    if (v.path !== `/${id}/`) fail(vp.name, `menu link for ${id} went to ${v.path}`)
    const current = await page.evaluate((id) => [...document.querySelectorAll(`a[href="/${id}/"][aria-current="page"]`)].length, id)
    if (!current) fail(vp.name, `menu link for ${id} is not marked aria-current="page"`)
  }

  // ---- Writing comes right after Projects ----
  const order = await page.evaluate(() => [...document.querySelectorAll('aside nav a, header nav a')].map((a) => a.getAttribute('href')))
  const p = order.indexOf('/projects/')
  if (order[p + 1] !== '/writing/') fail(vp.name, `menu order: ${order.join(' ')}`)

  // ---- Keyboard only ----
  if (!vp.hasTouch) {
    await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
    await page.keyboard.press('Tab')
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim())
    if (first !== 'Skip to content') fail(vp.name, `first Tab stop is "${first}", expected the skip link`)
    // Tab to the Projects link and press Enter.
    let reached = false
    for (let i = 0; i < 30 && !reached; i++) {
      await page.keyboard.press('Tab')
      reached = await page.evaluate(() => document.activeElement?.getAttribute('href') === '/projects/' && !!document.activeElement.closest('nav'))
    }
    if (!reached) fail(vp.name, 'could not Tab to the Projects menu link')
    else {
      const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)
      if (ring === 'none') fail(vp.name, 'focused menu link shows no focus outline')
      await page.keyboard.press('Enter')
      await sleep(300)
      if ((await view(page)).path !== '/projects/') fail(vp.name, 'Enter on the Projects link did not open it')
      const focused = await page.evaluate(() => document.activeElement?.tagName)
      if (focused !== 'H1') warn(vp.name, `after opening a page, focus is on ${focused}, not the heading`)
    }
    // Number keys and Escape.
    await page.keyboard.press('2')
    await sleep(200)
    if ((await view(page)).path !== '/writing/') fail(vp.name, 'key 2 did not open Writing')
    await page.keyboard.press('Escape')
    await sleep(200)
    if ((await view(page)).path !== '/') fail(vp.name, 'Escape did not return home')
    // Back from a section keeps that section's cover in front (Writing); arrow keys then move the carousel.
    if ((await openLabel()) !== 'Open Writing') fail(vp.name, `after Escape from Writing, front cover is "${await openLabel()}"`)
    await page.keyboard.press('ArrowRight')
    await sleep(700)
    if ((await openLabel()) !== 'Open Upcoming') fail(vp.name, `ArrowRight: label is "${await openLabel()}"`)
    await page.keyboard.press('ArrowLeft')
    await sleep(700)
    if ((await openLabel()) !== 'Open Writing') fail(vp.name, `ArrowLeft: label is "${await openLabel()}"`)
  }

  // ---- Expandable rows open with a click ----
  await page.goto(BASE + '/projects/', { waitUntil: 'networkidle0' })
  const rows = await page.$$('main li[data-track-idx] > button')
  for (const r of rows) await r.click()
  await sleep(200)
  const shown = await page.$$eval('main [role="region"]:not([data-closed])', (p) => p.length)
  if (shown !== rows.length) fail(vp.name, `/projects/: ${rows.length} rows but ${shown} opened`)
  for (const msg of await horizontalOverflow(page)) fail(vp.name, `/projects/ (all open): ${msg}`)
  if (vp.name === 'phone-360' || vp.name === 'desktop-1440') await shot('projects-open')

  errors.forEach((e) => fail(vp.name, e))
  await page.close()
}

/** prefers-reduced-motion: nothing moves on any page; drawings show their last frame. */
async function reducedMotion(browser, pages) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  for (const path of pages) {
    await page.goto(BASE + path, { waitUntil: 'networkidle0' })
    await sleep(50)
    const n = await page.evaluate(() => document.getAnimations().length)
    if (n) fail('reduced-motion', `${path}: ${n} animation(s) running`)
  }
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await page.click('button[aria-label^="Next section"]')
  await sleep(50)
  const n = await page.evaluate(() => document.getAnimations().length + [...document.querySelectorAll('li')].filter((l) => getComputedStyle(l).transitionDuration !== '0s' && l.style.transition && l.style.transition !== 'none').length)
  if (n) fail('reduced-motion', `carousel step animated (${n})`)
  if (SHOTS) await page.screenshot({ path: join(OUT, 'reduced-motion-home.png') })
  await page.close()
}

/** With JavaScript off, every page still shows its content. */
async function noScript(browser, pages) {
  const page = await browser.newPage()
  await page.setJavaScriptEnabled(false)
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  for (const path of pages) {
    await page.goto(BASE + path, { waitUntil: 'load' })
    const text = await page.evaluate(() => document.querySelector('main')?.innerText ?? '')
    for (const t of MUST_HAVE[path] ?? []) if (!text.includes(t)) fail('no-js', `${path}: "${t}" is not visible`)
  }
  await page.goto(BASE + '/projects/', { waitUntil: 'load' })
  if (SHOTS) await page.screenshot({ path: join(OUT, 'no-js-projects.png') })
  await page.close()
}

/** Raw HTML from the server (what a crawler or a JS-off browser gets) contains the content and per-page meta. */
async function rawHtml(pages) {
  for (const path of pages) {
    const html = await (await fetch(BASE + path)).text()
    for (const t of MUST_HAVE[path] ?? []) if (!html.includes(t.replace(/&/g, '&amp;'))) fail('html', `${path}: "${t}" missing from the HTML`)
    const need = [
      ['<title>', /<title>[^<]+<\/title>/],
      ['description', /<meta name="description" content="[^"]+"/],
      ['canonical', new RegExp(`<link rel="canonical" href="https://lukasderasmo\\.com${path.replace(/\//g, '\\/')}"`)],
      ['og:title', /<meta property="og:title" content="[^"]+"/],
      ['og:description', /<meta property="og:description" content="[^"]+"/],
      ['og:url', new RegExp(`<meta property="og:url" content="https://lukasderasmo\\.com${path.replace(/\//g, '\\/')}"`)],
      ['twitter:card', /<meta name="twitter:card" content="summary_large_image"/],
      ['og:image', /<meta property="og:image" content="https:\/\/lukasderasmo\.com\/og\.png"/],
    ]
    for (const [name, re] of need) if (!re.test(html)) fail('html', `${path}: missing or wrong ${name}`)
  }
  const titles = await Promise.all(pages.map(async (p) => /<title>([^<]+)/.exec(await (await fetch(BASE + p)).text())[1]))
  if (new Set(titles).size !== titles.length) fail('html', `duplicate page titles: ${titles.join(' | ')}`)
}

/** Every link in every built page: in-site links must answer 200; outside links must not answer 404. */
async function links(pages) {
  const hrefs = new Set()
  for (const path of [...pages, '/404.html']) {
    const html = readFileSync(join(DIST, path.endsWith('.html') ? path : join(path, 'index.html')), 'utf8')
    for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)) {
      hrefs.add(m[1])
      const tag = m[0]
      if (/^https?:/.test(m[1]) && !/target="_blank"/.test(tag)) fail('links', `${m[1]} on ${path} does not open in a new tab`)
      if (/^https?:/.test(m[1]) && !/rel="noopener noreferrer"/.test(tag)) fail('links', `${m[1]} on ${path} lacks rel="noopener noreferrer"`)
    }
    for (const m of html.matchAll(/<link rel="(?:icon|alternate|stylesheet)"[^>]*href="([^"]+)"/g)) hrefs.add(m[1])
    for (const m of html.matchAll(/<script[^>]*src="([^"]+)"/g)) hrefs.add(m[1])
  }
  for (const extra of ['/sitemap.xml', '/rss.xml', '/robots.txt', '/CNAME', '/og.png']) hrefs.add(extra)
  let checked = 0
  for (const href of hrefs) {
    if (href.startsWith('#')) continue
    if (href.startsWith('mailto:')) {
      if (href !== 'mailto:lukas.derasmo@vanderbilt.edu') fail('links', `unexpected mailto ${href}`)
      continue
    }
    const url = href.startsWith('/') ? BASE + href : href
    try {
      // One retry, so a network blip isn't reported as a broken link.
      const get = () => fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) })
      const res = await get().catch(async () => (await sleep(2000), get()))
      checked++
      // LinkedIn answers automated requests with 999 (bot wall); that is not a broken link.
      if (res.status === 999 && /linkedin\.com/.test(url)) notes.push(`${href}: LinkedIn bot wall (999), page exists for people`)
      else if (res.status >= 400) fail('links', `${href} answered ${res.status}`)
    } catch (e) {
      fail('links', `${href}: ${e.message}`)
    }
  }
  notes.push(`links: ${checked} checked (${[...hrefs].filter((h) => /^https?:/.test(h)).length} outside)`)
  const sitemap = await (await fetch(BASE + '/sitemap.xml')).text()
  for (const p of pages) if (!sitemap.includes(`<loc>https://lukasderasmo.com${p}</loc>`)) fail('sitemap', `${p} missing`)
  const rss = await (await fetch(BASE + '/rss.xml')).text()
  if (!rss.includes('<rss version="2.0"')) fail('rss', 'rss.xml is not an RSS 2.0 feed')
}

if (!existsSync(join(DIST, 'index.html'))) {
  console.error(`${DIST}/ is missing. Run npm run build first.`)
  process.exit(1)
}
mkdirSync(OUT, { recursive: true })
const executablePath = BROWSERS.find((p) => existsSync(p))
if (!executablePath) {
  console.error('No Chrome or Edge found. Set CHROME_PATH.')
  process.exit(1)
}

const pages = builtPages()
console.log(`pages: ${pages.join(' ')}`)
const server = await serve(DIST, PORT)
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] })
try {
  for (const vp of VIEWPORTS) {
    try {
      await runViewport(browser, vp, pages)
      console.log(`checked ${vp.name}`)
    } catch (e) {
      fail(vp.name, `crashed: ${e.message}`)
    }
  }
  for (const [name, fn] of [
    ['reduced motion', () => reducedMotion(browser, pages)],
    ['no JavaScript', () => noScript(browser, pages)],
    ['raw HTML', () => rawHtml(pages)],
    ['links', () => links(pages)],
  ]) {
    try {
      await fn()
      console.log(`checked ${name}`)
    } catch (e) {
      fail(name, `crashed: ${e.message}`)
    }
  }
} finally {
  await browser.close()
  server.close()
}

for (const n of notes) console.log('NOTE', n)
console.log(`\n${failures.length} failure(s), ${warnings.length} warning(s). Screenshots in ${OUT}/`)
for (const f of failures) console.log('FAIL', f)
for (const w of warnings) console.log('WARN', w)
process.exit(failures.length ? 1 : 0)
