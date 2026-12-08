// End-to-end QA for the built site. Run with: npm run qa
// Serves dist/ with `vite preview`, drives it in a real browser at several screen sizes,
// and reports broken flows, console errors, overflow, overlapping text and small tap targets.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const PORT = 4174
const BASE = `http://localhost:${PORT}`
const OUT = process.env.QA_OUT ?? 'qa-output'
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
  { name: 'phone-390', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  { name: 'phone-320', width: 320, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
]

const CARDS = ['research', 'intelligence', 'upcoming', 'organizations', 'education', 'toolkit', 'contact']
const key = (id) => String(CARDS.indexOf(id) + 1)
const title = (id) => id[0].toUpperCase() + id.slice(1)
const FIRST = title(CARDS[0])
const SECOND = title(CARDS[1])

const failures = []
const warnings = []
const fail = (vp, msg) => failures.push(`[${vp}] ${msg}`)
const warn = (vp, msg) => warnings.push(`[${vp}] ${msg}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function startServer() {
  const proc = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { shell: true, stdio: 'pipe' })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('preview server did not start')), 20000)
    proc.stdout.on('data', (d) => {
      if (String(d).includes(String(PORT))) {
        clearTimeout(timer)
        resolve(proc)
      }
    })
    proc.on('exit', (code) => reject(new Error(`preview server exited with ${code}`)))
  })
}

/** Text boxes inside `root` that overlap each other (ignoring nesting). */
async function overlappingText(page, rootSelector) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel)
    if (!root) return []
    const leaves = [...root.querySelectorAll('*')].filter((el) => {
      if (el.closest('[aria-hidden="true"]')) return false
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      const r = el.getBoundingClientRect()
      const st = getComputedStyle(el)
      // Skips screen-reader-only text (1px boxes).
      return hasText && r.width > 1 && r.height > 1 && st.visibility !== 'hidden' && st.opacity !== '0'
    })
    // Visible part of an element's text: clipped by every overflow container above it.
    const textRect = (el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      let rects = [...range.getClientRects()].map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }))
      for (let a = el.parentElement; a; a = a.parentElement) {
        const st = getComputedStyle(a)
        if (st.overflowX === 'visible' && st.overflowY === 'visible') continue
        const c = a.getBoundingClientRect()
        rects = rects.map((r) => ({ left: Math.max(r.left, c.left), right: Math.min(r.right, c.right), top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom) }))
      }
      return rects.filter((r) => r.right - r.left > 1 && r.bottom - r.top > 1)
    }
    const stickyOf = (el) => el.closest('.sticky')
    const hits = []
    for (let i = 0; i < leaves.length; i++) {
      for (let j = i + 1; j < leaves.length; j++) {
        const a = leaves[i]
        const b = leaves[j]
        if (a.contains(b) || b.contains(a)) continue
        if (stickyOf(a) !== stickyOf(b)) continue
        const ra = textRect(a)
        const rb = textRect(b)
        const touch = ra.some((x) =>
          rb.some((y) => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1),
        )
        if (touch) hits.push(`"${a.textContent.trim().slice(0, 30)}" overlaps "${b.textContent.trim().slice(0, 30)}"`)
      }
    }
    return hits
  }, rootSelector)
}

/** Tap targets under 44x44 CSS px on touch screens. A `.hit` control's tap area is grown to 44 by a pseudo-element. */
async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input')]
      .filter((el) => !el.closest('[aria-hidden="true"]') && el.getAttribute('tabindex') !== '-1')
      .map((el) => {
        const b = el.getBoundingClientRect()
        const grow = el.classList.contains('hit') && matchMedia('(pointer: coarse)').matches
        return { el, r: { width: grow ? Math.max(44, b.width) : b.width, height: grow ? Math.max(44, b.height) : b.height, top: b.top, bottom: b.bottom } }
      })
      .filter(({ r }) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight)
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`),
  )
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

async function currentView(page) {
  return page.evaluate(() => ({
    path: location.pathname + location.hash,
    h1: [...document.querySelectorAll('main h1')].map((h) => h.textContent.trim()),
    status: document.querySelector('.strip')?.textContent.trim() ?? '',
  }))
}

async function runViewport(browser, vp) {
  const page = await browser.newPage()
  await page.setViewport(vp)
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`))
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`))
  page.on('response', (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()}: ${r.url()}`))

  const shot = (name) => page.screenshot({ path: join(OUT, `${vp.name}-${name}.png`) })

  // ---- Shelf ----
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(300)
  await shot('shelf')
  const covers = await page.$$eval('section[aria-label="Sections"] li > a', (b) => b.length)
  if (covers !== CARDS.length) fail(vp.name, `shelf shows ${covers} panels, expected ${CARDS.length}`)
  for (const msg of await horizontalOverflow(page)) fail(vp.name, `shelf: ${msg}`)
  for (const msg of await overlappingText(page, 'aside')) fail(vp.name, `sidebar text overlap: ${msg}`)
  for (const msg of await overlappingText(page, 'header, .chrome')) fail(vp.name, `toolbar text overlap: ${msg}`)

  // Front label matches the front cover; arrow key moves both.
  const label = () => page.$eval('section[aria-label="Sections"] a:not(li a)', (b) => b.textContent.trim().replace(/^Open /, ''))
  if ((await label()) !== FIRST) fail(vp.name, `front label is "${await label()}", expected ${FIRST}`)
  await page.keyboard.press('ArrowRight')
  await sleep(900)
  if ((await label()) !== SECOND) fail(vp.name, `after ArrowRight label is "${await label()}", expected ${SECOND}`)
  await page.keyboard.press('ArrowLeft')
  await sleep(900)

  // Wheel over the covers moves the carousel (desktop pointer only).
  if (!vp.hasTouch) {
    const stage = await page.$('section[aria-label="Sections"] > div')
    const box = await stage.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3)
    await page.mouse.wheel({ deltaY: 100 })
    await sleep(900)
    if ((await label()) !== SECOND) fail(vp.name, `vertical wheel over covers did not advance (label "${await label()}")`)
    await page.mouse.wheel({ deltaY: -100 })
    await sleep(900)
  }

  // Clicking a side cover brings it forward; clicking the front cover opens it.
  const side = await page.$(`section[aria-label="Sections"] li:nth-child(2) > a`)
  if (side) {
    await side.click()
    await sleep(900)
    if ((await label()) !== SECOND) fail(vp.name, `clicking the ${SECOND} cover did not bring it forward`)
    await side.click()
    await sleep(300)
    const v = await currentView(page)
    if (v.path !== `/${CARDS[1]}/`) fail(vp.name, `clicking the front cover opened ${v.path || 'nothing'}, expected /${CARDS[1]}/`)
  } else fail(vp.name, `no ${SECOND} cover link`)

  // The previous and next keys move the carousel too.
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await page.click('button[aria-label="Next section"]')
  await sleep(900)
  if ((await label()) !== SECOND) fail(vp.name, `the Next section key did not advance (label "${await label()}")`)

  // Only the front panel's drawing moves; the rest hold still.
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(400)
  const live = await page.$$eval('section[aria-label="Sections"] li .panel', (els) => els.filter((e) => !e.hasAttribute('data-still')).length)
  if (live !== 1) fail(vp.name, `expected exactly one animating panel, got ${live}`)

  // Old links (hash links, and old section addresses) land on Research's own address.
  for (const old of ['/#investigations', '/#projects', '/investigations/', '/projects/']) {
    await page.goto(BASE + old, { waitUntil: 'networkidle0' })
    await sleep(300)
    if ((await currentView(page)).path !== '/research/') fail(vp.name, `${old} did not redirect to /research/`)
  }
  // Intelligence's earlier addresses.
  for (const old of ['/adversary-tracker/', '/tracker/']) {
    await page.goto(BASE + old, { waitUntil: 'networkidle0' })
    await sleep(300)
    if ((await currentView(page)).path !== '/intelligence/') fail(vp.name, `${old} did not redirect to /intelligence/`)
  }
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(300)

  // ---- Every card: open via keyboard, check heading, rows, overflow, overlap ----
  for (const [i, id] of CARDS.entries()) {
    await page.keyboard.press(String(i + 1))
    await sleep(250)
    const v = await currentView(page)
    if (v.path !== `/${id}/`) fail(vp.name, `key ${i + 1} opened ${v.path}, expected /${id}/`)
    if (v.h1.length !== 1) fail(vp.name, `#${id}: ${v.h1.length} h1 headings`)

    // Open every expandable row by clicking it.
    const rows = await page.$$('main li[data-track-idx] > button')
    for (const r of rows) {
      await r.click()
      await sleep(40)
    }
    const panels = await page.$$eval('main [role="region"]:not(.track-closed)', (p) => p.length)
    if (panels !== rows.length) fail(vp.name, `#${id}: ${rows.length} rows but ${panels} opened`)
    await page.$eval('main', (m) => m.scrollTo(0, 0))
    await sleep(100)
    await shot(id)
    for (const msg of await horizontalOverflow(page)) fail(vp.name, `#${id}: ${msg}`)
    for (const msg of await overlappingText(page, 'main')) fail(vp.name, `#${id} text overlap: ${msg}`)
    // The window always fits the screen; only the content pane scrolls, even with every row open.
    { const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (h > 1) fail(vp.name, `#${id}: page is ${h}px taller than the screen with rows open`) }
    // Close them again with x (toggle all) twice: open all, then close all.
    if (rows.length) {
      await page.keyboard.press('x')
      await page.keyboard.press('x')
      await sleep(80)
      const left = await page.$$eval('main [role="region"]:not(.track-closed)', (p) => p.length)
      if (left !== 0 && left !== rows.length) fail(vp.name, `#${id}: x toggled to ${left} open rows`)
    }
  }

  // ---- Contact links ----
  await page.keyboard.press(key('contact'))
  await sleep(200)
  const links = await page.$$eval('main a', (as) => as.map((a) => ({ text: a.textContent.trim(), href: a.href, target: a.target })))
  if (!links.some((l) => l.href === 'mailto:lukas.derasmo@vanderbilt.edu')) fail(vp.name, 'contact: no mailto link')
  const li = links.find((l) => l.href.includes('linkedin.com/in/lukas-derasmo'))
  if (!li) fail(vp.name, 'contact: no LinkedIn link')
  else if (li.target !== '_blank') warn(vp.name, 'contact: LinkedIn link opens in the same tab')

  // ---- Going back: 0, Escape, browser back ----
  await page.keyboard.press('0')
  await sleep(200)
  if ((await currentView(page)).path !== '/') fail(vp.name, 'key 0 did not return to the shelf')
  await page.keyboard.press('3')
  await sleep(150)
  await page.keyboard.press('Escape')
  await sleep(150)
  if ((await currentView(page)).path !== '/') fail(vp.name, 'Escape did not return to the shelf')
  await page.keyboard.press('2')
  await sleep(150)
  await page.goBack()
  await sleep(250)
  if ((await currentView(page)).path !== '/') fail(vp.name, 'browser back did not return to the shelf')
  await page.goForward()
  await sleep(250)
  if ((await currentView(page)).path !== `/${CARDS[1]}/`) fail(vp.name, 'browser forward did not return to the section')

  // Back button in the album view.
  await page.keyboard.press('5')
  await sleep(150)
  const back = (
    await page.evaluateHandle(() => [...document.querySelectorAll('a[aria-keyshortcuts="Escape"]')].find((b) => b.offsetParent) ?? null)
  ).asElement()
  if (!back) fail(vp.name, 'no visible Sections back button')
  await back?.click()
  await sleep(200)
  if ((await currentView(page)).path !== '/') fail(vp.name, 'the Sections back button did not return to the shelf')

  // Deep link straight to a card.
  await page.goto(BASE + '/#research', { waitUntil: 'networkidle0' })
  await sleep(200)
  { const v = await currentView(page); if (!v.h1.includes('Research') || v.path !== '/research/') fail(vp.name, 'old link /#research did not land on Research') }

  // Cold loads of every page's own address.
  for (const id of CARDS) {
    await page.goto(`${BASE}/${id}/`, { waitUntil: 'networkidle0' })
    const v = await currentView(page)
    if (v.path !== `/${id}/` || v.h1.length !== 1) fail(vp.name, `cold load of /${id}/ shows ${v.path} with ${v.h1.length} h1`)
  }
  // An address that isn't a page shows the not-found page.
  await page.goto(`${BASE}/no-such-page/`, { waitUntil: 'networkidle0' })
  if (!(await currentView(page)).h1.includes('Page not found')) fail(vp.name, '/no-such-page/ did not show the not-found page')

  // ---- Section menu: the toolbar strip on narrow screens, the sidebar on desktop ----
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  const desktop = await page.evaluate(() => innerWidth >= 1024)
  if (desktop) {
    const stripShown = await page.evaluate(() => !!document.querySelector('nav[aria-label="Sections"]')?.offsetParent)
    if (stripShown) fail(vp.name, 'toolbar section strip shows on desktop next to the sidebar list')
  } else {
    const strip = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Sections"]')
      const hint = nav?.parentElement?.children[2]
      return { overflow: nav.scrollWidth > nav.clientWidth + 2, hintShown: hint ? getComputedStyle(hint).opacity === '1' : false }
    })
    if (strip.overflow && !strip.hintShown) fail(vp.name, 'section strip is cut off but shows no scroll hint')
  }
  const menu = desktop ? 'sidebar' : 'toolbar'
  for (const id of desktop ? CARDS : CARDS.filter((c) => c !== 'contact')) {
    const name = title(id)
    const btn = desktop
      ? (await page.evaluateHandle((n) => [...document.querySelectorAll('aside a')].find((b) => b.textContent.trim().endsWith(n)) ?? null, name)).asElement()
      : await page.$(`nav[aria-label="Sections"] a[title^="${name}"]`)
    if (!btn) {
      fail(vp.name, `${menu} has no button for ${id}`)
      continue
    }
    await btn.evaluate((b) => b.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
    await btn.click()
    await sleep(150)
    if ((await currentView(page)).path !== `/${id}/`) fail(vp.name, `${menu} link for ${id} did not open it`)
  }
  // Top-right Contact key.
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await page.click('a[aria-keyshortcuts="c"]')
  await sleep(150)
  if ((await currentView(page)).path !== '/contact/') fail(vp.name, 'top-right Contact button did not open Contact')

  // ---- Tap targets on touch screens ----
  if (vp.hasTouch) {
    for (const path of ['/', '/research/', '/intelligence/', '/contact/']) {
      await page.goto(BASE + path, { waitUntil: 'networkidle0' })
      await sleep(200)
      for (const t of await smallTargets(page)) fail(vp.name, `${path} tap target under 44px: ${t}`)
    }
  }

  // ---- Accessibility basics ----
  const a11y = await page.evaluate(() => {
    const out = []
    for (const b of document.querySelectorAll('button, a[href]')) {
      if (b.closest('[aria-hidden="true"]')) continue
      if (!(b.textContent.trim() || b.getAttribute('aria-label'))) out.push(`${b.tagName.toLowerCase()} with no name`)
    }
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
    if (dupes.length) out.push(`duplicate ids: ${[...new Set(dupes)].join(', ')}`)
    if (!document.documentElement.lang) out.push('html has no lang')
    return out
  })
  a11y.forEach((m) => fail(vp.name, `a11y: ${m}`))

  errors.forEach((e) => fail(vp.name, e))
  await page.close()
}

if (!existsSync('dist/index.html')) {
  console.error('dist/ is missing. Run npm run build first.')
  process.exit(1)
}
mkdirSync(OUT, { recursive: true })
const executablePath = BROWSERS.find((p) => existsSync(p))
if (!executablePath) {
  console.error('No Chrome or Edge found. Set CHROME_PATH.')
  process.exit(1)
}

const server = await startServer()
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] })
try {
  for (const vp of VIEWPORTS) {
    try {
      await runViewport(browser, vp)
      console.log(`checked ${vp.name}`)
    } catch (e) {
      fail(vp.name, `crashed: ${e.message}`)
    }
  }
} finally {
  await browser.close()
  // Stop the preview server and its children before exiting (Windows needs the whole process tree).
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'])
  else server.kill()
}

console.log(`\n${failures.length} failure(s), ${warnings.length} warning(s). Screenshots in ${OUT}/`)
for (const f of failures) console.log('FAIL', f)
for (const w of warnings) console.log('WARN', w)
process.exit(failures.length ? 1 : 0)
