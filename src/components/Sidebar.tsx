import { memo } from 'react'
import { profile } from '../data'
import { ProfileLinks } from './Contact'
import { Link } from './Link'
import { pad2 } from './primitives'
import type { NavItem } from './WindowChrome'

interface Props {
  nav: NavItem[]
  activeSection: string | null
  /** True on the home page, which the "All sections" row stands for. */
  home: boolean
}

function GroupLabel({ children }: { children: string }) {
  return <p className="letterpress px-4 pb-1 pt-4 text-[11px] font-bold text-zinc-500">{children}</p>
}

/** The profile as a few readable lines, not a form. */
function Bio({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const main = size === 'md' ? 'text-[15px]' : 'text-[13px]'
  const sub = size === 'md' ? 'text-[14px]' : 'text-[12.5px]'
  return (
    <div className="space-y-3 leading-snug">
      <p>
        <span className={`letterpress block font-medium text-zinc-900 ${main}`}>{profile.degree}</span>
        <span className={`block text-zinc-600 ${sub}`}>{profile.minors}</span>
        <span className={`block text-zinc-600 ${sub}`}>{profile.year}</span>
      </p>
      <p className={`text-zinc-700 ${sub} leading-relaxed`}>{profile.about.join(' ')}</p>
    </div>
  )
}

function SourceRow({ to, on, num, label }: { to: string; on: boolean; num: string; label: string }) {
  return (
    <Link
      to={to}
      aria-current={on ? 'page' : undefined}
      className={`letterpress grid w-full grid-cols-[14px_24px_1fr] items-center rounded-[5px] px-2 py-[6px] text-left text-[13px] ${
        on ? 'well font-medium text-zinc-900' : 'text-zinc-700 hover:bg-black/[0.04]'
      }`}
    >
      <span className={on ? 'lamp' : 'size-[7px]'} aria-hidden />
      <span aria-hidden className={`quiet-num text-[11px] tnum ${on ? 'is-on' : ''}`}>
        {num}
      </span>
      <span>{label}</span>
    </Link>
  )
}

/** Left source list: profile and sections. Desktop only. */
export const SourceList = memo(function SourceList({ nav, activeSection, home }: Props) {
  return (
    <aside className="sourcelist hidden w-[260px] shrink-0 overflow-y-auto pb-4 lg:block">
      <div className="px-4 pt-5">
        <Bio />
      </div>

      <GroupLabel>Sections</GroupLabel>
      <nav aria-label="Site">
      <ul className="px-2">
        <li>
          <SourceRow to="/" on={home} num="00" label="All sections" />
        </li>
        {nav.map((item, i) => (
          <li key={item.id}>
            <SourceRow to={`/${item.id}/`} on={item.id === activeSection} num={pad2(i + 1)} label={item.label} />
          </li>
        ))}
      </ul>
      </nav>

      <div className="px-4 pt-5">
        <ProfileLinks />
      </div>
    </aside>
  )
})

/** Name block at the top of the document pane. The bio shows here only on small screens. */
export const ProfileHero = memo(function ProfileHero() {
  return (
    <div className="px-5 pb-6 pt-8 lg:px-8 lg:pt-10">
      <h1 tabIndex={-1} className="text-[44px] font-bold outline-none leading-[0.95] tracking-[-0.02em] text-zinc-900 lg:text-[56px]">{profile.name}</h1>
      <p className="mt-4 max-w-[40ch] text-[17px] leading-snug text-zinc-700">{profile.summary}</p>
    </div>
  )
})

/** Where there's no sidebar, the bio sits under the carousel, so the panels come right after the name. */
export const PhoneBio = memo(function PhoneBio() {
  return (
    <div className="groupbox mx-5 mb-8 px-4 py-4 lg:hidden">
      <Bio size="md" />
    </div>
  )
})
