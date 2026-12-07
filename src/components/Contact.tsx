import { useEffect, useState, type ReactNode } from 'react'
import { profile } from '../data'
import { ExternalLink } from './Link'

const linkStyle = 'underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900'

/** The outside links, in one place. The résumé appears once public/resume.pdf exists. */
export const profileLinks: { label: string; href: string; external: boolean }[] = [
  { label: 'Email', href: `mailto:${profile.email}`, external: false },
  { label: 'LinkedIn', href: profile.linkedin, external: true },
  { label: 'GitHub', href: profile.github, external: true },
  ...(__HAS_RESUME__ ? [{ label: 'Résumé (PDF)', href: profile.resume, external: true }] : []),
]

/** A short row of the same links, for the sidebar and the footer. Tall enough to tap on phones. */
export function ProfileLinks({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 text-[13px] text-zinc-700 ${className}`}>
      {profileLinks.map((l) => (
        <li key={l.label}>
          {l.external ? (
            <ExternalLink href={l.href} className={`inline-flex min-h-11 min-w-11 items-center justify-center lg:min-h-8 lg:min-w-0 ${linkStyle}`}>
              {l.label}
            </ExternalLink>
          ) : (
            <a href={l.href} className={`inline-flex min-h-11 min-w-11 items-center justify-center lg:min-h-8 lg:min-w-0 ${linkStyle}`}>
              {l.label}
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}

type ClipState = 'idle' | 'copied' | 'error'

const btn = 'key hit inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]'

/** Lets a long address wrap at a natural seam (before "@", after "/in/") on narrow phones instead of mid-word. */
function Breakable({ text, at }: { text: string; at: string }) {
  const i = text.indexOf(at)
  if (i < 0) return <>{text}</>
  const cut = at === '@' ? i : i + at.length
  return (
    <>
      {text.slice(0, cut)}
      <wbr />
      {text.slice(cut)}
    </>
  )
}

function LinkRow({ term, href, children }: { term: string; href: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[80px_1fr]">
      <dt className="caption">{term}</dt>
      <dd className="min-w-0 text-[15px] text-zinc-900 [overflow-wrap:anywhere]">
        <ExternalLink href={href} className={`inline-flex min-h-11 items-center lg:min-h-8 ${linkStyle}`}>
          <span>{children}</span>
        </ExternalLink>
      </dd>
    </div>
  )
}

export function ContactRows() {
  const [clip, setClip] = useState<ClipState>('idle')

  // The Copy key shows its result for a moment, then goes back to "Copy".
  useEffect(() => {
    if (clip === 'idle') return
    const t = window.setTimeout(() => setClip('idle'), 1800)
    return () => window.clearTimeout(t)
  }, [clip])

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setClip('copied')
    } catch {
      setClip('error')
    }
  }

  return (
    <dl className="divide-y divide-edge">
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[80px_1fr_auto]">
        <dt className="caption col-span-2 sm:col-span-1">Email</dt>
        <dd className="min-w-0 text-[15px] text-zinc-900 [overflow-wrap:anywhere]">
          <a href={`mailto:${profile.email}`} className={`inline-flex min-h-11 items-center lg:min-h-8 ${linkStyle}`}>
            <Breakable text={profile.email} at="@" />
          </a>
        </dd>
        <dd className="flex">
          <button type="button" onClick={copy} className={`${btn} min-w-[64px] justify-center`}>
            {clip === 'copied' ? 'Copied' : clip === 'error' ? 'Select it' : 'Copy'}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {clip === 'copied' ? 'Email copied.' : clip === 'error' ? 'Couldn’t copy. Select the address instead.' : ''}
          </span>
        </dd>
      </div>
      <LinkRow term="LinkedIn" href={profile.linkedin}>
        <Breakable text={profile.linkedinLabel} at="/in/" />
      </LinkRow>
      <LinkRow term="GitHub" href={profile.github}>
        {profile.githubLabel}
      </LinkRow>
      {__HAS_RESUME__ && (
        <LinkRow term="Résumé" href={profile.resume}>
          Download PDF
        </LinkRow>
      )}
    </dl>
  )
}
