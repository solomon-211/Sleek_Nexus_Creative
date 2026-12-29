import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
// Before index.css, so Tailwind utilities (w-4, block, hidden…) placed on an
// icon still override the icon's default box.
import './icons.generated.css'
import './index.css'
import App, { preloadPage } from './App.jsx'

const root = document.getElementById('root')
const start = () => createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The HTML may already hold this page's content (scripts/prerender.mjs), for
// search engines and AI tools that read pages without running JavaScript.
// Fetch the page's own file first, so that content goes straight to the live
// page with no loading screen between. Never wait more than 4 seconds.
if (root.firstElementChild) {
  Promise.race([Promise.resolve(preloadPage(window.location.pathname)).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]).then(start)
} else {
  start()
}
