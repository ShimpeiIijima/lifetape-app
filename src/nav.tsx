/* 画面の切り替え。ブラウザの「戻る」と連動する。 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type Route =
  | { name: 'start' | 'home' | 'answers' | 'cue' | 'music' | 'record' | 'review' | 'choose' | 'favs' | 'axes' | 'settings' }
  /* again: もう一度10問に答える（最初の答えは残し、別の回として保存する） */
  | { name: 'intro'; again?: boolean }
  | { name: 'disc'; dec: number }
  | { name: 'detail'; id: number }
  | { name: 'axis'; id: number; talk?: boolean }
  | { name: 'axisnew'; id: number }
  | { name: 'compare'; ids: number[] }
  | { name: 'share'; kind: 'axis'; id: number }
  | { name: 'share'; kind: 'pair'; ids: number[] }

interface NavState { route: Route; idx: number; dir: 1 | -1 }
interface Nav extends NavState {
  go: (route: Route, opt?: { replace?: boolean }) => void
  back: () => void
  picked: number[]
  setPicked: (ids: number[]) => void
  toast: (text: string) => void
}
const Ctx = createContext<Nav | null>(null)
export const useNav = () => useContext(Ctx)!

export function NavProvider({ initial, children }: { initial: Route; children: ReactNode }) {
  const [state, setState] = useState<NavState>({ route: initial, idx: 0, dir: 1 })
  const idx = useRef(0)
  const [picked, setPicked] = useState<number[]>([])
  const [note, setNote] = useState('')
  const timer = useRef(0)

  useEffect(() => {
    try { history.replaceState({ route: initial, idx: 0 }, '') } catch { /* 履歴が使えない環境でも動かす */ }
    const pop = (e: PopStateEvent) => {
      const s = e.state as { route: Route; idx: number } | null
      if (!s) return
      const dir = s.idx < idx.current ? -1 : 1
      idx.current = s.idx
      setState({ route: s.route, idx: s.idx, dir })
    }
    addEventListener('popstate', pop)
    return () => removeEventListener('popstate', pop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const go = useCallback<Nav['go']>((route, opt) => {
    const next = opt?.replace ? idx.current : idx.current + 1
    try { history[opt?.replace ? 'replaceState' : 'pushState']({ route, idx: next }, '') } catch { /* 同上 */ }
    idx.current = next
    setState({ route, idx: next, dir: 1 })
  }, [])
  const back = useCallback(() => { if (idx.current > 0) history.back(); else go({ name: 'home' }, { replace: true }) }, [go])
  const toast = useCallback((text: string) => {
    setNote(text); clearTimeout(timer.current); timer.current = window.setTimeout(() => setNote(''), 3200)
  }, [])

  return (
    <Ctx.Provider value={{ ...state, go, back, picked, setPicked, toast }}>
      {children}
      <div role="status" aria-live="polite" className="toast" data-on={note ? '' : undefined}>{note}</div>
    </Ctx.Provider>
  )
}
