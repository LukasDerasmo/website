import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cardById, cards, expandableIds } from './library'
import { Detail } from './components/Detail'
import { Shelf } from './components/Shelf'
import { SourceList } from './components/Sidebar'
import { StatusStrip, TitleBar, Toolbar } from './components/WindowChrome'

const nav = cards.map((c) => ({ id: c.id, label: c.label }))
const cardIndex = new Map(cards.map((c, i) => [c.id, i]))

/** Old section links that now live inside another card. */
const movedTo: Record<string, string> = { investigations: 'projects', research: 'projects' }

/** The open card lives in the URL hash, so browser back and shared links work. */
function viewFromHash(): string | null {
  const raw = decodeURIComponent(window.location.hash.slice(1))
  const id = movedTo[raw] ?? raw
  if (id !== raw) history.replaceState(null, '', `#${id}`)
  return cardById.has(id) ? id : null
}

function isTypingTarget(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

export default function App() {
  const [view, setView] = useState<string | null>(viewFromHash)
  const [open, setOpen] = useState<Set<string>>(() => {
    const v = viewFromHash()
    const ids = v ? expandableIds(cardById.get(v)!) : []
    return new Set(ids.length === 1 ? ids : [])
  })
  const [selected, setSelected] = useState(-1)
  /** Which cover sits in front on the shelf; kept while a card is open so Back returns to it. */
  const [shelfIndex, setShelfIndex] = useState(() => cardIndex.get(viewFromHash() ?? '') ?? 0)
  const pane = useRef<HTMLElement>(null)

  const card = view ? cardById.get(view)! : null
  const rows = useMemo(() => (card ? expandableIds(card) : []), [card])
  const allOpen = rows.length > 0 && rows.every((id) => open.has(id))

  const show = useCallback((id: string | null) => {
    setView(id)
    if (id) {
      setShelfIndex(cardIndex.get(id)!)
      // A card with a single row opens straight to it; a list of one is just an extra click.
      const ids = expandableIds(cardById.get(id)!)
      if (ids.length === 1) setOpen((prev) => (prev.has(ids[0]) ? prev : new Set(prev).add(ids[0])))
    }
    setSelected(-1)
    pane.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const openCard = useCallback(
    (id: string) => {
      if (window.location.hash !== `#${id}`) history.pushState(null, '', `#${id}`)
      show(id)
    },
    [show],
  )

  const openContact = useCallback(() => openCard('contact'), [openCard])

  const goHome = useCallback(() => {
    if (window.location.hash) history.pushState(null, '', window.location.pathname + window.location.search)
    show(null)
  }, [show])

  useEffect(() => {
    const sync = () => show(viewFromHash())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [show])

  const toggle = useCallback((id: string) => {
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleAll = useCallback(() => {
    setOpen((prev) => {
      const next = new Set(prev)
      const every = rows.length > 0 && rows.every((id) => prev.has(id))
      rows.forEach((id) => (every ? next.delete(id) : next.add(id)))
      return next
    })
  }, [rows])

  const select = useCallback((i: number) => {
    setSelected(i)
    pane.current?.querySelector<HTMLElement>(`[data-track-idx="${i}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return

      // Number keys open the matching card.
      const slot = Number(e.key)
      if (Number.isInteger(slot) && slot >= 1 && slot <= cards.length) {
        e.preventDefault()
        openCard(cards[slot - 1].id)
        return
      }

      // On the shelf, arrows move the carousel and Enter opens the front cover.
      if (!view) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          setShelfIndex((i) => Math.max(0, Math.min(cards.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))))
          return
        }
        if (e.key === 'Enter' && !(document.activeElement instanceof HTMLElement && document.activeElement.matches('button, a, input'))) {
          e.preventDefault()
          openCard(cards[shelfIndex].id)
          return
        }
      }

      switch (e.key) {
        case 'Escape':
        case 'Backspace':
          if (view) {
            e.preventDefault()
            goHome()
          }
          break
        case '0':
          // 0 returns to the shelf from any section.
          if (view) {
            e.preventDefault()
            goHome()
          }
          break
        case 'c':
          openCard('contact')
          break
        case 'j':
          if (rows.length) select(Math.min(selected + 1, rows.length - 1))
          break
        case 'k':
          if (rows.length) select(Math.max(selected - 1, 0))
          break
        case 'Enter':
        case 'o': {
          // A focused button or link already handles Enter natively.
          const focused = document.activeElement
          if (e.key === 'Enter' && focused instanceof HTMLElement && focused.matches('button, a')) return
          if (selected >= 0 && rows[selected]) {
            e.preventDefault()
            toggle(rows[selected])
          }
          break
        }
        case 'x':
          if (rows.length) toggleAll()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, rows, selected, shelfIndex, openCard, goHome, select, toggle, toggleAll])

  const status = card ? card.label : 'Home'

  return (
    <div className="flex h-full justify-center lg:p-6">
      <div className="window flex h-full w-full max-w-[1360px] flex-col overflow-clip lg:rounded-[10px]">
        <div className="chrome shrink-0">
          <TitleBar />
          <Toolbar
            nav={nav}
            activeSection={view}
            allOpen={allOpen}
            canExpand={rows.length > 0}
            onSection={openCard}
            onToggleAll={toggleAll}
            onContact={openContact}
            onBack={goHome}
          />
        </div>

        <div className="flex min-h-0 flex-1">
          <SourceList nav={nav} activeSection={view} onSection={openCard} onHome={goHome} />

          <main ref={pane} className="bay min-w-0 flex-1 overflow-y-auto overscroll-contain">
            {card ? (
              <Detail card={card} index={cardIndex.get(card.id)!} open={open} selected={selected} onToggle={toggle} onBack={goHome} />
            ) : (
              <Shelf active={shelfIndex} onActive={setShelfIndex} onOpen={openCard} />
            )}
          </main>
        </div>

        <StatusStrip text={status} />
      </div>
    </div>
  )
}
