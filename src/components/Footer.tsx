import { memo } from 'react'
import { profile } from '../data'
import { ProfileLinks } from './Contact'

/** Bottom of every page: name and the outside links. */
export const Footer = memo(function Footer() {
  return (
    <footer className="mx-5 mt-2 flex flex-col gap-1 border-t border-zinc-300/70 pb-6 pt-3 text-[13px] text-zinc-600 sm:flex-row sm:items-center sm:justify-between lg:mx-8">
      <p className="letterpress">{profile.name}</p>
      <ProfileLinks className="sm:justify-end" />
    </footer>
  )
})
