import { memo } from 'react'
import { profile } from '../data'
import { Link, ProfileLinks } from './Link'
import { pad2 } from './primitives'
import type { NavItem } from './WindowChrome'

interface Props {
  nav: NavItem[]
  activeSection: string | null
}

function GroupLabel({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="letterpress px-4 pb-1 pt-4 text-[11px] font-bold text-zinc-500">
      {children}
    </h2>
  )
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

/** One row of the section list: lamp, number, name. */
function NavRow({ to, num, label, on }: { to: string; num: string; label: string; on: boolean }) {
  return (
    <li>
      <Link
        to={to}
        aria-current={on ? 'page' : undefined}
        className={`letterpress grid min-h-[30px] w-full grid-cols-[14px_24px_1fr] items-center rounded-[5px] px-2 py-[5px] text-left text-[13px] ${
          on ? 'well font-medium text-zinc-900' : 'text-zinc-700 hover:bg-black/[0.04]'
        }`}
      >
        <span className={on ? 'lamp' : 'size-[7px]'} aria-hidden />
        <span aria-hidden className={`text-[11px] tnum ${on ? 'text-accent' : 'text-num'}`}>
          {num}
        </span>
        <span>{label}</span>
      </Link>
    </li>
  )
}

/** Left source list: profile and sections. Desktop only. */
export const SourceList = memo(function SourceList({ nav, activeSection }: Props) {
  return (
    <aside className="sourcelist hidden w-[260px] shrink-0 overflow-y-auto pb-4 lg:block">
      <div className="px-4 pt-5">
        <Bio />
      </div>

      <nav aria-labelledby="nav-sections">
        <GroupLabel id="nav-sections">Sections</GroupLabel>
        <ul className="px-2">
          <NavRow to="/" num="00" label="All sections" on={activeSection === null} />
          {nav.map((item, i) => (
            <NavRow key={item.id} to={`/${item.id}/`} num={pad2(i + 1)} label={item.label} on={item.id === activeSection} />
          ))}
        </ul>
      </nav>
    </aside>
  )
})

/** Name block at the top of the home page, with the ways to reach Lukas right under it. */
export const ProfileHero = memo(function ProfileHero() {
  return (
    <div className="px-5 pb-6 pt-8 lg:px-8 lg:pt-10">
      <h1 className="text-[44px] font-bold leading-[0.95] tracking-[-0.02em] text-zinc-900 lg:text-[56px]">{profile.name}</h1>
      <p className="mt-4 max-w-[40ch] text-[17px] leading-snug text-zinc-700">{profile.summary}</p>
      <ProfileLinks className="mt-3 text-[15px] text-zinc-800" />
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

/** Bottom of every page: the same links, so they're never more than a scroll away. */
export const SiteFooter = memo(function SiteFooter() {
  return (
    <footer className="groove flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-[13px] text-zinc-600 lg:px-8">
      <p>{profile.name}</p>
      <ProfileLinks />
    </footer>
  )
})
