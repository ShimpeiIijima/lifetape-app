/* 見立て（10問からの換算）と、経験に付けた★の平均を重ねる八角形のグラフ。
   差は見せるだけ。診断や評価の言葉は出さず、読み取りは本人に任せる。 */
import { INTRO_BASE, INTRO_EFFECTS, QUESTIONS, SCALES } from './config'
import type { Item } from './db'

/** 10問の答えから、項目ごとの見立て（1〜5）を出す。まだ1問も関わる問いに答えていない項目は null */
export function selfView(answers: Record<string, number>) {
  const out: Record<string, number | null> = {}
  for (const sc of SCALES) {
    let v = INTRO_BASE, touched = false
    for (const q of QUESTIONS) {
      const n = answers[q.key], fx = INTRO_EFFECTS[q.key]
      if (n === undefined || !fx?.some(e => sc.key in e)) continue
      touched = true
      if (n >= 0) v += fx[n]?.[sc.key] ?? 0
    }
    out[sc.key] = touched ? Math.min(5, Math.max(1, v)) : null
  }
  return out
}
/** 経験の★の平均。「当てはまらない」(0) と空は数えない */
export function expView(items: Item[]) {
  const out: Record<string, { avg: number | null; n: number }> = {}
  for (const sc of SCALES) {
    const vs = items.map(x => x.scales?.[sc.key] ?? 0).filter(v => v > 0)
    out[sc.key] = { avg: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null, n: vs.length }
  }
  return out
}

const R = 118, CX = 190, CY = 170
const at = (i: number, v: number) => {
  const a = (Math.PI * 2 * i) / SCALES.length - Math.PI / 2, r = (R * v) / 5
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const
}
const path = (vs: (number | null)[]) => vs.map((v, i) => at(i, v ?? 0).map(n => n.toFixed(1)).join(',')).join(' ')

export function Radar({ answers, items }: { answers: Record<string, number>; items: Item[] }) {
  const self = selfView(answers), exp = expView(items)
  const sv = SCALES.map(sc => self[sc.key]), ev = SCALES.map(sc => exp[sc.key].avg)
  const hasSelf = sv.some(v => v !== null), hasExp = ev.some(v => v !== null)
  const rated = items.filter(x => SCALES.some(sc => (x.scales?.[sc.key] ?? 0) > 0)).length
  const fmt = (v: number | null) => (v === null ? '—' : (Math.round(v * 10) / 10).toFixed(1))
  return (
    <div className="radar" data-self={JSON.stringify(self)}>
      <div className="fig">
        <svg viewBox="0 0 380 340" role="img" aria-label="見立てと、経験の★の平均を重ねたグラフ。数値は下の表にあります。">
          {[1, 2, 3, 4, 5].map(k => <polygon key={k} className="ring" points={path(SCALES.map(() => k))} />)}
          {SCALES.map((sc, i) => { const [x, y] = at(i, 5); return <line key={sc.key} className="ring" x1={CX} y1={CY} x2={x} y2={y} /> })}
          {hasExp ? <polygon className="exp" points={path(ev)} /> : null}
          {hasSelf ? <polygon className="self" points={path(sv)} /> : null}
          {hasExp ? ev.map((v, i) => v === null ? null : <circle key={i} className="expdot" cx={at(i, v)[0]} cy={at(i, v)[1]} r="3.5" />) : null}
          {SCALES.map((sc, i) => {
            const [x, y] = at(i, 6.15)
            return <text key={sc.key} x={x} y={y} textAnchor={Math.abs(x - CX) < 8 ? 'middle' : x > CX ? 'start' : 'end'} dominantBaseline="middle">{sc.label}</text>
          })}
        </svg>
        <ul className="legend">
          <li><i className="self" />10問からの見立て（目安）</li>
          <li><i className="exp" />経験の★の平均（{rated} 件）</li>
        </ul>
      </div>
      <table>
        <thead><tr><th /><th>見立て</th><th>経験</th><th>差</th><th>件数</th></tr></thead>
        <tbody>
          {SCALES.map(sc => {
            const s = self[sc.key], e = exp[sc.key].avg, d = s !== null && e !== null ? e - s : null
            return <tr key={sc.key}><th>{sc.label}</th><td>{fmt(s)}</td><td>{fmt(e)}</td><td>{d === null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(Math.round(d * 10) / 10).toFixed(1)}</td><td>{exp[sc.key].n}</td></tr>
          })}
        </tbody>
      </table>
    </div>
  )
}
