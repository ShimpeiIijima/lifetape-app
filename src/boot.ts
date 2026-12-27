/* 開いてすぐの白い幕と、進み具合のバー（index.html の #boot と #bootbar）。
   バーは1本だけで、アプリの本体が届く前から、開いた時のカセットの動きが終わるまで同じ場所に出し続ける。
   新しい版の受け取りもここ（真平 12/28「起動後にもう一度読み込み画面が表示される」）。 */
import { registerSW } from 'virtual:pwa-register'

const bar = () => document.getElementById('bootbar')

/** バーを to（0〜1）まで、ms ミリ秒かけて同じ速さで進める。戻りはしない */
let at = 0.04
export function progress(to: number, ms = 200) {
  const b = bar(), fill = b?.firstElementChild as HTMLElement | null
  if (!b || !fill || to <= at) return
  at = Math.min(1, to)
  fill.style.transitionDuration = ms + 'ms'
  fill.style.transform = 'scaleX(' + at + ')'
  b.setAttribute('aria-valuenow', String(Math.round(at * 100)))
}
/** 白い幕だけを外す（開いた時の動きが自分の幕を出した後） */
export function liftVeil() { document.getElementById('boot')?.remove() }
/** バーを消していく */
export function fadeBar() { bar()?.classList.add('gone') }
/** 幕もバーも片づける */
export function endBoot() { liftVeil(); bar()?.remove() }

/* 新しい版は裏で受け取り、次に開いた時から使う。開いている途中のページは読み直さない
   （前は受け取った時点で読み直していたので、公開の直後は開いた時の動きが2回出て、書いている途中でも画面が戻った） */
registerSW({ immediate: true, onNeedReload() {} })

/* 何かの理由で画面が出てこなかった時も、幕を出したままにしない */
setTimeout(endBoot, 10000)
