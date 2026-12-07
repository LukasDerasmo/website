import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { cards } from '../library'
import { Cover } from './Cover'
import { Link } from './Link'
import { PhoneBio, ProfileHero } from './Sidebar'

interface Props {
  active: number
  onActive: (i: number) => void
}

const last = cards.length - 1
const clamp = (i: number) => Math.max(0, Math.min(last, i))
/** Lets a drag pull a little past either end before snapping back. */
const soft = (p: number) => Math.max(-0.35, Math.min(last + 0.35, p))

function set(el: HTMLElement, prop: 'zIndex' | 'opacity' | 'pointerEvents' | 'transition' | 'display', value: string) {
  if (el.style[prop] !== value) el.style[prop] = value
}

/** Compositor-run glide: once a panel is given its destination, the GPU animates it, so a busy CPU can't stutter it. */
const GLIDE_EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
const GLIDE = `transform 460ms ${GLIDE_EASE}, opacity 300ms ease`
const SHADE_GLIDE = `opacity 460ms ${GLIDE_EASE}`

// The page is also rendered at build time, where there's no window.
const motionQuery = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)')
let reduceMotion = motionQuery?.matches ?? false
motionQuery?.addEventListener('change', (e) => (reduceMotion = e.matches))

/** Where a panel sits at distance d from the front. Perspective grows with the panel so big panels turn as gently as small ones. */
function transformAt(d: number, w: number) {
  const ad = Math.abs(d)
  const side = Math.sign(d)
  const t = Math.min(ad, 1)
  const x = side * (t * w * 0.58 + Math.max(ad - 1, 0) * w * 0.24)
  const z = -w * 0.55 * t
  const r = -side * 70 * t
  return `translateX(${x - w / 2}px) perspective(${Math.round(w * 3.6)}px) translateZ(${z}px) rotateY(${r}deg)`
}

/** How far a drag or trackpad swipe moves to turn one panel. */
const pitch = (w: number) => w * 0.55

/**
 * Places one panel by its (fractional) distance from the front, writing straight to the element.
 * Each panel carries its own perspective, so stacking follows z-index and clicks land on what you see.
 * Only transform, z-index and opacity change, so the GPU moves pre-drawn panels instead of repainting them.
 */
function place(li: HTMLElement, shade: HTMLElement | null, d: number, w: number, animate: boolean) {
  set(li, 'transition', animate ? GLIDE : 'none')
  if (shade) set(shade, 'transition', animate ? SHADE_GLIDE : 'none')
  const ad = Math.abs(d)
  const t = Math.min(ad, 1)
  li.style.transform = transformAt(d, w)
  // Only touch the rest when it actually changes; rewriting the same value still costs a style pass.
  set(li, 'zIndex', String(100 - Math.round(ad * 10)))
  set(li, 'opacity', ad > 4.2 ? '0' : '1')
  set(li, 'pointerEvents', ad > 3.5 ? 'none' : '')
  // Side panels dim with a flat dark overlay rather than a filter, which would force a repaint every frame.
  if (shade) {
    set(shade, 'opacity', (0.14 * t).toFixed(3))
    set(shade, 'display', ad > 3 ? 'none' : '')
  }
}

/** Home view: name block, then every section as an album panel in a 3D carousel. */
export function Shelf({ active, onActive }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  /**
   * Panel width, and whether panels are landscape (wide screens) or portrait (phones).
   * `measured` stays false until the real size is known: the prebuilt page can't know the screen, so the carousel
   * stays invisible until then rather than jumping from a guessed size (with JavaScript off, a noscript style shows it).
   */
  const [{ w, h, wide, measured }, setSize] = useState({ w: 300, h: 375, wide: false, measured: false })
  /** First-render positions, so the prebuilt page already shows the panels fanned out. Never changes, so React never rewrites what place() set. */
  const [firstPlace] = useState(() => cards.map((_, i) => ({ transform: transformAt(i - active, 300), zIndex: 100 - Math.abs(i - active) * 10 })))

  // Scroll position; whole numbers are resting positions.
  // Glides (keys, clicks, wheel notches, snapping) hand each cover its destination once and let the GPU animate it.
  // Drags and trackpad swipes write positions directly so the covers stay under the finger.
  const posRef = useRef(active)
  const items = useRef<(HTMLLIElement | null)[]>([])
  const shades = useRef<(HTMLSpanElement | null)[]>([])
  const wRef = useRef(w)
  wRef.current = w
  /** The cover nearest the front, for the label. Updates only when it changes. */
  const [nearest, setNearest] = useState(active)

  /** Hides the drag hint once the visitor has moved the carousel. */
  const [browsed, setBrowsed] = useState(active !== 0)

  /** Moves every cover to a position, either gliding there or jumping (for drags). */
  const paint = useCallback((p: number, animate: boolean) => {
    posRef.current = p
    const glide = animate && !reduceMotion
    items.current.forEach((li, i) => li && place(li, shades.current[i], i - p, wRef.current, glide))
    const n = clamp(Math.round(p))
    setNearest((prev) => (prev === n ? prev : n))
    if (p !== 0) setBrowsed(true)
  }, [])

  // Lay the covers out on first render and whenever the cover size changes.
  useLayoutEffect(() => paint(posRef.current, false), [w, paint])

  /** Glides to the nearest cover and reports it as the front one. */
  const settle = useCallback(
    (p: number) => {
      const r = clamp(Math.round(p))
      paint(r, true)
      if (r !== active) onActive(r)
    },
    [active, paint, onActive],
  )

  // Arrow keys, number keys and clicks on side covers change `active` from outside.
  useEffect(() => {
    if (posRef.current !== active) paint(active, true)
  }, [active, paint])

  // Panels fill the space left under the name: as wide as the pane allows, as tall as the window allows.
  useEffect(() => {
    const el = stage.current
    const pane = el?.closest('main')
    if (!el || !pane) return
    const measure = () => {
      const paneW = el.clientWidth
      const isWide = paneW >= 700
      // Room under the name block, less the stage padding and the hint and button below.
      // Phones scroll past the bio to reach the panels, so there the room is most of the screen instead.
      const under = pane.clientHeight - (hero.current?.offsetHeight ?? 0) - 112
      const room = isWide ? under : Math.max(under, pane.clientHeight * 0.62)
      // Height to width: panels on wide screens run from 0.66 to 1.05, portrait ones from 1.15 to 1.3, whichever fills the room.
      const [lo, hi] = isWide ? [0.66, 1.05] : [1.15, 1.3]
      let nw = Math.min(paneW * (isWide ? 0.6 : 0.72), isWide ? 860 : 420)
      nw = Math.min(nw, room / lo)
      nw = Math.round(Math.max(200, nw))
      const nh = Math.round(Math.max(nw * lo, Math.min(room, nw * hi)))
      setSize((prev) => (prev.measured && prev.w === nw && prev.h === nh && prev.wide === isWide ? prev : { w: nw, h: nh, wide: isWide, measured: true }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    ro.observe(pane)
    return () => ro.disconnect()
  }, [])

  // Wheel and trackpad, sideways or up/down. Down and right move forward.
  // Every event adds to the target, so fast scrolling carries straight through several covers;
  // it snaps to the nearest cover a moment after the scrolling stops.
  const wheelTimer = useRef(0)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      let delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (delta === 0) return
      // At either end, let an outward scroll pass through to the page.
      if ((delta < 0 && posRef.current <= 0) || (delta > 0 && posRef.current >= last)) return
      e.preventDefault()

      if (e.deltaMode === 1) delta *= 33 // lines to pixels
      if (e.deltaMode === 2) delta *= 300 // pages to pixels
      // Mouse wheels send big jumps (100px or more a notch): one cover per notch, gliding.
      // Fast spinning keeps adding notches, so it carries straight through several covers.
      if (Math.abs(delta) >= 50) {
        settle(Math.round(posRef.current) + Math.sign(delta))
        return
      }
      // Trackpads send many small ones: follow the fingers directly, then snap when they stop.
      window.clearTimeout(wheelTimer.current)
      paint(soft(posRef.current + delta / pitch(w)), false)
      wheelTimer.current = window.setTimeout(() => settle(posRef.current), 130)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      window.clearTimeout(wheelTimer.current)
    }
  }, [w, settle, paint])

  // Drag with mouse, finger or pen: covers follow 1:1, and a flick carries on before settling.
  // A drag never counts as a click.
  const drag = useRef<{ x: number; start: number; moved: boolean; lastX: number; lastT: number; v: number } | null>(null)
  const swallowClick = useRef(false)
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, start: posRef.current, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) < 5) return
    if (!d.moved) {
      d.moved = true
      stage.current?.setPointerCapture(e.pointerId)
    }
    const now = performance.now()
    const step = Math.max(1, now - d.lastT)
    // Velocity in covers per millisecond, lightly smoothed.
    d.v = d.v * 0.6 + (-(e.clientX - d.lastX) / pitch(w) / step) * 0.4
    d.lastX = e.clientX
    d.lastT = now
    paint(soft(d.start - dx / pitch(w)), false)
  }
  const endDrag = () => {
    const d = drag.current
    drag.current = null
    if (d?.moved) {
      swallowClick.current = true
      window.setTimeout(() => (swallowClick.current = false), 0)
      settle(posRef.current + d.v * 160)
    }
  }
  const onClickCapture = (e: MouseEvent) => {
    if (swallowClick.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // The label follows the live position, so it stays accurate mid-scroll.
  const current = cards[nearest]
  const step = (dir: -1 | 1) => settle(clamp(active + dir))

  return (
    <div>
      <div ref={hero}>
        <ProfileHero />
      </div>

      <div data-shelf className={measured ? '' : 'invisible'}>
      <section aria-label="Sections" className="pb-8">
        <div
          ref={stage}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          className="relative mx-auto cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
          style={{ height: h + 64 }}
        >
          <ul className="absolute inset-x-0 top-4">
            {cards.map((card, i) => {
              const front = i === active
              return (
                <li
                  key={card.id}
                  ref={(el) => {
                    items.current[i] = el
                  }}
                  className="absolute left-1/2 top-0 will-change-transform [backface-visibility:hidden] [contain:layout_style]"
                  style={{ width: w, ...firstPlace[i] }}
                >
                  {/* Every panel is a real link to its section; a click on a side panel turns it to the front instead. */}
                  <Link
                    to={`/${card.id}/`}
                    tabIndex={front ? 0 : -1}
                    onClick={(e) => {
                      if (!front) {
                        e.preventDefault()
                        onActive(i)
                      }
                    }}
                    aria-keyshortcuts={String(i + 1)}
                    className={`relative block w-full rounded-[16px] text-left ${front ? 'hover:[&>.panel]:-translate-y-1' : ''}`}
                    style={{ height: h }}
                    draggable={false}
                  >
                    <Cover card={card} index={i} shape={wide ? 'wide' : 'tall'} still={i !== active} />
                    <span
                      aria-hidden
                      ref={(el) => {
                        shades.current[i] = el
                      }}
                      className="pointer-events-none absolute inset-0 rounded-[16px] bg-black opacity-0 will-change-[opacity]"
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Hint and button sit just under the front panel: on wide screens lined up with its edges, on phones stacked and centered. */}
        <div
          className={`relative z-10 mx-auto -mt-7 flex max-w-full gap-3 ${wide ? 'items-center justify-between' : 'flex-col items-center'}`}
          style={{ width: w }}
        >
          {/* Previous and next keys, so the panels never need a drag or swipe. */}
          <div className="js-only flex items-center gap-2">
            <StepKey dir={-1} label="Previous section" disabled={active === 0} onClick={() => step(-1)} />
            <StepKey dir={1} label="Next section" disabled={active === last} onClick={() => step(1)} />
            <p
              aria-hidden
              className={`ml-1 whitespace-nowrap text-[12px] text-zinc-600 transition-opacity duration-500 ${browsed ? 'opacity-0' : 'opacity-100'}`}
            >
              Drag or swipe to browse
            </p>
          </div>

          <Link
            to={`/${current.id}/`}
            className={`hit btn-ink inline-flex h-8 shrink-0 items-center rounded-[6px] px-4 text-[13px] font-medium lg:h-10 lg:px-5 lg:text-[15px] ${wide ? 'ml-auto' : ''}`}
          >
            Open {current.label}
          </Link>
        </div>
      </section>

      <PhoneBio />
      </div>
    </div>
  )
}

function StepKey({ dir, label, disabled, onClick }: { dir: -1 | 1; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="hit key inline-flex size-8 items-center justify-center rounded-full disabled:opacity-40 lg:size-9"
    >
      <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
        <path d={dir < 0 ? 'M6.5 1.5 3 5l3.5 3.5' : 'M3.5 1.5 7 5 3.5 8.5'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
