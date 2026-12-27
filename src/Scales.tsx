/* 経験を評価する指標の部品：入力（★5つのタップ）と、表示（★の並び）。合計や診断は出さない。 */
import { ASPECTS, SCALES } from './config'
import { useState } from 'react'
import { useItems } from './db'
import type { Item } from './db'

export function ScaleInput({ value, onChange }: { value: Record<string, number>; onChange: (v: Record<string, number>) => void }) {
  const set = (key: string, n: number) => {
    const next = { ...value }
    if (next[key] === n) delete next[key]; else next[key] = n
    onChange(next)
  }
  return (
    <div className="scales mt-2 grid gap-3 min-[900px]:grid-cols-2">
      {SCALES.map(sc => (
        <div key={sc.key} className="card px-4 py-3" role="group" aria-label={sc.label}>
          <div className="flex items-baseline justify-between gap-3">
            <b>{sc.ask}</b>
            <button type="button" className="na" aria-pressed={value[sc.key] === 0} onClick={() => set(sc.key, 0)}>当てはまらない</button>
          </div>
          <div className="stars mt-1 flex gap-1">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" className="star" data-on={(value[sc.key] ?? 0) >= n ? '' : undefined} aria-pressed={value[sc.key] === n} aria-label={sc.label + ' ★' + n} onClick={() => set(sc.key, n)}>★</button>
            ))}
          </div>
          <div className="t-cap mt-1 flex justify-between gap-3"><span>★1 {sc.low}</span><span className="text-right">★5 {sc.high}</span></div>
        </div>
      ))}
    </div>
  )
}

export const hasScales = (x: Item) => !!x.scales && SCALES.some(sc => x.scales![sc.key] !== undefined)

/** 1つの値を★5つで見せる。0 は「当てはまらない」、未回答は線 */
export function Dots({ v }: { v: number | undefined }) {
  if (v === undefined) return <span className="t-cap" aria-label="未回答">―</span>
  if (v === 0) return <span className="t-cap">当てはまらない</span>
  return (
    <span className="dots" role="img" aria-label={'★' + v + '（5つのうち）'}>
      {[1, 2, 3, 4, 5].map(n => <i key={n} data-on={n <= v ? '' : undefined}>★</i>)}
    </span>
  )
}
/** 経験の詳細に出す一覧 */
export function ScaleView({ x }: { x: Item }) {
  if (!hasScales(x)) return null
  return (
    <div className="scaleview glass mt-3 px-5 py-4">
      {SCALES.filter(sc => x.scales![sc.key] !== undefined).map(sc => (
        <div key={sc.key} className="flex min-h-[40px] items-center justify-between gap-4 border-b border-edge last:border-0">
          <span className="font-semibold">{sc.label}</span><Dots v={x.scales![sc.key]} />
        </div>
      ))}
    </div>
  )
}
/** 比べる画面：2つの経験の値を並べる。読み取りは本人に任せる */
export function ScaleCompare({ a, b }: { a: Item; b: Item }) {
  if (!hasScales(a) && !hasScales(b)) return null
  return (
    <div className="scalecompare card col-span-2 mt-2 px-4 py-2">
      {SCALES.filter(sc => a.scales?.[sc.key] !== undefined || b.scales?.[sc.key] !== undefined).map(sc => (
        <div key={sc.key} className="grid min-h-[44px] grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-edge last:border-0">
          <span className="justify-self-start"><Dots v={a.scales?.[sc.key]} /></span>
          <span className="t-cap text-center !font-semibold">{sc.label}</span>
          <span className="justify-self-end"><Dots v={b.scales?.[sc.key]} /></span>
        </div>
      ))}
    </div>
  )
}

/* ---- 2ページ目：★にしない「種類」。項目は config.ts の ASPECTS ---- */
export function KindInput({ value, onChange }: { value: Record<string, string[]>; onChange: (v: Record<string, string[]>) => void }) {
  const items = useItems()
  const [text, setText] = useState<Record<string, string>>({})
  if (!ASPECTS.length) return null
  const put = (key: string, next: string[]) => {
    const all = { ...value, [key]: next }
    if (!next.length) delete all[key]
    onChange(all)
  }
  return (
    <div className="kinds mt-6">
      <b className="block">２ページ目　どんな経験だったか</b>
      <small className="t-cap block">★では表せない部分です。飛ばして、後から付けても構いません。</small>
      {ASPECTS.map(a => {
        const cur = value[a.key] ?? [], full = !!a.max && cur.length >= a.max
        /* 自分で足す項目の候補：これまでの経験に付けた札（よく使った順）と、いま付けている札 */
        const count = new Map<string, number>()
        if (a.free) for (const x of items ?? []) for (const o of x.aspects?.[a.key] ?? []) count.set(o, (count.get(o) ?? 0) + 1)
        const options = a.free ? [...new Set([...cur, ...[...count.keys()].sort((p, q) => count.get(q)! - count.get(p)!)])] : a.options
        const toggle = (o: string) => put(a.key, cur.includes(o) ? cur.filter(c => c !== o) : a.multi ? (full ? cur : [...cur, o]) : [o])
        const add = () => {
          const t = (text[a.key] ?? '').trim().slice(0, 24)
          if (!t || full) return
          if (!cur.includes(t)) put(a.key, [...cur, t])
          setText({ ...text, [a.key]: '' })
        }
        return (
          <div key={a.key} className="card mt-3 px-4 py-3" role="group" aria-label={a.label}>
            <b>{a.label}</b>
            {a.hint ? <small className="t-cap block">{a.hint}</small> : null}
            {options.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {options.map(o => <button key={o} type="button" className="chip" aria-pressed={cur.includes(o)} disabled={full && !cur.includes(o)} onClick={() => toggle(o)}>{o}</button>)}
              </div>
            ) : null}
            {a.free ? (
              <div className="mt-2 flex gap-2">
                <input className="input !mt-0 flex-1" id={'tag-' + a.key} aria-label={a.label + 'を自分の言葉で足す'} placeholder={full ? '３つ付いています' : '自分の言葉で短く'} maxLength={24} disabled={full}
                  value={text[a.key] ?? ''} onChange={e => setText({ ...text, [a.key]: e.target.value })}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
                <button type="button" className="chip" disabled={full || !(text[a.key] ?? '').trim()} onClick={add}>足す</button>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
export function KindView({ x }: { x: Item }) {
  const rows = ASPECTS.filter(a => x.aspects?.[a.key]?.length)
  if (!rows.length) return null
  return (
    <div className="card mt-3 px-5 py-2">
      {rows.map(a => <div key={a.key} className="flex items-baseline justify-between gap-4 py-2"><span className="font-semibold">{a.label}</span><span className="text-right">{x.aspects![a.key].join('・')}</span></div>)}
    </div>
  )
}
export function KindCompare({ a, b }: { a: Item; b: Item }) {
  const rows = ASPECTS.filter(k => a.aspects?.[k.key]?.length || b.aspects?.[k.key]?.length)
  if (!rows.length) return null
  return (
    <div className="card mt-3 px-5 py-2">
      {rows.map(k => (
        <div key={k.key} className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3 py-2">
          <span>{a.aspects?.[k.key]?.join('・') ?? '—'}</span><span className="t-cap !font-semibold">{k.label}</span><span className="text-right">{b.aspects?.[k.key]?.join('・') ?? '—'}</span>
        </div>
      ))}
    </div>
  )
}
