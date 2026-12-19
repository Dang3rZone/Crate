import '@fontsource/oswald/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { LANG } from './i18n.ts'
import './styles.css'

document.documentElement.lang = LANG

createRoot(document.getElementById('root')!).render(<App />)
