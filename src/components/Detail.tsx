import type { ReactNode } from 'react'
import { education, honors, memberships, reports, toolkit, type Entry, type Table } from '../data'
import type { Card } from '../library'
import { ContactRows } from './Contact'
import { Cover } from './Cover'
import { BackBar, External } from './Link'
import { pad2 } from './primitives'
import { PostList } from './Writing'

interface Props {
  card: Card
  index: number
  open: Set<string>
  selected: number
  onToggle: (id: string) => void
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className={`mt-[6px] size-2.5 text-zinc-500 transition-transform duration-100 ${open ? 'rotate-180' : ''}`}>
      <path d="M1.5 3.2 5 6.8l3.5-3.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SubHead({ children }: { children: string }) {
  return <div className="bevel-strip groove px-5 py-2 text-[11px] font-medium text-zinc-500">{children}</div>
}

/** Plain numbered rows: a title (a link when it has an address) and an optional note on the right. */
function PlainRows({ rows }: { rows: { title: string; note?: string; href?: string }[] }) {
  return (
    <ol>
      {rows.map((r, i) => (
        <li key={r.title} className={`grid grid-cols-[28px_1fr_auto] items-baseline gap-3 px-5 py-3 ${i > 0 ? 'groove' : ''}`}>
          <span aria-hidden className="text-[13px] text-num tnum">{pad2(i + 1)}</span>
          <span className="letterpress min-w-0 text-[15px] font-medium text-zinc-900">
            {r.href ? (
              <External href={r.href} className="hit underline decoration-zinc-400 underline-offset-[3px] hover:decoration-zinc-900">
                {r.title}
              </External>
            ) : (
              r.title
            )}
          </span>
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
      className={`${index > 0 ? 'groove' : ''} ${selected ? 'bg-white/70' : ''}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className="group grid w-full grid-cols-[28px_1fr_14px] items-start gap-3 px-5 py-3.5 text-left hover:bg-white/50 md:grid-cols-[28px_1fr_auto_14px]"
      >
        <span aria-hidden className={`pt-[2px] text-[13px] tnum ${open || selected ? 'text-accent' : 'text-num'}`}>{pad2(index + 1)}</span>
        <span className="min-w-0">
          <span className="letterpress block text-[16px] font-bold leading-snug text-zinc-900">{title}</span>
          <span className="block text-[13px] leading-snug text-zinc-600">{sub}</span>
          <span className="mt-0.5 block text-[12px] text-zinc-500 tnum md:hidden">{meta}</span>
        </span>
        <span className="hidden pt-[3px] text-right text-[12px] text-zinc-500 tnum md:block">{meta}</span>
        <Chevron open={open} />
      </button>
      {/* Always in the page, so the text is there for search engines and with JavaScript off; hidden until opened. */}
      <div id={panelId} role="region" aria-label={title} className={`row-in px-5 pb-5 md:pl-[60px] ${open ? '' : 'track-closed'}`}>
        {children}
      </div>
    </li>
  )
}

/** Numbers side by side. On a phone each row stacks instead, with the column names repeated. */
function DataTable({ table }: { table: Table }) {
  const [, ...cols] = table.head
  return (
    <>
      <dl className="divide-y divide-zinc-200 border-y border-zinc-300 text-[14px] leading-snug sm:hidden">
        {table.rows.map(([first, ...rest]) => (
          <div key={first} className="py-2.5">
            <dt className="text-zinc-700">{first}</dt>
            {rest.map((v, i) => (
              <dd key={i} className="mt-1 grid grid-cols-[minmax(0,9rem)_1fr] gap-3">
                <span className="caption pt-[2px]">{cols[i]}</span>
                <span className={`tnum ${i === 0 ? 'font-medium text-zinc-900' : 'text-zinc-700'}`}>{v}</span>
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <DesktopTable table={table} />
    </>
  )
}

function DesktopTable({ table }: { table: Table }) {
  return (
    <div className="relative -mx-1 hidden py-1 sm:block">
      <table className="w-full border-collapse text-left text-[13.5px] leading-snug">
        <caption className="sr-only">{table.caption}</caption>
        <thead>
          <tr className="border-b border-zinc-300">
            {table.head.map((h) => (
              <th key={h} scope="col" className="caption px-1 pb-2 pr-3 align-bottom font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map(([first, ...rest]) => (
            <tr key={first} className="border-b border-zinc-200 last:border-0">
              <th scope="row" className="px-1 py-2 pr-3 align-top font-normal text-zinc-700">
                {first}
              </th>
              {rest.map((v, i) => (
                <td key={i} className={`px-1 py-2 pr-3 align-top tnum ${i === 0 ? 'font-medium text-zinc-900' : 'text-zinc-700'}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Writeup({ entry }: { entry: Entry }) {
  return (
    <div className="readout max-w-[calc(72ch+2.5rem)] px-5 py-4">
      <div className="max-w-[72ch] space-y-3 text-[15px] leading-[1.65] text-zinc-800">
        {entry.writeup.map((p, i) => (typeof p === 'string' ? <p key={i}>{p}</p> : <DataTable key={i} table={p} />))}
        {entry.links && (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
            {entry.links.map((l) => (
              <li key={l.href}>
                <External href={l.href} className="hit inline-block font-medium text-zinc-900 underline decoration-zinc-400 underline-offset-[3px] hover:decoration-zinc-900">
                  {l.label}
                </External>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function TrackList({ card, open, selected, onToggle }: Omit<Props, 'index'>) {
  switch (card.kind) {
    case 'writing':
      return <PostList />

    case 'entries':
      return (
        <>
          {card.id === 'intelligence' && <SubHead>Adversary Tracker tool</SubHead>}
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
          {card.id === 'intelligence' && reports.length > 0 && (
            <>
              <SubHead>Intelligence reports</SubHead>
              <PlainRows rows={reports.map((r) => ({ title: r.title, note: r.date, href: r.href }))} />
            </>
          )}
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
          <ol>
            {toolkit.map((s, i) => (
              <li key={s.k} className={`grid grid-cols-[28px_1fr] gap-3 px-5 py-3 ${i > 0 ? 'groove' : ''}`}>
                <span aria-hidden className="pt-[2px] text-[13px] text-num tnum">{pad2(i + 1)}</span>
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
export function Detail({ card, index, open, selected, onToggle }: Props) {
  return (
    <div>
      <BackBar to="/" label="Sections" />

      <div className="grid grid-cols-[64px_1fr] items-end gap-4 px-5 pb-6 pt-6 sm:grid-cols-[168px_1fr] sm:gap-7 lg:px-8 lg:pt-8">
        <Cover card={card} index={index} shape="sm" />
        <div className="min-w-0 sm:pb-1">
          <h1 className="text-[32px] font-bold leading-none tracking-[-0.015em] text-zinc-900 [overflow-wrap:anywhere] sm:text-[44px]">{card.label}</h1>
          {card.section?.subtitle && <p className="mt-2 text-[15px] leading-snug text-zinc-600 sm:mt-3 sm:text-[17px]">{card.section.subtitle}</p>}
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
