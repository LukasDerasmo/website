import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { cards } from '../library'
import { Cover } from './Cover'
import { ProfileHero } from './Sidebar'

interface Props {
  active: number
  onActive: (i: number) => void
  onOpen: (id: string) => void
}

const last = cards.length - 1
const clamp = (i: number) => Math.max(0, Math.min(last, i))
/** Lets a drag pull a little past either end before snapping back. */
const soft = (p: number) => Math.max(-0.35, Math.min(last + 0.35, p))

/**
 * Places one cover by its (fractional) distance from the front, writing straight to the element.
 * Each cover carries its own perspective, so stacking follows z-index and clicks land on what you see.
 * Only transform, z-index and opacity change, so the GPU moves pre-drawn covers instead of repainting them.
 */
function set(el: HTMLElement, prop: 'zIndex' | 'opacity' | 'pointerEvents' | 'transition', value: string) {
  if (el.style[prop] !== value) el.style[prop] = value
}

/** Compositor-run glide: once a cover is given its destination, the GPU animates it, so a busy CPU can't stutter it. */
const GLIDE_EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
const GLIDE = `transform 460ms ${GLIDE_EASE}, opacity 300ms ease`
const SHADE_GLIDE = `opacity 460ms ${GLIDE_EASE}`

function place(li: HTMLElement, shade: HTMLElement | null, d: number, w: number, animate: boolean) {
  set(li, 'transition', animate ? GLIDE : 'none')
  if (shade) set(shade, 'transition', animate ? SHADE_GLIDE : 'none')
  const ad = Math.abs(d)
  const side = Math.sign(d)
  const t = Math.min(ad, 1)
  const x = side * (t * w * 0.62 + Math.max(ad - 1, 0) * w * 0.3)
  const z = -w * 0.55 * t
  const r = -side * 62 * t
  li.style.transform = `translateX(${x - w / 2}px) perspective(1100px) translateZ(${z}px) rotateY(${r}deg)`
  // Only touch the rest when it actually changes; rewriting the same value still costs a style pass.
  set(li, 'zIndex', String(100 - Math.round(ad * 10)))
  set(li, 'opacity', ad > 4.2 ? '0' : '1')
  set(li, 'pointerEvents', ad > 3.5 ? 'none' : '')
  // Side covers dim with a dark overlay rather than a filter, which would force a repaint every frame.
  if (shade) set(shade, 'opacity', (0.12 * t).toFixed(3))
}

/** Home view: name block, then every section as a cover in a 3D carousel with a reflective floor. */
export function Shelf({ active, onActive, onOpen }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(240)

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
    const glide = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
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

  // Cover size follows the pane width.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(Math.min(260, Math.max(150, e.contentRect.width * 0.36)))))
    ro.observe(el)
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
      paint(soft(posRef.current + delta / (w * 0.55)), false)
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
    d.v = d.v * 0.6 + (-(e.clientX - d.lastX) / (w * 0.55) / step) * 0.4
    d.lastX = e.clientX
    d.lastT = now
    paint(soft(d.start - dx / (w * 0.55)), false)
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

  return (
    <div>
      <ProfileHero />

      <section aria-label="Sections" className="pb-10">
        <div
          ref={stage}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          className="relative mx-auto cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
          style={{ height: w * 1.5 }}
        >
          <ul className="absolute inset-x-0 top-6">
            {cards.map((card, i) => {
              const front = i === active
              return (
                <li
                  key={card.id}
                  ref={(el) => {
                    items.current[i] = el
                  }}
                  className="absolute left-1/2 top-0 will-change-transform [backface-visibility:hidden] [contain:layout_style]"
                  style={{ width: w }}
                >
                  <button
                    type="button"
                    tabIndex={front ? 0 : -1}
                    onClick={() => (front ? onOpen(card.id) : onActive(i))}
                    aria-label={front ? `Open ${card.label}` : `Show ${card.label}`}
                    aria-keyshortcuts={String(i + 1)}
                    className="relative block w-full rounded-[8px]"
                    draggable={false}
                  >
                    <Cover card={card} index={i} />
                    <span
                      aria-hidden
                      ref={(el) => {
                        shades.current[i] = el
                      }}
                      className="pointer-events-none absolute inset-0 rounded-[8px] bg-black opacity-0 will-change-[opacity]"
                    />
                  </button>

                  {/* Mirror image on the floor, faded into the floor color. */}
                  <div aria-hidden className="pointer-events-none relative mt-[3px] overflow-hidden rounded-[8px]">
                    <div className="-scale-y-100">
                      <Cover card={card} index={i} plain />
                    </div>
                    <div className="reflection-fade absolute inset-0" />
                  </div>
                </li>
              )
            })}
          </ul>
          <div aria-hidden className="floor-fade pointer-events-none absolute inset-x-0 bottom-0 z-[200] h-[22%]" />
        </div>

        <div className="mx-auto mt-2 flex max-w-[560px] flex-col items-center px-5 text-center">
          <p className="letterpress text-[20px] font-bold tracking-[-0.02em] text-zinc-900">{current.label}</p>
          <p className="text-[13px] text-zinc-500">{current.subtitle}</p>

          <p
            aria-hidden
            className={`mt-3 flex items-center gap-2 text-[12px] text-zinc-400 transition-opacity duration-500 ${browsed ? 'opacity-0' : 'opacity-100'}`}
          >
            <svg viewBox="0 0 10 10" className="size-2"><path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Drag or swipe to browse
            <svg viewBox="0 0 10 10" className="size-2"><path d="M3.5 1.5 7 5 3.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </p>

          <button type="button" onClick={() => onOpen(current.id)} className="key-dark mt-3 inline-flex h-8 items-center rounded-[6px] px-4 text-[13px] font-medium">
            Open {current.label}
          </button>
        </div>
      </section>
    </div>
  )
}
