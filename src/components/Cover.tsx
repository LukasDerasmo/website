import { memo, type CSSProperties, type ReactNode } from 'react'
import trackerBadge from '../assets/adversary-tracker-badge.webp'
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

/** Three flat neutrals and one lime, deepened on light panels so the number stays readable. */
const ink: Look = { bg: '#1c1b19', ink: '#f6f4f0', num: '#a3e635', accent: '#a3e635', line: 'rgba(246, 244, 240, 0.42)' }
const paper: Look = { bg: '#f6f4f0', ink: '#1c1b19', num: '#4d7c0f', accent: '#5b9a0c', line: 'rgba(28, 27, 25, 0.38)' }
const stone: Look = { bg: '#cfcac1', ink: '#1c1b19', num: '#3f6212', accent: '#4d7c0f', line: 'rgba(28, 27, 25, 0.42)' }
const looks: Record<string, Look> = { research: ink, intelligence: stone, writing: paper, upcoming: paper, organizations: stone, education: paper, toolkit: stone, contact: ink }

/** The still part of a drawing: a full-size SVG on a shared 300 x 300 grid. */
function Layer({ className = '', style, viewBox = '0 0 300 300', children }: { className?: string; style?: CSSProperties; viewBox?: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} aria-hidden className={`m-layer ${className}`} style={style} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

/**
 * A moving part: a small SVG centered on grid point (x, y), `size` grid units across (or w by h), where one grid unit is 1/3 cqw.
 * The animation runs on a plain HTML wrapper, not the SVG: Chrome only hands animations to the GPU for HTML elements,
 * so an animated <svg> would tick on the main thread every frame.
 */
function Mark({ x = 0, y = 0, size, h = size, className, children }: { x?: number; y?: number; size: number; h?: number; className: string; children: ReactNode }) {
  const u = (n: number) => `${(n / 3).toFixed(3)}cqw`
  return (
    <span aria-hidden className={`m-mark ${className}`} style={{ left: u(x - size / 2), top: u(y - h / 2), width: u(size), height: u(h) }}>
      <svg viewBox={`${-size / 2} ${-h / 2} ${size} ${h}`} className="block size-full overflow-visible">
        {children}
      </svg>
    </span>
  )
}

/** A full-size layer that fades in as one piece, on the same HTML wrapper as a Mark. */
function Reveal({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span aria-hidden className={`m-mark inset-0 ${className}`}>
      {children}
    </span>
  )
}

/** A lime dot whose keyframes move it around the grid. */
const Dot = ({ className }: { className: string }) => (
  <Mark size={12} className={className}>
    <circle r="6" fill="var(--m-accent)" />
  </Mark>
)

type Pt = [number, number]


/** Hairline edges ("a-b") and small round nodes: the one drawing style every panel shares. */
function Graph({ nodes, edges, ring = [] }: { nodes: Record<string, Pt>; edges: string[]; ring?: string[] }) {
  return (
    <Layer className="text-[var(--m-line)]">
      {edges.map((e) => e.split('-')).map(([p, q]) => (
        <line key={p + q} x1={nodes[p][0]} y1={nodes[p][1]} x2={nodes[q][0]} y2={nodes[q][1]} />
      ))}
      {Object.entries(nodes).map(([k, [x, y]]) => (
        <circle key={k} cx={x} cy={y} r={ring.includes(k) ? 9 : 5} fill="var(--m-bg)" stroke={ring.includes(k) ? 'var(--m-accent)' : 'currentColor'} />
      ))}
    </Layer>
  )
}

/**
 * The lit copy of a traced path: each edge stops at the rim of its two circles, so no line runs through a hollow node,
 * and every node on the path gets a lime rim.
 */
function LitPath({ nodes, edges, end }: { nodes: Record<string, Pt>; edges: string[]; end: string }) {
  const r = (k: string) => (k === end ? 9 : 5)
  const on = [...new Set(edges.flatMap((e) => e.split('-')))].filter((k) => k !== end)
  return (
    <Layer className="text-[var(--m-accent)]" style={{ strokeWidth: 1.75 }}>
      {edges.map((e) => e.split('-')).map(([p, q]) => {
        const [x1, y1] = nodes[p]
        const [x2, y2] = nodes[q]
        const len = Math.hypot(x2 - x1, y2 - y1)
        const ux = (x2 - x1) / len
        const uy = (y2 - y1) / len
        return <line key={p + q} x1={x1 + ux * r(p)} y1={y1 + uy * r(p)} x2={x2 - ux * r(q)} y2={y2 - uy * r(q)} />
      })}
      {on.map((k) => (
        <circle key={k} cx={nodes[k][0]} cy={nodes[k][1]} r="5" fill="var(--m-bg)" />
      ))}
      <circle cx={nodes[end][0]} cy={nodes[end][1]} r="4.5" fill="var(--m-accent)" stroke="none" />
    </Layer>
  )
}

/**
 * Research: the Solv Protocol exploit's proceeds, traced from the exploit wallet across 8 wallets into Tornado Cash.
 * The money splits as it goes, four streams arrive at the mixer, and the traced path lights up.
 */
const solv: Record<string, Pt> = {
  w1: [30, 150], w2: [80, 150], w3: [130, 100], w4: [130, 200],
  w5: [185, 60], w6: [185, 125], w7: [185, 175], w8: [185, 240], tc: [258, 150],
}
const solvEdges = ['w1-w2', 'w2-w3', 'w2-w4', 'w3-w5', 'w3-w6', 'w4-w7', 'w4-w8', 'w5-tc', 'w6-tc', 'w7-tc', 'w8-tc']

function SolvTrace() {
  return (
    <>
      <Graph nodes={solv} edges={solvEdges} ring={['tc']} />
      <Reveal className="m-solv-lit">
        <LitPath nodes={solv} edges={solvEdges} end="tc" />
      </Reveal>
      {[1, 2, 3, 4].map((n) => (
        <Dot key={n} className={`m-solv m-solv-${n}`} />
      ))}
    </>
  )
}

function Tracker({ iconOnly = false }: { iconOnly?: boolean } = {}) {
  if (!iconOnly) {
    return (
      <img
        src={trackerBadge}
        alt=""
        width="768"
        height="768"
        draggable={false}
        className="tracker-badge absolute inset-[18%] w-[64%] rounded-[2cqw]"
      />
    )
  }
  return (
    <Layer className="tracker-mark" viewBox="54 54 192 192">
      <rect x="54" y="54" width="192" height="192" rx="6" fill={ink.bg} stroke="none" />
      {/* The A's crossbar doubles as the top of the T. */}
      <g stroke={ink.accent} strokeWidth="8">
        <path d="M94 196 150 99 206 196" strokeLinecap="square" />
        <path d="M117 156h66 M150 156v44" strokeLinecap="butt" />
      </g>
    </Layer>
  )
}

/** Writing: a page of text, with one line highlighted. */
function Page() {
  const lines: [number, number][] = [[85, 205], [110, 190], [135, 205], [160, 170], [185, 205], [210, 185]]
  return (
    <>
      <Layer className="text-[var(--m-line)]">
        <rect x="75" y="45" width="150" height="210" rx="6" fill="var(--m-bg)" />
        {lines.map(([y, end]) => (
          <line key={y} x1="95" y1={y} x2={end} y2={y} />
        ))}
      </Layer>
      <Mark x={150} y={135} size={110} h={9} className="m-highlight">
        <rect x="-55" y="-4.5" width="110" height="9" rx="2" fill="var(--m-accent)" opacity="0.85" />
      </Mark>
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
        <Mark key={r} x={x(2) + 9} y={y(r) + 9} size={18} className={`m-fill m-fill-${r}`}>
          <rect x="-9" y="-9" width="18" height="18" rx="2" fill="var(--m-accent)" />
        </Mark>
      ))}
    </>
  )
}

/** Toolkit: five faders, one per skill group; two of them drift. */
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
        <Mark key={y} y={y} size={16} className={`m-fader m-fader-${i} text-[var(--m-line)]`}>
          <circle r="7" fill={i === 2 ? 'var(--m-accent)' : 'var(--m-bg)'} stroke={i === 2 ? 'none' : 'currentColor'} strokeWidth="1.25" />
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
  research: SolvTrace,
  intelligence: Tracker,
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

/**
 * A flat album panel for one card: number, a small drawing and the title, each in its own zone.
 * The drawing plays once when the panel comes to the front (or a section opens), then rests on its last frame.
 */
export const Cover = memo(function Cover({ card, index, shape = 'tall', still = false }: CoverProps) {
  const look = looks[card.id]
  const Drawing = drawings[card.id]
  const sm = shape === 'sm'
  const wide = shape === 'wide'
  const trackerIcon = sm && card.id === 'intelligence'
  return (
    <div
      data-still={still || undefined}
      data-sm={sm || undefined}
      className={`panel relative w-full [container-type:size] ${sm ? 'aspect-square rounded-[8px]' : 'h-full rounded-[16px]'}`}
      style={
        {
          background: trackerIcon ? 'transparent' : look.bg,
          color: look.ink,
          '--m-bg': look.bg,
          '--m-accent': look.accent,
          '--m-line': look.line,
        } as CSSProperties
      }
    >
      <div
        className={`motif absolute aspect-square ${
          sm ? (trackerIcon ? 'inset-0' : 'inset-[8%]') : wide ? 'right-[3cqw] top-[3cqw] w-[min(100cqh-18cqw,66cqw)]' : 'left-1/2 top-[10cqw] w-[min(100cqh-30cqw,84cqw)] -translate-x-1/2'
        }`}
      >
        {trackerIcon ? <Tracker iconOnly /> : <Drawing />}
      </div>

      {!sm && (
        <>
          <span aria-hidden className="absolute left-[5cqw] top-[5cqw] text-[max(12px,3cqw)] font-semibold leading-none tnum" style={{ color: look.num }}>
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
