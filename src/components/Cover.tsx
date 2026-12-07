import { memo, type CSSProperties, type ReactNode } from 'react'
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
const looks: Record<string, Look> = { projects: ink, upcoming: paper, organizations: stone, education: paper, toolkit: stone, contact: ink }

/** The still part of a drawing: a full-size SVG on a shared 300 x 300 grid. */
function Layer({ className = '', style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 300" aria-hidden className={`m-layer ${className}`} style={style} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

/**
 * A moving part: a small SVG centered on grid point (x, y), sized in units of the drawing box (one grid unit is 1/3 cqw).
 * The animation runs on a plain HTML wrapper, not the SVG: Chrome only hands animations to the GPU for HTML elements,
 * so an animated <svg> would tick on the main thread every frame.
 */
function Mark({ x = 0, y = 0, size, className, children }: { x?: number; y?: number; size: number; className: string; children: ReactNode }) {
  const u = (n: number) => `${(n / 3).toFixed(3)}cqw`
  return (
    <span aria-hidden className={`m-mark ${className}`} style={{ left: u(x - size / 2), top: u(y - size / 2), width: u(size), height: u(size) }}>
      <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} className="block size-full overflow-visible">
        {children}
      </svg>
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

/** Projects: money hopping wallet to wallet through a small transaction graph. */
function Trace() {
  const nodes: Record<string, Pt> = {
    a: [40, 160], b: [95, 95], c: [150, 140], d: [205, 80], e: [260, 130], f: [95, 215], g: [165, 225], h: [225, 195],
  }
  return (
    <>
      <Graph nodes={nodes} edges={['a-b', 'a-f', 'b-c', 'b-d', 'c-d', 'c-g', 'f-g', 'g-h', 'd-e', 'h-e']} ring={['e']} />
      <Dot className="m-trace" />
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
  projects: Trace,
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
  /** A panel turned to the side: its drawing holds still and its title, which would only show cut off, fades out. */
  still?: boolean
}

/** A flat album panel for one card: number, a small moving drawing and the title, each in its own zone. */
export const Cover = memo(function Cover({ card, index, shape = 'tall', still = false }: CoverProps) {
  const look = looks[card.id]
  const Drawing = drawings[card.id]
  const sm = shape === 'sm'
  const wide = shape === 'wide'
  return (
    <div
      data-still={still || sm || undefined}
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
          <span className="absolute left-[5cqw] top-[5cqw] text-[max(12px,3cqw)] font-semibold leading-none tnum" style={{ color: look.num }}>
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
