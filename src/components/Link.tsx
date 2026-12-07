import { createContext, useContext, type AnchorHTMLAttributes } from 'react'
import { profile } from '../data'

/** Moves to a path inside the site without a page load. Set by App. */
export const NavigateContext = createContext<(path: string) => void>(() => {})

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }

/**
 * A real link to a page on this site. Plain clicks switch pages in place; with a modifier key, a middle click,
 * or JavaScript off, it behaves like any link, because every page also exists as its own HTML file.
 */
export function Link({ to, onClick, ...rest }: LinkProps) {
  const navigate = useContext(NavigateContext)
  return (
    <a
      href={to}
      {...rest}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        navigate(to)
      }}
    />
  )
}

/** Opens in a new tab, without giving that page a handle back to this one. */
export function External(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a target="_blank" rel="noopener noreferrer" {...props} />
}

/** Email, LinkedIn, and the résumé and GitHub once they're filled in (src/data.ts). */
export function profileLinks() {
  return [
    { label: 'Email', href: `mailto:${profile.email}`, external: false },
    { label: 'LinkedIn', href: profile.linkedin, external: true },
    ...(profile.resume ? [{ label: 'Résumé', href: profile.resume, external: true }] : []),
    ...(profile.github ? [{ label: 'GitHub', href: profile.github, external: true }] : []),
  ]
}

/** The same links as a short inline row, for the top of the home page and the footer. */
export function ProfileLinks({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-x-5 gap-y-1 ${className}`}>
      {profileLinks().map((l) => {
        const cls = 'hit inline-flex items-center underline decoration-zinc-400/70 underline-offset-4 hover:text-zinc-950 hover:decoration-zinc-900'
        return (
          <li key={l.label}>
            {l.external ? (
              <External href={l.href} className={cls}>
                {l.label}
              </External>
            ) : (
              <a href={l.href} className={cls}>
                {l.label}
              </a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Phone and tablet back key, pinned to the top of the page; desktop has one in the toolbar. */
export function BackBar({ to, label }: { to: string; label: string }) {
  return (
    <div className="bevel-strip sticky top-0 z-10 flex h-11 items-center gap-3 px-4 lg:hidden">
      <Link to={to} aria-keyshortcuts="Escape" className="hit key inline-flex h-8 items-center gap-1.5 rounded-[6px] pl-2 pr-3 text-[13px]">
        <svg viewBox="0 0 10 10" aria-hidden className="size-2.5">
          <path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {label}
      </Link>
    </div>
  )
}
