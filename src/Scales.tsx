/* 経験を評価する指標の部品：表示（★の並び）。入力は screens/Record.tsx。合計や診断は出さない。 */
import { ASPECTS, SCALES } from './config'
import type { Item } from './db'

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

/* ---- ★にしない「種類」の表示。項目は config.ts の ASPECTS。入力は screens/Record.tsx ---- */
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
