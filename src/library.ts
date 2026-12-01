import { education, sections, skills, societies, type Section } from './data'

export type CardKind = 'entries' | 'societies' | 'education' | 'skills' | 'contact'

/** One album card on the shelf. Each card opens to its own track list. */
export interface Card {
  id: string
  label: string
  kind: CardKind
  subtitle: string
  section?: Section
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const cards: Card[] = [
  ...sections.map((s) => ({
    id: s.id,
    label: s.label,
    kind: 'entries' as const,
    subtitle: plural(s.entries.length, 'entry', 'entries'),
    section: s,
  })),
  { id: 'societies', label: 'Societies', kind: 'societies', subtitle: plural(societies.length, 'membership', 'memberships') },
  { id: 'education', label: 'Education', kind: 'education', subtitle: plural(education.length, 'school', 'schools') },
  { id: 'skills', label: 'Skills', kind: 'skills', subtitle: plural(skills.length, 'group', 'groups') },
  { id: 'contact', label: 'Contact', kind: 'contact', subtitle: 'Email and LinkedIn' },
]

export const cardById = new Map(cards.map((c) => [c.id, c]))

/** Ids of the rows in a card that open to show more. */
export function expandableIds(card: Card): string[] {
  if (card.kind === 'entries') return card.section!.entries.map((e) => e.id)
  if (card.kind === 'education') return education.map((e) => e.school)
  return []
}
