import { education, sections, type Section } from './data'

export type CardKind = 'entries' | 'writing' | 'education' | 'toolkit' | 'contact'

/** One album panel on the home carousel. Each opens to its own page. */
export interface Card {
  id: string
  label: string
  kind: CardKind
  section?: Section
}

const [projects, ...rest] = sections.map((s) => ({ id: s.id, label: s.label, kind: 'entries' as const, section: s }))

export const cards: Card[] = [
  projects,
  { id: 'writing', label: 'Writing', kind: 'writing' },
  ...rest,
  { id: 'education', label: 'Education', kind: 'education' },
  { id: 'toolkit', label: 'Toolkit', kind: 'toolkit' },
  { id: 'contact', label: 'Contact', kind: 'contact' },
]

export const cardById = new Map(cards.map((c) => [c.id, c]))

/** Ids of the rows in a card that open to show more. */
export function expandableIds(card: Card): string[] {
  if (card.kind === 'entries') return card.section!.entries.map((e) => e.id)
  if (card.kind === 'education') return education.map((e) => e.school)
  return []
}
