import type { ReactNode } from 'react'
import { education, honors, memberships, toolkit, type Entry } from '../data'
import type { Card } from '../library'
import { ContactRows } from './Contact'
import { Cover } from './Cover'
import { Tag, pad2 } from './primitives'

interface Props {
  card: Card
  index: number
  open: Set<string>
  selected: number
  onToggle: (id: string) => void
  onBack: () => void
}

const stripe = (i: number) => (i % 2 ? 'bg-white/35' : '')

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className={`mt-[6px] size-2.5 text-zinc-500 transition-transform duration-100 ${open ? 'rotate-180' : ''}`}>
      <path d="M1.5 3.2 5 6.8l3.5-3.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ColumnHeads({ cols, template }: { cols: string[]; template: string }) {
  return (
    <div className={`bevel-strip grid gap-3 px-5 py-2 text-[11px] font-medium text-zinc-500 ${template}`} aria-hidden>
      {cols.map((c, i) => (
        <span key={i} className={i === cols.length - 1 && c ? 'text-right' : ''}>
          {c}
        </span>
      ))}
    </div>
  )
}

function SubHead({ children }: { children: string }) {
  return <div className="bevel-strip groove px-5 py-2 text-[11px] font-medium text-zinc-500">{children}</div>
}

/** Plain numbered rows: a title and an optional note on the right. */
function PlainRows({ rows }: { rows: { title: string; note?: string }[] }) {
  return (
    <ol>
      {rows.map((r, i) => (
        <li key={r.title} className={`grid grid-cols-[28px_1fr_auto] items-baseline gap-3 px-5 py-3 ${i > 0 ? 'groove' : ''} ${stripe(i)}`}>
          <span className="text-[13px] text-zinc-400 tnum">{pad2(i + 1)}</span>
          <span className="letterpress min-w-0 text-[15px] font-medium text-zinc-900">{r.title}</span>
          <span className="text-[12px] text-zinc-500">{r.note}</span>
        </li>
      ))}
    </ol>
  )
}

interface TrackProps {
  id: string
  index: number
  title: string
  sub: string
  meta: string
  open: boolean
  selected: boolean
  onToggle: (id: string) => void
  children: ReactNode
}

/** One expandable row in a track list. */
function Track({ id, index, title, sub, meta, open, selected, onToggle, children }: TrackProps) {
  const panelId = `track-${id}`
  return (
    <li
      data-track-idx={index}
      className={`${index > 0 ? 'groove' : ''} ${selected ? 'bg-white/70 shadow-[inset_3px_0_0_var(--color-accent)]' : stripe(index)}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className="group grid w-full grid-cols-[28px_1fr_14px] items-start gap-3 px-5 py-3.5 text-left hover:bg-white/50 md:grid-cols-[28px_1fr_auto_14px]"
      >
        <span className={`pt-[2px] text-[13px] tnum ${open || selected ? 'font-semibold text-accent' : 'text-zinc-400'}`}>{pad2(index + 1)}</span>
        <span className="min-w-0">
          <span className="letterpress block text-[16px] font-bold leading-snug tracking-[-0.015em] text-zinc-900">{title}</span>
          <span className="block text-[13px] leading-snug text-zinc-600">{sub}</span>
          <span className="mt-0.5 block text-[12px] text-zinc-500 tnum md:hidden">{meta}</span>
        </span>
        <span className="hidden pt-[3px] text-right text-[12px] text-zinc-500 tnum md:block">{meta}</span>
        <Chevron open={open} />
      </button>
      {open && (
        <div id={panelId} role="region" aria-label={title} className="px-5 pb-5 md:pl-[60px]">
          {children}
        </div>
      )}
    </li>
  )
}

function Writeup({ entry }: { entry: Entry }) {
  return (
    <div className="readout px-5 py-4">
      <div className="max-w-[72ch] space-y-3 text-[15px] leading-[1.65] text-zinc-800">
        {entry.writeup.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {entry.figures.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Key figures">
          {entry.figures.map((t) => (
            <Tag key={t.k} tag={t} />
          ))}
        </ul>
      )}
    </div>
  )
}

function TrackList({ card, open, selected, onToggle }: Omit<Props, 'index' | 'onBack'>) {
  switch (card.kind) {
    case 'entries':
      return (
        <>
          <ColumnHeads cols={['#', 'Title', 'Dates', '']} template="grid-cols-[28px_1fr_14px] md:grid-cols-[28px_1fr_auto_14px]" />
          <ol>
            {card.section!.entries.map((e, i) => (
              <Track
                key={e.id}
                id={e.id}
                index={i}
                title={e.org}
                sub={e.role}
                meta={[e.place, e.dates].filter(Boolean).join(' · ')}
                open={open.has(e.id)}
                selected={selected === i}
                onToggle={onToggle}
              >
                <Writeup entry={e} />
              </Track>
            ))}
          </ol>
          {card.id === 'organizations' && (
            <>
              <SubHead>Memberships</SubHead>
              <PlainRows rows={memberships.map((m) => ({ title: m.org, note: m.school }))} />
            </>
          )}
        </>
      )

    case 'education':
      return (
        <>
          <ColumnHeads cols={['#', 'School', 'Dates', '']} template="grid-cols-[28px_1fr_14px] md:grid-cols-[28px_1fr_auto_14px]" />
          <ol>
            {education.map((e, i) => (
              <Track
                key={e.school}
                id={e.school}
                index={i}
                title={e.school}
                sub={e.program}
                meta={`${e.place} · ${e.dates}`}
                open={open.has(e.school)}
                selected={selected === i}
                onToggle={onToggle}
              >
                <dl className="readout divide-y divide-zinc-200 px-5 py-1">
                  {e.rows.map((r) => (
                    <div key={r.k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[110px_1fr] sm:gap-3">
                      <dt className="caption pt-[3px]">{r.k}</dt>
                      <dd className={`text-[15px] text-zinc-800 ${r.k === 'GPA' ? 'tnum' : ''}`}>{r.v}</dd>
                    </div>
                  ))}
                </dl>
              </Track>
            ))}
          </ol>
          <SubHead>Honors</SubHead>
          <PlainRows rows={honors.map((h) => ({ title: h }))} />
        </>
      )

    case 'toolkit':
      return (
        <>
          <ColumnHeads cols={['#', 'Group', '']} template="grid-cols-[28px_1fr]" />
          <ol>
            {toolkit.map((s, i) => (
              <li key={s.k} className={`grid grid-cols-[28px_1fr] gap-3 px-5 py-3 ${i > 0 ? 'groove' : ''} ${stripe(i)}`}>
                <span className="pt-[2px] text-[13px] text-zinc-400 tnum">{pad2(i + 1)}</span>
                <span className="min-w-0">
                  <span className="letterpress block text-[15px] font-medium text-zinc-900">{s.k}</span>
                  <span className="block text-[14px] leading-relaxed text-zinc-700">{s.v}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )

    case 'contact':
      return <ContactRows />
  }
}

/** Album view: cover and title, a Back key, then the section's track list. */
export function Detail({ card, index, open, selected, onToggle, onBack }: Props) {
  return (
    <div>
      <div className="bevel-strip sticky top-0 z-10 flex h-10 items-center gap-3 px-4 lg:px-8">
        <button type="button" onClick={onBack} aria-keyshortcuts="Escape" className="key inline-flex h-7 items-center gap-1.5 rounded-[6px] pl-2 pr-3 text-[13px]">
          <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
            <path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Sections
        </button>
        <span className="letterpress truncate text-[13px] text-zinc-500">
          Sections <span className="text-zinc-400">/</span> <span className="text-zinc-900">{card.label}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 items-end gap-4 px-5 pb-6 pt-6 [&>:first-child]:w-[120px] sm:grid-cols-[168px_1fr] sm:gap-7 sm:[&>:first-child]:w-auto lg:px-8 lg:pt-8">
        <Cover card={card} index={index} size="sm" />
        <div className="min-w-0 pb-1">
          <p className="text-[12px] font-semibold text-accent tnum">Section {pad2(index + 1)}</p>
          <h1 className="letterpress mt-1 text-[32px] font-bold leading-none tracking-[-0.04em] text-zinc-900 [overflow-wrap:anywhere] sm:text-[44px]">{card.label}</h1>
          <p className="mt-2 text-[14px] text-zinc-500">{card.subtitle}</p>
        </div>
      </div>

      <div className="px-4 pb-10 lg:px-8">
        <div className="faceplate overflow-clip">
          <TrackList card={card} open={open} selected={selected} onToggle={onToggle} />
        </div>
      </div>
    </div>
  )
}
