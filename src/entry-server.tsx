// Build-time rendering: scripts/prerender.mjs loads this to write every page as static HTML.
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { posts } from 'virtual:posts'
import App from './App'
import { profile } from './data'
import { allRoutes, metaFor, movedTo, pathOf, SITE, type Route } from './routes'

export function render(route: Route): string {
  return renderToString(
    <StrictMode>
      <App path={pathOf(route)} />
    </StrictMode>,
  )
}

export { allRoutes, metaFor, movedTo, pathOf, posts, profile, SITE }
