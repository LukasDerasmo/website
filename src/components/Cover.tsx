import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Card } from '../library'
import { pad2 } from './primitives'

interface Look {
  bg: string
  ink: string
  /** The number, as text. */
  num: string
  /** The moving mark and ringed node in the drawing. */
  accent: string
  /** Hairlines in the drawing. */
  line: string
}

/** Three flat neutrals and one lime. The number is a muted lime that still clears 4.5:1 on its panel. */
const ink: Look = { bg: '#1c1b19', ink: '#f6f4f0', num: '#7aa92d', accent: '#a3e635', line: 'rgba(246, 244, 240, 0.42)' }
const paper: Look = { bg: '#f6f4f0', ink: '#1c1b19', num: '#4b7a0f', accent: '#5b9a0c', line: 'rgba(28, 27, 25, 0.38)' }
const stone: Look = { bg: '#cfcac1', ink: '#1c1b19', num: '#3d5d12', accent: '#4d7c0f', line: 'rgba(28, 27, 25, 0.42)' }
const looks: Record<string, Look> = { projects: ink, writing: stone, upcoming: paper, organizations: stone, education: paper, toolkit: stone, contact: ink }

/** The still part of a drawing: a full-size SVG on a shared 300 x 300 grid. */
function Layer({ className = '', style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 300" aria-hidden className={`m-layer ${className}`} style={style} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

/**
 * A moving part: a full-size transparent layer over the drawing, with its shape drawn at grid point (0, 0)
 * (or in place, for parts that only fade). Keyframes move the whole layer by percentages of its own size,
 * which equal grid units / 3, so the browser can run them on the compositor without restyling the page.
 */
function Mark({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 300" aria-hidden className={`m-mark ${className}`}>
      {children}
    </svg>
  )
}

/** A lime dot whose keyframes move it around the grid. */
const Dot = ({ className }: { className: string }) => (
  <Mark className={className}>
    <circle r="6" fill="var(--m-accent)" />
  </Mark>
)

type Pt = [number, number]

/** Hairline edges ("a-b", or "a~b" dashed) and small round nodes: the one drawing style every panel shares. */
function Graph({ nodes, edges, ring = [], children }: { nodes: Record<string, Pt>; edges: string[]; ring?: string[]; children?: ReactNode }) {
  return (
    <Layer className="text-[var(--m-line)]">
      {edges.map((e) => [e.includes('~'), ...e.split(/[-~]/)] as const).map(([dashed, p, q]) => (
        <line key={p + q} x1={nodes[p][0]} y1={nodes[p][1]} x2={nodes[q][0]} y2={nodes[q][1]} strokeDasharray={dashed ? '3 4' : undefined} />
      ))}
      {children}
      {Object.entries(nodes).map(([k, [x, y]]) => (
        <circle key={k} cx={x} cy={y} r={ring.includes(k) ? 9 : 5} fill="var(--m-bg)" stroke={ring.includes(k) ? 'var(--m-accent)' : 'currentColor'} />
      ))}
    </Layer>
  )
}

/**
 * Projects: the Solv Protocol laundering path. The exploit wallet splits the ETH between two laundering wallets
 * (both funded by one hub wallet, dashed). One tries RAILGUN, is turned away (the crossed box) and comes back;
 * then four depositing wallets carry it into Tornado Cash (the ringed node). Eight wallets in all.
 */
function Trace() {
  const nodes: Record<string, Pt> = {
    exploit: [40, 150],
    hub: [105, 150],
    l1: [105, 95],
    l2: [105, 205],
    d1: [180, 75],
    d2: [180, 125],
    d3: [180, 175],
    d4: [180, 225],
    tornado: [255, 150],
  }
  return (
    <>
      <Graph
        nodes={nodes}
        edges={['exploit-l1', 'exploit-l2', 'hub~l1', 'hub~l2', 'l1-d1', 'l1-d2', 'l2-d3', 'l2-d4', 'd1-tornado', 'd2-tornado', 'd3-tornado', 'd4-tornado']}
        ring={['tornado']}
      >
        {/* RAILGUN: a dashed detour to a box that refuses the deposit. */}
        <line x1="105" y1="95" x2="160" y2="36" strokeDasharray="3 4" />
        <rect x="157" y="22" width="16" height="16" rx="2" fill="var(--m-bg)" />
        <path d="M161 26l8 8M169 26l-8 8" />
      </Graph>
      {['a', 'b', 'c', 'd'].map((k) => (
        <Dot key={k} className={`m-solv m-solv-${k}`} />
      ))}
    </>
  )
}

/** Upcoming: "now" walking along a timeline toward three marked dates. */
function Timeline() {
  return (
    <>
      <Layer className="text-[var(--m-line)]">
        <line x1="30" y1="150" x2="270" y2="150" />
        {Array.from({ length: 13 }, (_, i) => 30 + i * 20).map((x) => (
          <line key={x} x1={x} y1="145" x2={x} y2="155" />
        ))}
        {[110, 170, 230].map((x) => (
          <circle key={x} cx={x} cy="150" r="9" fill="var(--m-bg)" />
        ))}
      </Layer>
      <Dot className="m-timeline" />
    </>
  )
}

/** Organizations: two groups, each a hub with its members, and something passing between them. */
function Groups() {
  const nodes: Record<string, Pt> = {
    h1: [105, 150], h2: [200, 150],
    a1: [55, 95], a2: [40, 170], a3: [85, 225], a4: [125, 80],
    b1: [245, 85], b2: [262, 165], b3: [220, 225], b4: [170, 230],
  }
  return (
    <>
      <Graph nodes={nodes} edges={['h1-h2', 'h1-a1', 'h1-a2', 'h1-a3', 'h1-a4', 'h2-b1', 'h2-b2', 'h2-b3', 'h2-b4']} />
      <Dot className="m-shuttle" />
    </>
  )
}

/** Education: eight semesters of four courses. Two are done; the current one fills in course by course. */
function Semesters() {
  const x = (c: number) => 36 + c * 30
  const y = (r: number) => 96 + r * 30
  const cells = Array.from({ length: 32 }, (_, i) => [i % 8, Math.floor(i / 8)] as const)
  return (
    <>
      <Layer className="text-[var(--m-line)]">
        {cells.map(([c, r]) => (
          <rect key={`${c}-${r}`} x={x(c)} y={y(r)} width="18" height="18" rx="2" fill={c < 2 ? 'currentColor' : 'none'} stroke={c < 2 ? 'none' : 'currentColor'} />
        ))}
      </Layer>
      {[0, 1, 2, 3].map((r) => (
        <Mark key={r} className={`m-fill m-fill-${r}`}>
          <rect x={x(2)} y={y(r)} width="18" height="18" rx="2" fill="var(--m-accent)" />
        </Mark>
      ))}
    </>
  )
}

/** Toolkit: five faders, one per skill group; two of them slide to a new setting. */
function Faders() {
  const rows = [70, 110, 150, 190, 230]
  return (
    <>
      <Layer className="text-[var(--m-line)]">
        {rows.map((y) => (
          <line key={y} x1="40" y1={y} x2="260" y2={y} />
        ))}
      </Layer>
      {rows.map((y, i) => (
        <Mark key={y} className={`m-fader m-fader-${i} text-[var(--m-line)]`}>
          <circle cy={y} r="7" fill={i === 2 ? 'var(--m-accent)' : 'var(--m-bg)'} stroke={i === 2 ? 'none' : 'currentColor'} strokeWidth="1.25" />
        </Mark>
      ))}
    </>
  )
}

/** Writing: a page whose lines are set one after another. */
function Page() {
  const lines: [number, number][] = [
    [110, 196],
    [138, 218],
    [162, 206],
    [186, 214],
    [210, 168],
  ]
  return (
    <>
      <Layer className="text-[var(--m-line)]">
        <rect x="70" y="40" width="160" height="220" rx="4" fill="var(--m-bg)" />
        <rect x="88" y="66" width="14" height="14" rx="2" fill="var(--m-accent)" stroke="none" />
        <line x1="112" y1="73" x2="200" y2="73" />
      </Layer>
      {lines.map(([y, x2], i) => (
        <Mark key={y} className={`m-line m-line-${i} text-[var(--m-line)]`}>
          <line x1="88" y1={y} x2={x2} y2={y} stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </Mark>
      ))}
    </>
  )
}

/** Contact: messages arriving from different places, one at a time, at the same inbox. */
function Message() {
  return (
    <>
      <Graph nodes={{ c: [55, 95], a: [45, 190], d: [110, 250], b: [235, 140] }} edges={['c-b', 'a-b', 'd-b']} ring={['b']} />
      <Dot className="m-send" />
    </>
  )
}

const drawings: Record<string, () => ReactNode> = {
  projects: Trace,
  writing: Page,
  upcoming: Timeline,
  organizations: Groups,
  education: Semesters,
  toolkit: Faders,
  contact: Message,
}

interface CoverProps {
  card: Card
  index: number
  /** wide (landscape) and tall (portrait) are home-screen panels; sm is the small cover beside a section's title. */
  shape?: 'tall' | 'wide' | 'sm'
  /** A panel turned to the side: its drawing rests on its last frame and its title, which would only show cut off, fades out. */
  still?: boolean
}

/** Pauses a drawing while it is scrolled out of view, so nothing runs where nobody can see it. */
function usePauseOffscreen(on: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!on || !el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-offscreen', !e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [on])
  return ref
}

/**
 * A flat album panel for one card: number, a small drawing and the title, each in its own zone.
 * The drawing plays once when the panel mounts (mount it again to replay it), then rests on its last frame.
 */
export const Cover = memo(function Cover({ card, index, shape = 'tall', still = false }: CoverProps) {
  const look = looks[card.id]
  const Drawing = drawings[card.id]
  const sm = shape === 'sm'
  const wide = shape === 'wide'
  const ref = usePauseOffscreen(!still)
  return (
    <div
      ref={ref}
      data-still={still || undefined}
      data-shape={shape}
      className={`panel relative w-full [container-type:size] ${sm ? 'aspect-square rounded-[8px]' : 'h-full rounded-[16px]'}`}
      style={
        {
          background: look.bg,
          color: look.ink,
          '--m-bg': look.bg,
          '--m-accent': look.accent,
          '--m-line': look.line,
        } as CSSProperties
      }
    >
      <div
        className={`motif absolute aspect-square ${
          sm ? 'inset-[8%]' : wide ? 'right-[3cqw] top-[3cqw] w-[min(100cqh-18cqw,66cqw)]' : 'left-1/2 top-[10cqw] w-[min(100cqh-30cqw,84cqw)] -translate-x-1/2'
        }`}
      >
        <Drawing />
      </div>

      {!sm && (
        <>
          <span aria-hidden className="absolute left-[5cqw] top-[5cqw] text-[max(12px,3cqw)] font-medium leading-none tnum" style={{ color: look.num }}>
            {pad2(index + 1)}
          </span>
          <p
            className={`absolute bottom-[5cqw] left-[5cqw] font-bold leading-[0.95] tracking-[-0.01em] transition-opacity duration-200 ${
              `right-[5cqw] ${wide ? 'text-[9cqw]' : 'text-[12cqw]'}`
            } ${still ? 'opacity-0' : ''}`}
          >
            {card.label}
          </p>
        </>
      )}
    </div>
  )
})
