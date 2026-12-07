import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App url={window.location.pathname} />
  </StrictMode>
)

// Built pages arrive with their content already in the HTML (see scripts/prerender.mjs); React takes it over in place.
// `npm run dev` serves an empty page, so there React draws it from scratch.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
