import { useEffect, useState } from 'react'
import { profile } from '../data'

type ClipState = 'idle' | 'copied' | 'error'

const btn = 'key inline-flex h-7 items-center rounded-[6px] px-3 text-[13px]'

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
      <div className="grid grid-cols-[80px_1fr] items-center gap-3 px-4 py-3 sm:grid-cols-[80px_1fr_auto]">
        <dt className="caption">Email</dt>
        <dd className="min-w-0 truncate text-[15px] text-zinc-900">{profile.email}</dd>
        <dd className="col-span-2 flex gap-1.5 sm:col-span-1">
          <button type="button" onClick={copy} className={`${btn} min-w-[64px] justify-center`}>
            {clip === 'copied' ? 'Copied' : clip === 'error' ? 'Select it' : 'Copy'}
          </button>
          <a href={`mailto:${profile.email}`} className={btn}>Write</a>
          <span role="status" aria-live="polite" className="sr-only">
            {clip === 'copied' ? 'Email copied.' : clip === 'error' ? 'Couldn’t copy. Select the address instead.' : ''}
          </span>
        </dd>
      </div>
      <div className="grid grid-cols-[80px_1fr] items-center gap-3 px-4 py-3 sm:grid-cols-[80px_1fr_auto]">
        <dt className="caption">LinkedIn</dt>
        <dd className="min-w-0 truncate text-[15px] text-zinc-900">{profile.linkedinLabel}</dd>
        <dd className="col-span-2 flex gap-1.5 sm:col-span-1">
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={btn}>Open</a>
        </dd>
      </div>
    </dl>
  )
}
