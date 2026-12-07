import { useEffect, useState } from 'react'
import { profile } from '../data'

type ClipState = 'idle' | 'copied' | 'error'

const btn = 'hit key inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]'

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
          <a href={`mailto:${profile.email}`} className="hit inline-block underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900">
            <Breakable text={profile.email} at="@" />
          </a>
        </dd>
        <dd className="flex">
          <button type="button" onClick={copy} className={`js-only ${btn} min-w-[64px] justify-center`}>
            {clip === 'copied' ? 'Copied' : clip === 'error' ? 'Select it' : 'Copy'}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {clip === 'copied' ? 'Email copied.' : clip === 'error' ? 'Couldn’t copy. Select the address instead.' : ''}
          </span>
        </dd>
      </div>
      <div className="grid grid-cols-1 items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[80px_1fr]">
        <dt className="caption">LinkedIn</dt>
        <dd className="min-w-0 text-[15px] text-zinc-900 [overflow-wrap:anywhere]">
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="hit inline-block underline decoration-zinc-400/60 underline-offset-4 hover:decoration-zinc-900">
            <Breakable text={profile.linkedinLabel} at="/in/" />
          </a>
        </dd>
      </div>
    </dl>
  )
}
