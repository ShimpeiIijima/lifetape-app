/* 人に話してみる：相手に見せる１枚の画像を作る。画像は本人が自分で送った相手にだけ届く。 */
import { useEffect, useRef, useState } from 'react'
import { WORDS, decadeOf, toneOf } from '../config'
import { lastOf, sideOf, useAxes, useItems, useSettings, type Item } from '../db'
import { ageText, titleOf } from '../lib'
import { useNav, type Route } from '../nav'
import { zen } from '../same'
import { BackBtn, Btn, Sub, Title } from '../ui'

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number, max: number) {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let cur = ''
    for (const ch of para) { if (c.measureText(cur + ch).width > w) { lines.push(cur); cur = ch } else cur += ch }
    lines.push(cur)
  }
  const cut = lines.length > max
  lines.slice(0, max).forEach((l, i) => c.fillText(cut && i === max - 1 ? l.slice(0, -1) + '…' : l, x, y + i * lh))
  return y + Math.min(lines.length, max) * lh
}

export default function Share({ route }: { route: Extract<Route, { name: 'share' }> }) {
  const { go, back, toast } = useNav()
  const items = useItems(), axes = useAxes(), st = useSettings()
  const ref = useRef<HTMLCanvasElement>(null)
  const [withText, setWithText] = useState(true)
  const a = route.kind === 'axis' ? axes?.find(x => x.id === route.id) : undefined
  const xs = (items ? (a ? a.ids : route.kind === 'pair' ? route.ids : []).map(id => items.find(x => x.id === id)).filter(Boolean) : []) as Item[]
  const ok = route.kind === 'axis' ? !!a : xs.length >= 2
  const birth = st?.birth

  useEffect(() => {
    const cv = ref.current
    if (!cv || !ok) return
    const c = cv.getContext('2d')!, F = '"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif', M = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, 1080, 1350)
    c.textBaseline = 'top'
    c.fillStyle = '#16150f'; c.font = '700 26px ' + F
    c.fillText('L I F E T A P E', 70, 62)
    let y = 124
    if (a) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(60, y, 960, 400, 28); c.fill()
      c.fillStyle = '#6b675f'; c.font = '28px ' + F; c.fillText(sideOf(a) === 'care' ? 'いまの、自分の基準（気をつけたいこと）' : 'いまの、自分の基準', 104, y + 40)
      c.fillStyle = '#16150f'; c.font = '700 48px ' + M
      const end = wrap(c, lastOf(a).body, 104, y + 96, 872, 70, 3)
      if (a.next) { c.font = '30px ' + F; wrap(c, '次にやるなら：' + a.next, 104, Math.max(end + 14, y + 318), 872, 44, 1) }
      y += 440
    }
    /* 並べた数だけ列に分ける。3つ以上は列が細くなるので、文字を少し小さくする */
    const cols = Math.max(1, xs.length), colW = (960 - 30 * (cols - 1)) / cols, bodyMax = a ? 5 : 8, z = cols > 2 ? 0.8 : 1
    xs.forEach((x, i) => {
      const left = 60 + i * (colW + 30)
      c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(left, y, colW, 180, 24); c.fill()
      c.fillStyle = toneOf(decadeOf(x.year)); c.beginPath(); c.roundRect(left, y, 14, 180, [24, 0, 0, 24]); c.fill()
      c.fillStyle = '#6b675f'; c.font = '26px ' + F; c.fillText(x.year + '年' + (ageText(birth, x.year) ? '　' + ageText(birth, x.year) : ''), left + 40, y + 30)
      c.fillStyle = '#16150f'; c.font = '700 ' + 34 * z + 'px ' + F; wrap(c, titleOf(x), left + 40, y + 72, colW - 70, 46 * z, 2)
      if (withText) {
        let yy = y + 210
        for (const [k, col] of [['good', '#1f6b5c'], ['hard', '#a23a22']] as const) {
          if (!x[k]) continue /* 書いていない欄は載せない */
          c.fillStyle = col; c.font = '700 26px ' + F; c.fillText(WORDS[k], left + 8, yy)
          c.font = 27 * z + 'px ' + F; c.fillStyle = '#16150f'
          yy = wrap(c, x[k], left + 8, yy + 44, colW - 16, 40 * z, bodyMax) + 26
        }
      }
    })
    c.fillStyle = '#6b675f'; c.font = '24px ' + F
    c.fillText(!a && xs.length >= 2 ? 'この' + zen(xs.length) + 'つ、どこが似ていると思う？　話しながら聞かせてください。' : 'この言葉を読んで、思ったことを聞かせてください。', 60, 1275)
  }, [a, xs, ok, withText, birth])

  if (!items || !axes || !st) return null
  if (!ok) return (<><Title>見せる内容が見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'home' })}>ホームへ</Btn></>)
  const send = () => ref.current!.toBlob(async blob => {
    if (!blob) return toast('画像を作れませんでした')
    const file = new File([blob], 'lifetape.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return }
    } catch (e) { if ((e as Error).name === 'AbortError') return }
    const url = URL.createObjectURL(blob), el = document.createElement('a')
    el.href = url; el.download = 'lifetape.png'; document.body.appendChild(el); el.click(); el.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    toast('画像を保存しました')
  }, 'image/png')
  return (
    <>
      <BackBtn onClick={back} label="戻る" /><div className="pt-14" />
      <Title>話す相手に見せる１枚</Title>
      <Sub>この画像を見せながら、あの頃のことを話してみてください。話した後に、言葉を直せます。</Sub>
      <canvas ref={ref} id="sheet" width={1080} height={1350} aria-label="相手に見せる画像" className="mt-4 block w-full rounded-2xl shadow-[0_18px_40px_-18px_rgb(0_0_0/.5)]" />
      <label className="mt-4 flex min-h-[48px] items-center gap-3">
        <input id="wt" type="checkbox" className="h-6 w-6 accent-[var(--fg)]" checked={withText} onChange={e => setWithText(e.target.checked)} />
        {WORDS.good}・{WORDS.hard}の文章も載せる
      </label>
      <Btn onClick={send}>画像を共有・保存する</Btn>
      <Btn kind="line" onClick={() => (route.kind === 'axis' ? go({ name: 'axis', id: route.id, talk: true }) : go({ name: 'compare', ids: route.ids }))}>話した後で、言葉を{route.kind === 'axis' ? '直す' : '書く'}</Btn>
      <Sub>画像は、あなたが自分で送った相手にだけ届きます。アプリからどこかへ送ることはありません。</Sub>
    </>
  )
}
