import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { parsePath, pathOf } from './routes'

// Links from before sections had their own pages used "#research"; send them to "/research/".
// Old section addresses ("/projects/", "/tracker/") also move to where that content lives now.
const old = decodeURIComponent(window.location.hash.slice(1))
const here = old && window.location.pathname === '/' ? parsePath(`/${old}/`) : parsePath(window.location.pathname)
const canonical = here.kind === 'card' || here.kind === 'post' ? pathOf(here) : null

if (canonical && canonical !== window.location.pathname) {
  window.location.replace(canonical)
} else {
  const root = document.getElementById('root')!
  const app = (
    <StrictMode>
      <App path={window.location.pathname} />
    </StrictMode>
  )
  // Built pages arrive with the page already in the HTML, so React takes it over. The dev server sends an empty root,
  // and a server that answers an unknown address with some other page's HTML gets a fresh render instead.
  const built = root.dataset.page
  if (root.firstElementChild && built && pathOf(parsePath(built)) === pathOf(here)) hydrateRoot(root, app)
  else {
    root.textContent = ''
    createRoot(root).render(app)
  }
}
