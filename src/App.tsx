import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cardById, cards, expandableIds } from './library'
import { applyMeta, cardPath, metaFor, viewFromPath, type View } from './routes'
import { Detail } from './components/Detail'
import { Footer } from './components/Footer'
import { NavigateContext } from './components/Link'
import { NotFound, PostView } from './components/Post'
import { Shelf } from './components/Shelf'
import { SourceList } from './components/Sidebar'
import { StatusStrip, TitleBar, Toolbar } from './components/WindowChrome'

const nav = cards.map((c) => ({ id: c.id, label: c.label }))
const cardIndex = new Map(cards.map((c, i) => [c.id, i]))

/** Old section links that now live inside another card. */
const movedTo: Record<string, string> = { investigations: 'projects', research: 'projects' }

/** The section a view belongs to: a post belongs to Writing. */
const sectionOf = (v: View) => (v.kind === 'card' ? v.id : v.kind === 'post' ? 'writing' : null)

/** A card with a single row opens straight to it; a list of one is just an extra click. */
function autoOpen(v: View): string[] {
  if (v.kind !== 'card') return []
  const ids = expandableIds(cardById.get(v.id)!)
  return ids.length === 1 ? ids : []
}

function isTypingTarget(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

/** The whole site. `url` is the page being shown: the browser's address, or the page being prerendered. */
export default function App({ url }: { url: string }) {
  const [path, setPath] = useState(url)
  const view = useMemo(() => viewFromPath(path), [path])
  const section = sectionOf(view)
  const card = view.kind === 'card' ? cardById.get(view.id)! : null

  const [open, setOpen] = useState<Set<string>>(() => new Set(autoOpen(viewFromPath(url))))
  const [selected, setSelected] = useState(-1)
  /** Which cover sits in front on the shelf; kept while a card is open so Back returns to it. */
  const [shelfIndex, setShelfIndex] = useState(() => cardIndex.get(sectionOf(viewFromPath(url)) ?? '') ?? 0)
  /** Counts page changes, so re-opening the same section replays its drawing. */
  const [visit, setVisit] = useState(0)
  const pane = useRef<HTMLElement>(null)

  const rows = useMemo(() => (card ? expandableIds(card) : []), [card])
  const allOpen = rows.length > 0 && rows.every((id) => open.has(id))

  /** Shows the page at `to`. Pages change in place; the address bar, history and tab title follow. */
  const enter = useCallback((to: string, focus: boolean, scrollTop = 0) => {
    const v = viewFromPath(to)
    setPath(to)
    setVisit((n) => n + 1)
    const id = sectionOf(v)
    if (id) setShelfIndex(cardIndex.get(id)!)
    const ids = autoOpen(v)
    if (ids.length) setOpen((prev) => (prev.has(ids[0]) ? prev : new Set(prev).add(ids[0])))
    setSelected(-1)
    applyMeta(metaFor(v))
    // A new page starts at the top; Back and Forward return to where the page was left (after it has rendered).
    requestAnimationFrame(() => pane.current?.scrollTo({ top: scrollTop, behavior: 'instant' }))
    // Screen readers and keyboards land on the new page's heading, as they would after a full page load.
    if (focus) requestAnimationFrame(() => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }))
  }, [])

  const go = useCallback(
    (to: string, replace = false) => {
      // Remember how far down the current page was, for Back.
      history.replaceState({ ...history.state, scroll: pane.current?.scrollTop ?? 0 }, '')
      if (to !== window.location.pathname) history[replace ? 'replaceState' : 'pushState'](null, '', to)
      enter(to, !replace)
    },
    [enter],
  )

  const goHome = useCallback(() => go('/'), [go])
  const openCard = useCallback((id: string) => go(cardPath(id)), [go])

  useEffect(() => {
    const sync = (e: PopStateEvent) => enter(window.location.pathname, false, e.state?.scroll ?? 0)
    window.addEventListener('popstate', sync)
    // Links from the old version of the site used #section; send them to the section's own address.
    const raw = window.location.pathname === '/' ? decodeURIComponent(window.location.hash.slice(1)) : ''
    if (raw) {
      const id = movedTo[raw] ?? raw
      if (cardById.has(id)) go(cardPath(id), true)
    }
    return () => window.removeEventListener('popstate', sync)
  }, [enter, go])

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

  const isHome = view.kind === 'home'
  const back = view.kind === 'post' ? () => go(cardPath('writing')) : goHome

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

      // On the shelf, arrows move the carousel.
      if (isHome && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault()
        setShelfIndex((i) => Math.max(0, Math.min(cards.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))))
        return
      }

      switch (e.key) {
        case 'Escape':
        case 'Backspace':
        case '0':
          if (!isHome) {
            e.preventDefault()
            if (e.key === '0') goHome()
            else back()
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
  }, [isHome, back, rows, selected, openCard, goHome, select, toggle, toggleAll])

  const status = view.kind === 'card' ? card!.label : view.kind === 'post' ? `Writing · ${view.post.title}` : view.kind === 'notfound' ? 'Not found' : 'Home'

  return (
    <NavigateContext.Provider value={go}>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          // Move focus without adding #main to the address.
          e.preventDefault()
          pane.current?.focus()
        }}
      >
        Skip to content
      </a>
      <div className="flex h-full justify-center lg:p-6">
        <div className="window flex h-full w-full max-w-[1360px] flex-col overflow-clip lg:rounded-[10px]">
          <header className="chrome shrink-0">
            <TitleBar />
            <Toolbar nav={nav} activeSection={section} back={isHome ? null : view.kind === 'post' ? 'writing' : 'home'} allOpen={allOpen} canExpand={rows.length > 0} onToggleAll={toggleAll} />
          </header>

          <div className="flex min-h-0 flex-1">
            <SourceList nav={nav} activeSection={section} home={isHome} />

            <main ref={pane} id="main" tabIndex={-1} className="bay min-w-0 flex-1 overflow-y-auto overscroll-contain outline-none">
              {view.kind === 'card' ? (
                <Detail key={view.id} card={card!} index={cardIndex.get(card!.id)!} visit={visit} open={open} selected={selected} onToggle={toggle} />
              ) : view.kind === 'post' ? (
                <PostView key={view.post.slug} post={view.post} />
              ) : view.kind === 'notfound' ? (
                <NotFound />
              ) : (
                <Shelf active={shelfIndex} onActive={setShelfIndex} />
              )}
              <Footer />
            </main>
          </div>

          <StatusStrip text={status} />
        </div>
      </div>
    </NavigateContext.Provider>
  )
}
