import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Fade out the loading skeleton from index.html once the site has painted underneath it.
const boot = document.getElementById('boot')
if (boot) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      boot.classList.add('done')
      const remove = () => boot.remove()
      boot.addEventListener('transitionend', remove, { once: true })
      window.setTimeout(remove, 600)
    }),
  )
}
