import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './styles/index.css'
import { PageGuard } from './components/PageGuard'
import { loadSavedContent } from './content/loadSaved.ts'

// ?builtin in the address means "never load saved content" (see PageGuard). It is taken out of
// the address bar, so a later reload tries the saved content again.
function builtinOnly() {
  const url = new URL(location.href)
  if (!url.searchParams.has('builtin')) return false
  url.searchParams.delete('builtin')
  history.replaceState(null, '', url)
  return true
}

// Saved content is swapped in first, then the site is shown, or the admin page on /admin.
async function start() {
  const saved = builtinOnly() ? false : await loadSavedContent()
  const rootElement = document.getElementById('root')
  if (!rootElement) return
  const isAdmin = location.pathname.startsWith('/admin')
  const { default: Page } = isAdmin ? await import('./Admin') : await import('./App')
  createRoot(rootElement).render(
    <PageGuard saved={saved}>
      <Page />
    </PageGuard>,
  )
}
start()
