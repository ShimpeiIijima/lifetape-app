/* 使い始めの10問と、その答えを★の記録と並べて見る画面。診断や採点は出さない。読み取りは本人に任せる。 */
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { NEUTRAL, QUESTIONS, SCALES, toneOf, decadeOf } from '../config'
import { setKV, useIntro, useItems, type Item } from '../db'
import { titleOf } from '../lib'
import { useNav } from '../nav'
import { Dots } from '../Scales'
import { Radar } from '../Radar'
import { Btn, Head, Sub, Title } from '../ui'

const textOf = (q: (typeof QUESTIONS)[number], n: number | undefined) => (n === undefined ? '' : n < 0 ? NEUTRAL : q.options[n] ?? '')

export function Intro() {
  const { go } = useNav()
  const saved = useIntro()
  const [at, setAt] = useState<number | null>(null), [hot, setHot] = useState<number | null>(null)
  const busy = useRef(false)
  if (!saved) return null
  const first = QUESTIONS.findIndex(q => saved[q.key] === undefined)
  const i = at ?? (first < 0 ? 0 : first), q = QUESTIONS[i]
  const pick = async (n: number) => {
    await setKV('intro', { ...saved, [q.key]: n })
    if (i + 1 < QUESTIONS.length) setAt(i + 1)
    else go({ name: 'answers' }, { replace: true })
  }
  const choose = (n: number) => { if (busy.current) return; busy.current = true; setHot(n); setTimeout(() => { busy.current = false; setHot(null); pick(n) }, 320) }
  const on = (n: number) => (hot ?? saved[q.key]) === n
  const real = q.options.map((o, n) => [o, n] as [string, number])
  const opts: [string, number][] = real.length === 2 ? [real[0], [NEUTRAL, -1], real[1]] : [...real, [NEUTRAL, -1]]
  return (
    <div className="intro" style={{ '--h': 35 + i * 30 } as React.CSSProperties}>
      <header>
        {i > 0 ? <button type="button" className="nav" onClick={() => setAt(i - 1)} aria-label="前の問いへ"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button> : <span className="nav" />}
        <div className="bar" role="img" aria-label={(i + 1) + ' / ' + QUESTIONS.length}><i style={{ width: ((i + 1) / QUESTIONS.length) * 100 + '%' }} /></div>
        <button type="button" className="later" onClick={() => go({ name: 'home' }, { replace: true })}>あとで続ける</button>
      </header>
      <motion.section key={q.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
        <p className="count">{i + 1} / {QUESTIONS.length}</p>
        <h1>{q.ask ? q.ask : 'どちらが近いですか。'}</h1>
        {/* 「どちらとも言えない」も同じ大きさの選択肢。二択の問いでは真ん中に置く */}
        <div className="opts" data-n={opts.length} role="group" aria-label={q.ask ?? 'どちらが近いですか'}>
          {opts.map(([o, n]) => <button key={n} type="button" className={'opt' + (n < 0 ? ' mid' : '')} aria-pressed={on(n)} onClick={() => choose(n)}>{o}</button>)}
        </div>
      </motion.section>
    </div>
  )
}

export function Answers() {
  const { go } = useNav()
  const saved = useIntro(), items = useItems()
  if (!saved || !items) return null
  const answered = QUESTIONS.some(q => saved[q.key] !== undefined)
  const rated = items.filter(x => SCALES.some(sc => (x.scales?.[sc.key] ?? 0) > 0))
  return (
    <div className="answers">
      <Title>分析</Title>
      <Head>思っている自分と、経験</Head>
      <Sub>最初の10問から見立てた自分と、経験に付けた★の平均を重ねています。見立ては好みを点に読み替えた目安です。差をどう読むかは、ご自身で決めてください。</Sub>
      {answered ? <Radar answers={saved} items={items} /> : <><Sub>最初の10問に答えると、ここにグラフが出ます。</Sub><Btn onClick={() => go({ name: 'intro' })}>最初の10問に答える</Btn></>}
      {rated.length < 3 ? <Sub>{rated.length ? '経験がまだ ' + rated.length + ' 件なので、平均は１件ごとに大きく動きます。' : '経験に★を付けると、ここに重なります。'}</Sub> : null}
      <Head>経験の登録数</Head>
      <Counts items={items} />
      <Head>最初の10問の答え</Head>
      <div className="card mt-4 px-5 py-2">
        {QUESTIONS.map((q, i) => (
          <div key={q.key} className="flex items-baseline gap-3 py-2.5">
            <span className="t-cap w-6 flex-none">{i + 1}</span>
            <span className="min-w-0 flex-1">{q.ask ? <span className="t-cap block">{q.ask}</span> : null}<b className={saved[q.key] === undefined ? 'text-muted !font-normal' : ''}>{textOf(q, saved[q.key]) || 'まだ答えていません'}</b></span>
          </div>
        ))}
      </div>
      <Btn kind="line" onClick={() => go({ name: 'intro' })}>{answered ? '答え直す' : '最初の10問に答える'}</Btn>
      <Head>経験に付けた★</Head>
      {rated.length ? (
        <div className="startable card mt-3">
          <table>
            <thead><tr><th />{SCALES.map(sc => <th key={sc.key}>{sc.label}</th>)}</tr></thead>
            <tbody>
              {rated.map(x => (
                <tr key={x.id}>
                  <th><button type="button" onClick={() => go({ name: 'detail', id: x.id })}><i style={{ background: toneOf(decadeOf(x.year)) }} />{x.year}　{titleOf(x)}</button></th>
                  {SCALES.map(sc => <td key={sc.key}>{(x.scales?.[sc.key] ?? 0) > 0 ? <Dots v={x.scales![sc.key]} /> : <span className="t-cap">{x.scales?.[sc.key] === 0 ? '当てはまらない' : '—'}</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Sub>★を付けた経験は、まだありません。経験を足して★を付けると、ここに並びます。</Sub>}
    </div>
  )
}

/* 経験の登録数：登録した年・月ごとの件数（登録日 created で数える） */
function Counts({ items }: { items: Item[] }) {
  const [unit, setUnit] = useState<'month' | 'year'>('month')
  const m = new Map<string, number>()
  for (const x of items) { const k = String(x.created ?? '').slice(0, unit === 'month' ? 7 : 4); if (k) m.set(k, (m.get(k) ?? 0) + 1) }
  const rows = [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)), max = Math.max(1, ...rows.map(r => r[1]))
  const label = (k: string) => (unit === 'month' ? k.slice(0, 4) + '年' + +k.slice(5, 7) + '月' : k + '年')
  return (
    <div className="countbox">
      <div className="flex items-center justify-between gap-4">
        <p className="counts">これまでに <b>{items.length}</b> 件</p>
        <div className="flex gap-2" role="group" aria-label="数え方">
          <button type="button" className="chip" aria-pressed={unit === 'month'} onClick={() => setUnit('month')}>月ごと</button>
          <button type="button" className="chip" aria-pressed={unit === 'year'} onClick={() => setUnit('year')}>年ごと</button>
        </div>
      </div>
      {rows.length ? (
        <ul className="mt-3">
          {rows.map(([k, n]) => <li key={k}><span>{label(k)}</span><i><u style={{ width: (n / max) * 100 + '%' }} /></i><b>{n} 件</b></li>)}
        </ul>
      ) : <Sub>経験を足すと、登録した月ごとの件数がここに出ます。</Sub>}
    </div>
  )
}
