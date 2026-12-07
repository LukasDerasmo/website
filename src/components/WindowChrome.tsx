import { memo, useEffect, useRef, useState } from 'react'
import { profile } from '../data'
import { Link } from './Link'
import { LogoMark } from './Logo'

export interface NavItem {
  id: string
  label: string
}

export const TitleBar = memo(function TitleBar() {
  return (
    <div className="relative flex h-8 items-center justify-center px-3">
      <span className="letterpress flex items-center gap-2 text-[13px] font-bold lowercase tracking-[-0.01em] text-zinc-800 [--logo-bg:#f4f4f5]">
        <LogoMark className="size-4" />
        {profile.name}
      </span>
      <span className="absolute right-3 hidden items-center gap-2 lg:flex" aria-hidden>
        <span className="wincontrol light-red" />
        <span className="wincontrol light-mid" />
        <span className="wincontrol light-blue" />
      </span>
    </div>
  )
})

interface ToolbarProps {
  nav: NavItem[]
  activeSection: string | null
  /** Where the back key leads: the covers, or the Writing list from a post. Hidden on the home page. */
  back: 'home' | 'writing' | null
  allOpen: boolean
  /** Whether the current view has rows that open, so Expand all applies. */
  canExpand: boolean
  onToggleAll: () => void
}

/** The back key: to the covers from a section, or to the Writing list from a post. */
export function BackKey({ to, className = '' }: { to: 'home' | 'writing'; className?: string }) {
  return (
    <Link
      to={to === 'home' ? '/' : '/writing/'}
      aria-keyshortcuts="Escape"
      className={`key hit inline-flex h-7 items-center gap-1.5 rounded-[6px] pl-2 pr-3 text-[13px] ${className}`}
    >
      <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
        <path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {to === 'home' ? 'Sections' : 'Writing'}
    </Link>
  )
}

function Chevron({ dir }: { dir: -1 | 1 }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
      <path d={dir < 0 ? 'M6.5 1.5 3 5l3.5 3.5' : 'M3.5 1.5 7 5 3.5 8.5'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Fade plus a small chevron key at one edge of the section strip, shown only when more is hidden that way. */
function EdgeHint({ dir, show, onClick }: { dir: -1 | 1; show: boolean; onClick: () => void }) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 flex items-center transition-opacity duration-150 ${dir < 0 ? 'left-0 justify-start' : 'right-0 justify-end'} ${show ? 'opacity-100' : 'opacity-0'}`}
      style={{
        width: 44,
        background: `linear-gradient(${dir < 0 ? 'to left' : 'to right'}, rgba(233, 233, 235, 0), #e9e9eb 60%)`,
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClick}
        className={`key hit inline-flex size-6 items-center justify-center rounded-full ${show ? 'pointer-events-auto' : ''}`}
      >
        <Chevron dir={dir} />
      </button>
    </div>
  )
}

export const Toolbar = memo(function Toolbar({ nav, activeSection, back, allOpen, canExpand, onToggleAll }: ToolbarProps) {
  // On narrow screens the section strip scrolls sideways; show which way there is more.
  const strip = useRef<HTMLElement>(null)
  const [more, setMore] = useState({ left: false, right: false })
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth
      setMore({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 })
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', measure)
      ro.disconnect()
    }
  }, [])

  // Keep the current section's segment in view.
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [activeSection])

  const nudge = (dir: -1 | 1) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.6, behavior: 'smooth' })

  return (
    <div className="flex h-12 items-center gap-3 px-3">
      {/* Sections live in the sidebar on desktop, so the toolbar's left side holds the back key there instead of a second strip. */}
      <div className="hidden flex-1 lg:flex">
        {back && <BackKey to={back} />}
      </div>
      <div className="relative min-w-0 flex-1 lg:hidden">
      {/* Padded to 44px tall so each segment's enlarged touch area isn't clipped by the sideways scroll. */}
      <nav ref={strip} aria-label="Sections" className="-my-2 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="segmented">
          {nav.map((item, i) => {
            const on = item.id === activeSection
            if (item.id === 'contact') return null
            return (
              <Link
                key={item.id}
                to={`/${item.id}/`}
                aria-current={on ? 'page' : undefined}
                aria-keyshortcuts={String(i + 1)}
                title={`${item.label} (${i + 1})`}
                className={`letterpress hit inline-flex h-7 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-[13px] ${on ? 'segment-on font-medium text-accent' : 'text-zinc-700 hover:text-zinc-950'}`}
              >
                <span aria-hidden className="engraved quiet-num hidden h-4 min-w-4 items-center justify-center px-1 text-[10px] leading-none tnum md:inline-flex">
                  {i + 1}
                </span>
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>
      <EdgeHint dir={-1} show={more.left} onClick={() => nudge(-1)} />
      <EdgeHint dir={1} show={more.right} onClick={() => nudge(1)} />
      </div>

      {canExpand && (
        <button
          type="button"
          onClick={onToggleAll}
          aria-pressed={allOpen}
          className="key hit hidden h-7 shrink-0 items-center rounded-[6px] px-3 text-[13px] md:inline-flex"
        >
          {allOpen ? 'Collapse all' : 'Expand all'}
        </button>
      )}
      <Link
        to="/contact/"
        aria-keyshortcuts="c"
        aria-current={activeSection === 'contact' ? 'page' : undefined}
        className="key-dark hit inline-flex h-7 shrink-0 items-center rounded-[6px] px-3 text-[13px] font-medium"
      >
        Contact
      </Link>
    </div>
  )
})

export const StatusStrip = memo(function StatusStrip({ text }: { text: string }) {
  return (
    <div className="strip flex h-6 shrink-0 items-center px-3 text-[11px] text-zinc-600" aria-hidden>
      <span className="letterpress truncate">{text}</span>
    </div>
  )
})
