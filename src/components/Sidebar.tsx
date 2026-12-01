import { profile } from '../data'
import { pad2 } from './primitives'
import type { NavItem } from './WindowChrome'

interface Props {
  nav: NavItem[]
  activeSection: string | null
  onSection: (id: string) => void
  onHome: () => void
}

function GroupLabel({ children }: { children: string }) {
  return <p className="letterpress px-4 pb-1 pt-4 text-[11px] font-bold text-zinc-500">{children}</p>
}

/** Left source list: profile facts, sections, links. Desktop only. */
export function SourceList({ nav, activeSection, onSection, onHome }: Props) {
  return (
    <aside className="sourcelist hidden w-[260px] shrink-0 overflow-y-auto pb-4 lg:block">
      <GroupLabel>Profile</GroupLabel>
      <dl className="space-y-2 px-4">
        {profile.facts.map((f) => (
          <div key={f.k}>
            <dt className="text-[11px] text-zinc-500">{f.k}</dt>
            <dd className="letterpress text-[13px] leading-snug text-zinc-900">{f.v}</dd>
          </div>
        ))}
      </dl>

      <GroupLabel>Sections</GroupLabel>
      <ul className="px-2">
        <li>
          <button
            type="button"
            onClick={onHome}
            aria-current={activeSection === null ? 'page' : undefined}
            className={`letterpress grid w-full grid-cols-[14px_24px_1fr] items-center rounded-[5px] px-2 py-[5px] text-left text-[13px] ${
              activeSection === null ? 'well font-medium text-zinc-900' : 'text-zinc-700 hover:bg-black/[0.04]'
            }`}
          >
            <span className={activeSection === null ? 'lamp' : 'size-[7px] rounded-full border border-zinc-400/70'} aria-hidden />
            <span className={`text-[11px] tnum ${activeSection === null ? 'font-semibold text-accent' : 'text-zinc-400'}`}>00</span>
            <span>All sections</span>
          </button>
        </li>
        {nav.map((item, i) => {
          const on = item.id === activeSection
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSection(item.id)}
                aria-current={on ? 'location' : undefined}
                className={`letterpress grid w-full grid-cols-[14px_24px_1fr] items-center rounded-[5px] px-2 py-[5px] text-left text-[13px] ${
                  on ? 'well font-medium text-zinc-900' : 'text-zinc-700 hover:bg-black/[0.04]'
                }`}
              >
                <span className={on ? 'lamp' : 'size-[7px] rounded-full border border-zinc-400/70'} aria-hidden />
                <span className={`text-[11px] tnum ${on ? 'font-semibold text-accent' : 'text-zinc-400'}`}>{pad2(i + 1)}</span>
                <span>{item.label}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <GroupLabel>Links</GroupLabel>
      <div className="px-4 text-[13px]">
        <a href={`mailto:${profile.email}`} className="block truncate py-0.5 text-zinc-900 underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900">
          {profile.email}
        </a>
        <a
          href={profile.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="block truncate py-0.5 text-zinc-900 underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900"
        >
          LinkedIn
        </a>
      </div>
    </aside>
  )
}

/** Name block at the top of the document pane. Facts and links show here only on small screens. */
export function ProfileHero() {
  return (
    <div className="px-5 pb-6 pt-8 lg:px-8 lg:pt-10">
      <h1 className="letterpress text-[44px] font-bold leading-[0.95] tracking-[-0.045em] text-zinc-900 lg:text-[56px]">{profile.name}</h1>
      <p className="mt-4 max-w-[40ch] text-[17px] leading-snug tracking-[-0.01em] text-zinc-700">{profile.summary}</p>

      <dl className="groupbox mt-6 divide-y divide-edge lg:hidden">
        {profile.facts.map((f) => (
          <div key={f.k} className="grid grid-cols-[80px_1fr] gap-3 px-4 py-2.5">
            <dt className="caption pt-[2px]">{f.k}</dt>
            <dd className="text-[14px] leading-snug text-zinc-900">{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
