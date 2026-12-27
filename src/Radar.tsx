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
const pt = (i: number, v: number) => at(i, v).map(n => n.toFixed(1)).join(',')
const path = (vs: number[]) => vs.map((v, i) => pt(i, v)).join(' ')
/* 値のない項目は、中心（いちばん低い点）に落とさない。値のある隣どうしだけを線でつなぎ、値のない所で線を切る。
   全部の項目に値がある時は、ひと続きの八角形になる。両隣に値のない項目は、点だけ打つ */
function Shape({ vs, cls }: { vs: (number | null)[]; cls: string }) {
  if (vs.every(v => v !== null)) return <polygon className={cls} points={path(vs as number[])} />
  const n = vs.length
  return <>{vs.map((v, i) => {
    const w = vs[(i + 1) % n], u = vs[(i + n - 1) % n]
    if (v === null) return null
    if (w !== null) return <polyline key={i} className={cls + ' open'} points={pt(i, v) + ' ' + pt((i + 1) % n, w)} />
    return u === null ? <circle key={i} className={cls + ' lone'} cx={at(i, v)[0]} cy={at(i, v)[1]} r="3" /> : null
  })}</>
}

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
          {hasExp ? <Shape vs={ev} cls="exp" /> : null}
          {hasSelf ? <Shape vs={sv} cls="self" /> : null}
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
      <div>
      <p className="readnote">差は、経験に付けた★から、10問で選んだ好みを引いた数です。良し悪しを表すものではありません。</p>
      <table>
        <thead><tr><th /><th>10問の好み</th><th>経験の★</th><th>差</th><th>件数</th></tr></thead>
        <tbody>
          {SCALES.map(sc => {
            const s = self[sc.key], e = exp[sc.key].avg, d = s !== null && e !== null ? e - s : null
            return <tr key={sc.key}><th>{sc.label}</th><td>{fmt(s)}</td><td>{fmt(e)}</td><td>{d === null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(Math.round(d * 10) / 10).toFixed(1)}</td><td>{exp[sc.key].n}</td></tr>
          })}
        </tbody>
      </table>
      </div>
    </div>
  )
}
