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
