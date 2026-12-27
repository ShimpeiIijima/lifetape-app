/* 使い始めの10問と、その答えを★の記録と並べて見る画面。診断や採点は出さない。読み取りは本人に任せる。 */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { INTRO_LEAD, NEUTRAL, QUESTIONS, SCALES, toneOf, decadeOf } from '../config'
import { setKV, useIntro, useItems, useSettings, type Item } from '../db'
import { newRecord, titleOf } from '../lib'
import { useNav } from '../nav'
import { Dots } from '../Scales'
import { Radar } from '../Radar'
import { Btn, Head, Sub, Title } from '../ui'

const flat = (t: string) => t.replace(/\n/g, '')
const rise = (delay: number, dur = 0.6) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: dur, delay, ease: [0.2, 0.8, 0.2, 1] as const } })

/* 10問の前の案内。3画面を順に出し、最後は左上へ縮んで1問目につなぐ。クリック、Enter、スペースですぐ次へ */
function Lead({ onDone }: { onDone: () => void }) {
  const calm = useReducedMotion()
  const [n, setN] = useState(0)
  const next = () => setN(v => v + 1)
  useEffect(() => {
    if (n >= INTRO_LEAD.length) { const t = setTimeout(onDone, calm ? 0 : 560); return () => clearTimeout(t) }
    const t = setTimeout(next, calm ? 5000 : 3600)
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next() } }
    addEventListener('keydown', key)
    return () => { clearTimeout(t); removeEventListener('keydown', key) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, calm])
  const last = n === INTRO_LEAD.length - 1, cur = INTRO_LEAD[n]
  return (
    <div className="lead" onClick={next} role="button" tabIndex={0} aria-label="次へ">
      <AnimatePresence mode="wait">
        {cur ? (
          <motion.p key={n} className="col" style={{ transformOrigin: '0 0' }}
            exit={calm ? { opacity: 0 } : last ? { opacity: 0, y: '-20vh', scale: 0.4, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } } : { opacity: 0, y: -28, transition: { duration: 0.4 } }}>
            <motion.span {...(calm ? {} : rise(0.25, 0.9))}>{cur[0]}</motion.span>
            <motion.span className="tint" {...(calm ? {} : rise(1.15, 0.9))}>{cur[1]}</motion.span>
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

const textOf = (q: (typeof QUESTIONS)[number], n: number | undefined) => (n === undefined ? '' : n < 0 ? NEUTRAL : q.options[n] ?? '')

function Who() {
  const { toast } = useNav()
  const st = useSettings()
  const [v, setV] = useState('')
  const now = new Date().getFullYear()
  const done = async (birth: number | null) => { await setKV('settings', { ...st!, birth, asked: true }) }
  const next = () => { const b = +v; if (!(b >= 1920 && b <= now)) return toast('生まれた年は、西暦４けたで入れてください（例：1968）'); done(b) }
  return (
    <div className="intro who" style={{ '--h1': HUES[0][0], '--h2': HUES[0][1] } as React.CSSProperties}>
      <header><span className="nav" /><span /><button type="button" className="later" onClick={() => done(null)}>答えずに進む</button></header>
      <div className="body">
        <section className="col">
          <p className="count">はじめに</p>
          <h1>{'あなたが生まれたのは、\n何年ですか。'}</h1>
          <form className="whoform" onSubmit={e => { e.preventDefault(); next() }}>
            <label><input id="birth" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoFocus placeholder="1968" aria-label="生まれた年（西暦）" value={v} onChange={e => setV(e.target.value.replace(/[^0-9０-９]/g, '').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)))} /><span>年</span></label>
            <button type="submit" className="whogo" disabled={v.length < 4}>次へ</button>
          </form>
          <p className="whonote">西暦の４けたで入れてください（昭和43年なら 1968）。経験した時の年齢を出すために使います。この端末の中だけに残り、あとから設定で直せます。</p>
        </section>
      </div>
    </div>
  )
}

export function Intro() {
  const { go } = useNav()
  const saved = useIntro()
  const [at, setAt] = useState<number | null>(null), [hot, setHot] = useState<number | null>(null), [done, setDone] = useState(false)
  const busy = useRef(false)
  /* 案内は、まだ1問も答えていない時だけ。途中から再開する時は出さない */
  const [lead, setLead] = useState<boolean | null>(null)
  useEffect(() => { if (saved && lead === null) setLead(!QUESTIONS.some(x => saved[x.key] !== undefined)) }, [saved, lead])
  const st = useSettings()
  if (!saved || lead === null || !st) return null
  /* 10問の前に一度だけ、生まれた年を聞く（経験した時の年齢を出すため）。飛ばせる。設定でいつでも直せる */
  if (lead && !st.asked && !st.birth) return <Who />
  if (lead) return <div className="intro" style={{ '--h1': HUES[0][0], '--h2': HUES[0][1] } as React.CSSProperties}><Lead onDone={() => setLead(false)} /></div>
  const first = QUESTIONS.findIndex(q => saved[q.key] === undefined)
  const i = at ?? (first < 0 ? 0 : first), q = QUESTIONS[i]
  const pick = async (n: number) => {
    await setKV('intro', { ...saved, [q.key]: n })
    if (i + 1 < QUESTIONS.length) setAt(i + 1)
    else setDone(true) /* 答え終えたら、分析ではなく「経験を1つ足す」へ。答えを見る道も残す */
  }
  const choose = (n: number) => { if (busy.current) return; busy.current = true; setHot(n); setTimeout(() => { busy.current = false; setHot(null); pick(n) }, 400) }
  const on = (n: number) => (hot ?? saved[q.key]) === n
  const [h1, h2] = HUES[i % HUES.length]
  if (done) return (
    <div className="intro" style={{ '--h1': HUES[0][0], '--h2': HUES[0][1] } as React.CSSProperties}>
      <header><span /><span /><span /></header>
      <div className="body">
        <section className="col after">
          <motion.p className="count" {...rise(0)}>10問の答えを残しました</motion.p>
          <motion.h1 {...rise(0)}>{'つぎは、経験を１つ\n足してみましょう。'}</motion.h1>
          <div className="opts" data-n="2">
            <motion.button type="button" className="opt go" onClick={() => newRecord(go, 'exp')} {...rise(0.12)}><span>経験を足す</span><span className="arrow" aria-hidden="true">›</span></motion.button>
            <motion.button type="button" className="opt go mid" onClick={() => go({ name: 'answers' }, { replace: true })} {...rise(0.19)}><span>先に、10問の答えを見る</span><span className="arrow" aria-hidden="true">›</span></motion.button>
          </div>
        </section>
      </div>
    </div>
  )
  const ring = <span className="ring" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
  return (
    <div className="intro" style={{ '--h1': h1, '--h2': h2 } as React.CSSProperties}>
      <header>
        {i > 0 ? <button type="button" className="nav" onClick={() => setAt(i - 1)} aria-label="前の問いへ"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button> : <span className="nav" />}
        <div className="dots" role="img" aria-label={(i + 1) + ' / ' + QUESTIONS.length}>{QUESTIONS.map((x, n) => <i key={x.key} className={n <= i ? 'on' : undefined} />)}</div>
        <button type="button" className="later" onClick={() => go({ name: 'home' }, { replace: true })}>あとで続ける</button>
      </header>
      <div className="body">
        <section key={q.key} className="col">
          <motion.p className="count" {...rise(0)}>{i + 1} / {QUESTIONS.length}</motion.p>
          <motion.h1 {...rise(0)}>{q.ask}</motion.h1>
          {/* 「どちらとも言えない」も同じ行の形で、最後に置く */}
          <div className="opts" data-n={q.options.length} role="group" aria-label={flat(q.ask)}>
            {q.options.map((o, n) => <motion.button key={o} type="button" className="opt" aria-pressed={on(n)} onClick={() => choose(n)} {...rise(0.12 + 0.07 * n)}><span>{o}</span>{ring}</motion.button>)}
            <motion.button type="button" className="opt mid" aria-pressed={on(-1)} onClick={() => choose(-1)} {...rise(0.12 + 0.07 * q.options.length)}><span>{NEUTRAL}</span>{ring}</motion.button>
          </div>
        </section>
      </div>
    </div>
  )
}

/* 問いごとの色相の組（見出し・進み具合が h1、選んだ印が h2）。隣り合う色相だけを組にし、濁る黄〜黄緑は使わない */
const HUES = [[232, 192], [20, 350], [160, 200], [282, 318], [250, 215], [355, 25], [185, 150], [300, 262], [205, 245], [305, 272]]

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
            <span className="min-w-0 flex-1"><span className="t-cap block">{flat(q.ask)}</span><b className={saved[q.key] === undefined ? 'text-muted !font-normal' : ''}>{textOf(q, saved[q.key]) || 'まだ答えていません'}</b></span>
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
