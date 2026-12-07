import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { profile } from './data'
import { posts } from './posts'
import { allPaths, metaFor, SITE, viewFromPath } from './routes'

/** Used only at build time by scripts/prerender.mjs, to write each page's HTML. */
export function render(url: string) {
  return renderToString(
    <StrictMode>
      <App url={url} />
    </StrictMode>,
  )
}

export const metaForPath = (path: string) => metaFor(viewFromPath(path))

export { allPaths, posts, profile, SITE }
