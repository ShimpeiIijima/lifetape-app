/* 紙テープの手書きの書体。設定で選べる（真平 12/27 23:53「全てダウンロードして設定から変更できるように」）。
   4つともアプリに同梱するが、読み込むのは選んでいる書体だけ（設定の画面で見本を出す時だけ4つとも読む）。開く速さに響かせないため。
   書体はどれも SIL Open Font License 1.1（public/OFL-*.txt）。 */
import { useEffect } from 'react'
import { HANDS, HAND_DEFAULT, type HandKey } from './config'
import { useSettings } from './db'

const LOAD: Record<HandKey, () => Promise<unknown>> = {
  kurenaido: () => import('@fontsource/zen-kurenaido/400.css'),
  yomogi: () => import('@fontsource/yomogi/400.css'),
  yujiboku: () => import('@fontsource/yuji-boku/400.css'),
  yusei: () => import('@fontsource/yusei-magic/400.css'),
}
export const handOf = (k: string | undefined) => HANDS.find(h => h.key === k) ?? HANDS.find(h => h.key === HAND_DEFAULT)!
export const loadHand = (k: HandKey) => LOAD[k]().catch(() => { /* 読めない時は代わりの書体で出る */ })
export const loadAllHands = () => { for (const h of HANDS) loadHand(h.key) }

/** 選んでいる書体を読み込み、紙テープの文字に効かせる（CSS の --hand-*）。アプリに1つだけ置く */
export function useHand() {
  const key = handOf(useSettings()?.hand).key
  useEffect(() => {
    const h = handOf(key), root = document.documentElement.style
    loadHand(h.key)
    root.setProperty('--hand-font', '"' + h.family + '"')
    root.setProperty('--hand-stroke', h.stroke + 'px')
    root.setProperty('--hand-scale', String(h.scale))
  }, [key])
}
