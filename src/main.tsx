import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 年代の数字の書体（数字のある latin の分だけ。実際に読み込まれるのは、画面に出た年代の書体だけ）。ライセンスは public/OFL-*.txt
import '@fontsource/dela-gothic-one/latin-400.css'
import '@fontsource/dotgothic16/latin-400.css'
import '@fontsource/mochiy-pop-one/latin-400.css'
import '@fontsource/m-plus-rounded-1c/latin-700.css'
import '@fontsource/oswald/latin-500.css'
import '@fontsource/space-grotesk/latin-700.css'
import './styles.css'
import App from './App'
import { progress } from './boot'

// 新しい版の受け取りは boot.ts（使っている途中では読み直さない）
progress(0.1)
// 端末が記録を自動で消さないように頼む（ホーム画面に追加した時に認められやすい）
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
