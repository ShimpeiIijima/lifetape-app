/* 開いた時のカセットと装置の動き（真平 12/27 21:53 カード「この形で進める」）。値は design/assets/deck/README.md と open-motion.css。
   白地の幕に装置が現れ、カセットが上から収まり、再生キーが下がってリールと軸が回り、LIFETAPE の文字が出て、幕が引く。
   はじめての人（まだ「はじめる」を押していない）には約3.6秒の版、2回目からは約1.7秒の短い版を毎回。
   画面を押すかキーを押すと0.25秒で幕を引く。動きを減らす設定の人には出さない。音は出さない。
   進み具合のバー（真平 12/28）：開いてすぐの白い幕から動きの終わりまで、下の同じ場所に1本だけ出す（boot.ts）。
   はじめの3割は実際の読み込み（アプリ本体と装置の写真5枚）が1つ済むごとに進み、残りは動きの長さに合わせて同じ速さで進み、端まで来たら幕が引く。
   HIG の進行状況インジケータ：長さがわかるなら確定型、進み方をならす、動かし続ける、いつも同じ場所。
   読み込みが2.5秒を超えたら、動きは出さずに次の画面へ。動きを減らす設定の人は、読み込みが済んだらすぐ次の画面へ。 */
import { useEffect, useState } from 'react'
import { Deck, DECK_IMAGES } from './Cassette'
import { DECK } from './config'
import { endBoot, fadeBar, liftVeil, progress } from './boot'

const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true } }

export function Splash({ first }: { first: boolean }) {
  const [state, setState] = useState<'wait' | 'play' | 'out' | 'skip' | 'done'>('wait')
  const [run, setRun] = useState(!first)
  useEffect(() => {
    if (state === 'wait') {
      let live = true, n = 0
      const quiet = calm()
      const parts = (quiet ? [] : DECK_IMAGES.map(src => new Promise<void>((ok, ng) => { const im = new Image(); im.onload = () => ok(); im.onerror = () => ng(); im.src = src })))
      parts.forEach(p => p.then(() => { n++; if (live) progress(0.1 + 0.2 * n / parts.length, 120) }, () => {}))
      Promise.all(parts).then(() => { if (live) setState(s => (s === 'wait' ? (quiet ? 'done' : 'play') : s)) }, () => { if (live) setState('done') })
      const t = setTimeout(() => setState(s => (s === 'wait' ? 'done' : s)), 2500)
      return () => { live = false; clearTimeout(t) }
    }
    if (state === 'play') {
      const total = first ? DECK.first : DECK.again
      liftVeil(); progress(1, total - 720)
      const k = first ? setTimeout(() => setRun(true), 1350) : undefined
      const t = setTimeout(() => setState('out'), total - 720)
      const skip = () => setState('skip')
      addEventListener('pointerdown', skip); addEventListener('keydown', skip)
      return () => { clearTimeout(k); clearTimeout(t); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip) }
    }
    if (state === 'out') { fadeBar(); const t = setTimeout(() => setState('done'), 720); return () => clearTimeout(t) }
    if (state === 'skip') { fadeBar(); const t = setTimeout(() => setState('done'), 250); return () => clearTimeout(t) }
    if (state === 'done') endBoot()
  }, [state, first])
  if (state === 'done' || state === 'wait') return null
  return (
    <div className={'splash ' + (first ? 'first' : 'again') + ' ' + state} aria-hidden="true">
      <div className="cam"><Deck dec={null} play={run} /></div>
      <div className="mark">LIFETAPE</div>
    </div>
  )
}
