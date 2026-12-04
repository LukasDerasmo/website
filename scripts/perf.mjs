// Frame-rate check for the built site. Run with: npm run perf
// Measures frame times while the carousel glides and while a section page scrolls,
// on a desktop profile and on a phone profile with the CPU slowed 4x.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const PORT = 4175
const BASE = `http://localhost:${PORT}`
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean)

const PROFILES = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, cpu: 1 },
  { name: 'phone (4x slower CPU)', viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }, cpu: 4 },
]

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

/** Starts recording frame intervals in the page. */
const startFrames = (page) =>
  page.evaluate(() => {
    window.__frames = []
    let last = performance.now()
    const loop = (t) => {
      window.__frames.push(t - last)
      last = t
      if (window.__recording) requestAnimationFrame(loop)
    }
    window.__recording = true
    requestAnimationFrame(loop)
  })

/** Stops recording and summarizes. */
const stopFrames = (page) =>
  page.evaluate(() => {
    window.__recording = false
    const f = window.__frames.slice(1)
    const sorted = [...f].sort((a, b) => a - b)
    const avg = f.reduce((a, b) => a + b, 0) / f.length
    return {
      fps: Math.round(1000 / avg),
      p95: Math.round(sorted[Math.floor(sorted.length * 0.95)] ?? 0),
      worst: Math.round(sorted[sorted.length - 1] ?? 0),
      janky: f.filter((x) => x > 33).length,
      frames: f.length,
    }
  })

async function metrics(client) {
  const { metrics } = await client.send('Performance.getMetrics')
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]))
  return { layout: m.LayoutDuration, style: m.RecalcStyleDuration, script: m.ScriptDuration, task: m.TaskDuration }
}
const diff = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, Math.round((b[k] - a[k]) * 1000)]))

async function run(browser, profile) {
  const page = await browser.newPage()
  await page.setViewport(profile.viewport)
  const client = await page.createCDPSession()
  await client.send('Performance.enable')
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' })
  await sleep(500)
  if (profile.cpu > 1) await client.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu })

  const results = {}

  // Carousel: three quick steps right, then three back.
  let m0 = await metrics(client)
  await startFrames(page)
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight']) {
    await page.keyboard.press(key)
    await sleep(120)
  }
  await sleep(900)
  for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft']) {
    await page.keyboard.press(key)
    await sleep(120)
  }
  await sleep(900)
  results['carousel glide'] = { ...(await stopFrames(page)), ms: diff(m0, await metrics(client)) }

  // Section page: open every row, then scroll the pane down and back up.
  await page.keyboard.press('2')
  await sleep(300)
  await page.keyboard.press('x')
  await sleep(300)
  const pane = await page.$('main')
  const box = await pane.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  m0 = await metrics(client)
  await startFrames(page)
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel({ deltaY: i < 15 ? 120 : -120 })
    await sleep(33)
  }
  await sleep(400)
  results['section scroll'] = { ...(await stopFrames(page)), ms: diff(m0, await metrics(client)) }

  // Section page: open and close rows.
  m0 = await metrics(client)
  await startFrames(page)
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('x')
    await sleep(150)
  }
  await sleep(300)
  results['open and close rows'] = { ...(await stopFrames(page)), ms: diff(m0, await metrics(client)) }

  await page.close()
  return results
}

if (!existsSync('dist/index.html')) {
  console.error('dist/ is missing. Run npm run build first.')
  process.exit(1)
}
const executablePath = BROWSERS.find((p) => existsSync(p))
const server = await startServer()
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] })
try {
  for (const profile of PROFILES) {
    const r = await run(browser, profile)
    console.log(`\n${profile.name}`)
    for (const [name, v] of Object.entries(r)) {
      console.log(
        `  ${name.padEnd(20)} ${String(v.fps).padStart(3)} fps   p95 ${String(v.p95).padStart(3)}ms   worst ${String(v.worst).padStart(4)}ms   frames >33ms: ${v.janky}/${v.frames}   script ${v.ms.script}ms  style ${v.ms.style}ms  layout ${v.ms.layout}ms`,
      )
    }
  }
} finally {
  await browser.close()
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'])
  else server.kill()
}
