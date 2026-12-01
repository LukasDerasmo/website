import { profile } from '../data'
import { LogoMark } from './Logo'

export interface NavItem {
  id: string
  label: string
}

export function TitleBar() {
  return (
    <div className="relative flex h-8 items-center justify-center px-3">
      <span className="letterpress flex items-center gap-2 text-[13px] font-bold lowercase tracking-[-0.01em] text-zinc-800 [--logo-bg:#f4f4f5]">
        <LogoMark className="size-4" />
        {profile.name}
      </span>
      <span className="absolute right-3 hidden items-center gap-2 lg:flex" aria-hidden>
        <span className="wincontrol light-red" />
        <span className="wincontrol light-white" />
        <span className="wincontrol light-blue" />
      </span>
    </div>
  )
}

interface ToolbarProps {
  nav: NavItem[]
  activeSection: string | null
  allOpen: boolean
  /** Whether the current view has rows that open, so Expand all applies. */
  canExpand: boolean
  onSection: (id: string) => void
  onToggleAll: () => void
  onContact: () => void
}

export function Toolbar({ nav, activeSection, allOpen, canExpand, onSection, onToggleAll, onContact }: ToolbarProps) {
  return (
    <div className="flex h-12 items-center gap-3 px-3">
      <nav aria-label="Sections" className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
        <div className="segmented">
          {nav.map((item, i) => {
            const on = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSection(item.id)}
                aria-current={on ? 'location' : undefined}
                aria-keyshortcuts={String(i + 1)}
                title={`${item.label} (${i + 1})`}
                className={`letterpress inline-flex h-7 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-[13px] ${on ? 'segment-on font-medium text-accent' : 'text-zinc-700 hover:text-zinc-950'}`}
              >
                <span
                  aria-hidden
                  className={`engraved hidden h-4 min-w-4 items-center justify-center px-1 text-[10px] font-medium leading-none tnum md:inline-flex ${on ? 'text-accent' : 'text-zinc-500'}`}
                >
                  {i + 1}
                </span>
                {item.label}
              </button>
            )
          })}
        </div>
      </nav>

      <button
        type="button"
        onClick={onToggleAll}
        aria-pressed={allOpen}
        disabled={!canExpand}
        className="key hidden h-7 shrink-0 items-center rounded-[6px] px-3 text-[13px] disabled:pointer-events-none disabled:opacity-45 md:inline-flex"
      >
        {allOpen ? 'Collapse all' : 'Expand all'}
      </button>
      <button type="button" onClick={onContact} aria-keyshortcuts="c" className="key-dark inline-flex h-7 shrink-0 items-center rounded-[6px] px-3 text-[13px] font-medium">
        Contact
      </button>
    </div>
  )
}

export function StatusStrip({ text }: { text: string }) {
  return (
    <div className="strip flex h-6 shrink-0 items-center justify-between gap-4 px-3 text-[11px] text-zinc-600 tnum" aria-hidden>
      <span className="letterpress truncate">{text}</span>
      <span className="letterpress shrink-0">{profile.domain}</span>
    </div>
  )
}
