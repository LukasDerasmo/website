import { memo } from 'react'
import type { Card } from '../library'
import { pad2 } from './primitives'

interface Look {
  bg: string
  ink: string
  sub: string
  num: string
  /** Color the cover casts on the floor, as r, g, b. */
  floor: string
}

/** One plate color per card, so the shelf reads like a row of records. */
const looks: Record<string, Look> = {
  upcoming: { bg: 'linear-gradient(160deg, #52525b 0%, #27272a 55%, #18181b 100%)', ink: '#fafafa', sub: 'rgba(250,250,250,0.6)', num: '#f2701e', floor: '39, 39, 42' },
  investigations: { bg: 'linear-gradient(160deg, #f4ece0 0%, #e4d6c1 60%, #d3c2a8 100%)', ink: '#27272a', sub: 'rgba(39,39,42,0.6)', num: '#b4470c', floor: '211, 194, 168' },
  research: { bg: 'linear-gradient(160deg, #dde3e9 0%, #bfc8d2 60%, #a9b4c0 100%)', ink: '#1f2933', sub: 'rgba(31,41,51,0.6)', num: '#b4470c', floor: '169, 180, 192' },
  organizations: { bg: 'linear-gradient(160deg, #e6e9de 0%, #cbd1bd 60%, #b6bea4 100%)', ink: '#26291f', sub: 'rgba(38,41,31,0.6)', num: '#b4470c', floor: '182, 190, 164' },
  education: { bg: 'linear-gradient(160deg, #fdfbf6 0%, #efe9dc 60%, #e2dac8 100%)', ink: '#27272a', sub: 'rgba(39,39,42,0.6)', num: '#b4470c', floor: '226, 218, 200' },
  toolkit: { bg: 'linear-gradient(160deg, #eeeef0 0%, #d4d4d8 60%, #bdbdc3 100%)', ink: '#27272a', sub: 'rgba(39,39,42,0.6)', num: '#b4470c', floor: '189, 189, 195' },
  contact: { bg: 'linear-gradient(160deg, #3b4a63 0%, #22304a 55%, #141d31 100%)', ink: '#f8fafc', sub: 'rgba(248,250,252,0.6)', num: '#f2701e', floor: '20, 29, 49' },
}

/** Line icons drawn for this site, one per card. */
const icons: Record<string, string> = {
  upcoming: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5zM4 10h16M8.5 3v4M15.5 3v4M8 14h3',
  investigations: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.2 15.2 20.5 20.5M8 10.5h5M10.5 8v5',
  research: 'M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v4h4M9 12h6M9 16h6',
  organizations: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c.8-2.6 2.9-4 5.5-4s4.7 1.4 5.5 4M12.5 15.4c.9-.3 1.9-.4 3-.4 2.6 0 4.7 1.4 5.5 4',
  education: 'M3 9l9-5 9 5M5 9.5V18M9.7 9.5V18M14.3 9.5V18M19 9.5V18M3 20h18',
  toolkit: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
  contact: 'M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3.5 7.5 12 13l8.5-5.5',
}

export function CoverIcon({ id, className = '' }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[id]} />
    </svg>
  )
}

interface CoverProps {
  card: Card
  index: number
  /** Only changes the type scale. */
  size?: 'lg' | 'sm'
}

/** Square cover art for a card. */
export const Cover = memo(function Cover({ card, index, size = 'lg' }: CoverProps) {
  const look = looks[card.id]
  const lg = size === 'lg'
  return (
    <div
      className="cover @container relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[8px]"
      style={{ background: look.bg, color: look.ink }}
    >
      <div className={`flex items-start justify-between gap-3 ${lg ? 'p-4' : 'p-3'}`}>
        <span className={`shrink-0 font-semibold leading-tight tnum ${lg ? 'text-[13px]' : 'text-[11px]'}`} style={{ color: look.num }}>
          {pad2(index + 1)}
        </span>
        {/* The small album-view cover sits next to the same text, so it skips the subtitle. */}
        {lg && (
          <span className="min-w-0 text-right text-[11px] leading-tight" style={{ color: look.sub }}>
            {card.subtitle}
          </span>
        )}
      </div>
      {/* Its own clipped box: iOS Safari stops honoring overflow + rounded corners while a cover moves in 3D, and the icon would spill out. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px] [clip-path:inset(0_round_8px)]">
        <CoverIcon id={card.id} className={`absolute opacity-[0.16] ${lg ? '-bottom-4 -right-4 size-[62%]' : '-bottom-3 -right-3 size-[62%]'}`} />
      </span>
      <p className={`relative text-[10.5cqw] font-bold leading-[0.95] tracking-[-0.04em] ${lg ? 'p-4' : 'p-3'}`}>{card.label}</p>
    </div>
  )
})

/**
 * The cover's reflection on the floor: one element painting a soft fade of the cover's color.
 * A single layer can't be reordered mid-swipe the way a mirrored copy plus a fade overlay was on iOS Safari.
 */
export const Reflection = memo(function Reflection({ card }: { card: Card }) {
  const c = looks[card.id].floor
  return (
    <div
      aria-hidden
      className="pointer-events-none mt-[3px] aspect-[2/1] w-full rounded-t-[8px]"
      style={{ background: `linear-gradient(180deg, rgba(${c}, 0.3) 0%, rgba(${c}, 0.12) 28%, rgba(${c}, 0) 72%)` }}
    />
  )
})
