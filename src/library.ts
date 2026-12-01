import { education, memberships, sections, toolkit, type Section } from './data'

export type CardKind = 'entries' | 'education' | 'toolkit' | 'contact'

/** One album card on the shelf. Each card opens to its own track list. */
export interface Card {
  id: string
  label: string
  kind: CardKind
  subtitle: string
  section?: Section
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function subtitleFor(s: Section) {
  if (s.id === 'organizations') return plural(s.entries.length + memberships.length, 'organization', 'organizations')
  return plural(s.entries.length, 'entry', 'entries')
}

export const cards: Card[] = [
  ...sections.map((s) => ({ id: s.id, label: s.label, kind: 'entries' as const, subtitle: subtitleFor(s), section: s })),
  { id: 'education', label: 'Education', kind: 'education', subtitle: `${plural(education.length, 'school', 'schools')}, honors` },
  { id: 'toolkit', label: 'Toolkit', kind: 'toolkit', subtitle: plural(toolkit.length, 'group', 'groups') },
  { id: 'contact', label: 'Contact', kind: 'contact', subtitle: 'Email and LinkedIn' },
]

export const cardById = new Map(cards.map((c) => [c.id, c]))

/** Ids of the rows in a card that open to show more. */
export function expandableIds(card: Card): string[] {
  if (card.kind === 'entries') return card.section!.entries.map((e) => e.id)
  if (card.kind === 'education') return education.map((e) => e.school)
  return []
}
