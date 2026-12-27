/* 経験を評価する指標の部品：入力（5段階のタップ）と、表示（点の並び）。合計や診断は出さない。 */
import { SCALES } from './config'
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
            <b>{sc.label}</b>
            <button type="button" className="na" aria-pressed={value[sc.key] === 0} onClick={() => set(sc.key, 0)}>当てはまらない</button>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" className="step" aria-pressed={value[sc.key] === n} aria-label={sc.label + ' ' + n} onClick={() => set(sc.key, n)}>{n}</button>
            ))}
          </div>
          <div className="t-cap mt-1.5 flex justify-between gap-3"><span>{sc.low}</span><span className="text-right">{sc.high}</span></div>
        </div>
      ))}
    </div>
  )
}

export const hasScales = (x: Item) => !!x.scales && SCALES.some(sc => x.scales![sc.key] !== undefined)

/** 1つの値を5つの点で見せる。0 は「当てはまらない」、未回答は線 */
export function Dots({ v }: { v: number | undefined }) {
  if (v === undefined) return <span className="t-cap" aria-label="未回答">―</span>
  if (v === 0) return <span className="t-cap">当てはまらない</span>
  return (
    <span className="dots" role="img" aria-label={v + ' / 5'}>
      {[1, 2, 3, 4, 5].map(n => <i key={n} data-on={n <= v ? '' : undefined} />)}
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
          <span className="t-cap text-center !font-bold">{sc.label}</span>
          <span className="justify-self-end"><Dots v={b.scales?.[sc.key]} /></span>
        </div>
      ))}
    </div>
  )
}
