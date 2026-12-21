import '@fontsource/oswald/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { LANG, t } from './i18n.ts'
import './styles.css'

document.documentElement.lang = LANG
// The about text lives in index.html for search engines. In Spanish it's swapped here.
for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = t(el.textContent!.replace(/\s+/g, ' ').trim())

createRoot(document.getElementById('root')!).render(<App />)
