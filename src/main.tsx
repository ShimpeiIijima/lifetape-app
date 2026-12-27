import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/yusei-magic/400.css'
import './styles.css'
import App from './App'

registerSW({ immediate: true })
// 端末が記録を自動で消さないように頼む（ホーム画面に追加した時に認められやすい）
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
