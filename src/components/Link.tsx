import { createContext, useContext, type AnchorHTMLAttributes, type MouseEvent } from 'react'

/** Moves to an in-site address without reloading. Provided by App. */
export const NavigateContext = createContext<(to: string) => void>(() => {})

export const useNavigate = () => useContext(NavigateContext)

/**
 * A real link to a page on this site: works with JavaScript off, opens in a new tab with Ctrl/Cmd-click,
 * and otherwise switches the page in place.
 */
export function Link({ to, onClick, ...rest }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const navigate = useNavigate()
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return <a href={to} onClick={handle} {...rest} />
}

/** An outside link: always a new tab, never handing this page to the other site. */
export function ExternalLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a target="_blank" rel="noopener noreferrer" {...props} />
}
