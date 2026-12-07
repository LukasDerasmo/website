import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cardById, cards, expandableIds } from './library'
import { metaFor, parsePath, pathOf, postBySlug, type Route } from './routes'
import { Detail } from './components/Detail'
import { NavigateContext } from './components/Link'
import { NotFound, PostView } from './components/Writing'
import { Shelf } from './components/Shelf'
import { SiteFooter, SourceList } from './components/Sidebar'
import { StatusStrip, TitleBar, Toolbar } from './components/WindowChrome'

const nav = cards.map((c) => ({ id: c.id, label: c.label }))
const cardIndex = new Map(cards.map((c, i) => [c.id, i]))

/** The section a route belongs to: a post belongs to Writing. */
function sectionOf(route: Route): string | null {
  if (route.kind === 'card') return route.id
  if (route.kind === 'post') return 'writing'
  return null
}

/** A section with a single row opens straight to it; a list of one is just an extra click. */
function soleRow(route: Route): string[] {
  if (route.kind !== 'card') return []
  const ids = expandableIds(cardById.get(route.id)!)
  return ids.length === 1 ? ids : []
}

function isTypingTarget(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

/** Keeps the tab title, description and share tags in step with the page shown. */
function syncHead(route: Route) {
  const meta = metaFor(route)
  document.title = meta.title
  const set = (selector: string, attr: string, value: string | undefined) => {
    const el = document.head.querySelector(selector)
    if (el && value) el.setAttribute(attr, value)
  }
  set('meta[name="description"]', 'content', meta.description)
  set('link[rel="canonical"]', 'href', meta.url)
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[property="og:url"]', 'content', meta.url)
  set('meta[property="og:type"]', 'content', meta.type)
  set('meta[name="twitter:title"]', 'content', meta.title)
  set('meta[name="twitter:description"]', 'content', meta.description)
}

/** The whole site. `path` is the page to show first: the browser's address, or the page being prerendered. */
export default function App({ path }: { path: string }) {
  const [route, setRoute] = useState<Route>(() => parsePath(path))
  const [open, setOpen] = useState<Set<string>>(() => new Set(soleRow(parsePath(path))))
  const [selected, setSelected] = useState(-1)
  const view = sectionOf(route)
  /** Which cover sits in front on the shelf; kept while a section is open so going back returns to it. */
  const [shelfIndex, setShelfIndex] = useState(() => cardIndex.get(view ?? '') ?? 0)
  const pane = useRef<HTMLElement>(null)

  const card = route.kind === 'card' ? cardById.get(route.id)! : null
  const rows = useMemo(() => (card ? expandableIds(card) : []), [card])
  const allOpen = rows.length > 0 && rows.every((id) => open.has(id))

  /** Shows a route that the address bar already holds. */
  const show = useCallback((next: Route) => {
    setRoute(next)
    const section = sectionOf(next)
    if (section) setShelfIndex(cardIndex.get(section)!)
    const sole = soleRow(next)
    if (sole.length) setOpen((prev) => (prev.has(sole[0]) ? prev : new Set(prev).add(sole[0])))
    setSelected(-1)
    pane.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const navigate = useCallback(
    (to: string) => {
      if (window.location.pathname !== to) history.pushState(null, '', to)
      show(parsePath(to))
    },
    [show],
  )

  const openCard = useCallback((id: string) => navigate(`/${id}/`), [navigate])
  const goHome = useCallback(() => navigate('/'), [navigate])
  /** One level up: a post goes back to Writing, a section to the shelf. */
  const goUp = useCallback(() => navigate(route.kind === 'post' ? '/writing/' : '/'), [navigate, route.kind])

  useEffect(() => {
    const sync = () => {
      // An old "#projects" link followed from this page: give it the section's own address.
      const old = parsePath(`/${decodeURIComponent(window.location.hash.slice(1))}/`)
      if (window.location.hash && old.kind === 'card') history.replaceState(null, '', pathOf(old))
      show(parsePath(window.location.pathname))
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [show])

  useEffect(() => syncHead(route), [route])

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
      const focused = document.activeElement
      const onControl = focused instanceof HTMLElement && focused.matches('button, a, input, [role="tab"]')

      // Number keys open the matching section.
      const slot = Number(e.key)
      if (Number.isInteger(slot) && slot >= 1 && slot <= cards.length) {
        e.preventDefault()
        openCard(cards[slot - 1].id)
        return
      }

      // On the shelf, arrows move the carousel and Enter opens the front panel.
      if (route.kind === 'home') {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          setShelfIndex((i) => Math.max(0, Math.min(cards.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))))
          return
        }
        if (e.key === 'Enter' && !onControl) {
          e.preventDefault()
          openCard(cards[shelfIndex].id)
          return
        }
      }

      switch (e.key) {
        case 'Escape':
        case 'Backspace':
          if (route.kind !== 'home') {
            e.preventDefault()
            goUp()
          }
          break
        case '0':
          // 0 returns to the shelf from anywhere.
          if (route.kind !== 'home') {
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
        case 'o':
          // A focused button or link already handles Enter itself.
          if (e.key === 'Enter' && onControl) return
          if (selected >= 0 && rows[selected]) {
            e.preventDefault()
            toggle(rows[selected])
          }
          break
        case 'x':
          if (rows.length) toggleAll()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [route.kind, rows, selected, shelfIndex, openCard, goHome, goUp, select, toggle, toggleAll])

  const post = route.kind === 'post' ? postBySlug.get(route.slug)! : null
  const status = post ? post.title : card ? card.label : route.kind === 'missing' ? 'Page not found' : 'Home'

  return (
    <NavigateContext.Provider value={navigate}>
      <div className="flex h-full justify-center lg:p-6">
        <div className="window flex h-full w-full max-w-[1360px] flex-col overflow-clip lg:rounded-[10px]">
          <header className="chrome shrink-0">
            <TitleBar />
            <Toolbar
              nav={nav}
              activeSection={view}
              backLabel={route.kind === 'post' ? 'Writing' : 'Sections'}
              backTo={route.kind === 'post' ? '/writing/' : route.kind === 'home' ? null : '/'}
              allOpen={allOpen}
              canExpand={rows.length > 0}
              onToggleAll={toggleAll}
            />
          </header>

          <div className="flex min-h-0 flex-1">
            <SourceList nav={nav} activeSection={view} />

            <main ref={pane} className="bay flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain">
              <div className="flex-1">
                {post ? (
                  <PostView post={post} />
                ) : card ? (
                  <Detail card={card} index={cardIndex.get(card.id)!} open={open} selected={selected} onToggle={toggle} />
                ) : route.kind === 'missing' ? (
                  <NotFound />
                ) : (
                  <Shelf active={shelfIndex} onActive={setShelfIndex} />
                )}
              </div>
              <SiteFooter />
            </main>
          </div>

          <StatusStrip text={status} />
        </div>
      </div>
    </NavigateContext.Provider>
  )
}
