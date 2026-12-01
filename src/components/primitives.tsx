import type { Tag as TagT } from '../data'

export function Tag({ tag }: { tag: TagT }) {
  return (
    <li className="engraved inline-flex items-baseline gap-1.5 px-2 py-1 text-[12px] leading-none tnum">
      <span className="text-zinc-500">{tag.k}</span>
      <span className="font-medium text-zinc-800">{tag.v}</span>
    </li>
  )
}

export const pad2 = (n: number) => String(n).padStart(2, '0')
