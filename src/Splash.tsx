/* 開いた時のカセットと装置の動き（真平 12/27 21:53 カード「この形で進める」）。値は design/assets/deck/README.md と open-motion.css。
   白地の幕に装置が現れ、カセットが上から収まり、再生キーが下がってリールと軸が回り、LIFETAPE の文字が出て、幕が引く。
   はじめての人（まだ「はじめる」を押していない）には約3.6秒の版、2回目からは約1.7秒の短い版を毎回。
   画面を押すかキーを押すと0.25秒で幕を引く。動きを減らす設定の人には出さない。音は出さない。
   画像の読み込みが0.6秒を超えたら、幕を出さずに次の画面へ。 */
import { useEffect, useState } from 'react'
import { Deck, DECK_IMAGES } from './Cassette'
import { DECK } from './config'

const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true } }

export function Splash({ first }: { first: boolean }) {
  const [state, setState] = useState<'wait' | 'play' | 'out' | 'skip' | 'done'>(() => (calm() ? 'done' : 'wait'))
  const [run, setRun] = useState(!first)
  useEffect(() => {
    if (state === 'wait') {
      let live = true
      Promise.all(DECK_IMAGES.map(src => new Promise<void>((ok, ng) => { const im = new Image(); im.onload = () => ok(); im.onerror = () => ng(); im.src = src })))
        .then(() => { if (live) setState(s => (s === 'wait' ? 'play' : s)) }, () => { if (live) setState('done') })
      const t = setTimeout(() => setState(s => (s === 'wait' ? 'done' : s)), 600)
      return () => { live = false; clearTimeout(t) }
    }
    if (state === 'play') {
      const total = first ? DECK.first : DECK.again
      const k = first ? setTimeout(() => setRun(true), 1350) : undefined
      const t = setTimeout(() => setState('out'), total - 720)
      const skip = () => setState('skip')
      addEventListener('pointerdown', skip); addEventListener('keydown', skip)
      return () => { clearTimeout(k); clearTimeout(t); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip) }
    }
    if (state === 'out') { const t = setTimeout(() => setState('done'), 720); return () => clearTimeout(t) }
    if (state === 'skip') { const t = setTimeout(() => setState('done'), 250); return () => clearTimeout(t) }
  }, [state, first])
  if (state === 'done' || state === 'wait') return null
  return (
    <div className={'splash ' + (first ? 'first' : 'again') + ' ' + state} aria-hidden="true">
      <div className="cam"><Deck dec={null} play={run} /></div>
      <div className="mark">LIFETAPE</div>
    </div>
  )
}
