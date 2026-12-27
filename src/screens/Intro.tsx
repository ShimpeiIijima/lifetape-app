/* 使い始めの10問と、その答えを★の記録と並べて見る画面。診断や採点は出さない。読み取りは本人に任せる。 */
import { motion } from 'motion/react'
import { useState } from 'react'
import { NEUTRAL, QUESTIONS, SCALES, toneOf, decadeOf } from '../config'
import { setKV, useIntro, useItems } from '../db'
import { titleOf } from '../lib'
import { useNav } from '../nav'
import { Dots } from '../Scales'
import { BackBtn, Btn, Eyebrow, Head, Sub, Title } from '../ui'

const textOf = (q: (typeof QUESTIONS)[number], n: number | undefined) => (n === undefined ? '' : n < 0 ? NEUTRAL : q.options[n] ?? '')

export function Intro() {
  const { go } = useNav()
  const saved = useIntro()
  const [at, setAt] = useState<number | null>(null)
  if (!saved) return null
  const first = QUESTIONS.findIndex(q => saved[q.key] === undefined)
  const i = at ?? (first < 0 ? 0 : first), q = QUESTIONS[i]
  const pick = async (n: number) => {
    await setKV('intro', { ...saved, [q.key]: n })
    if (i + 1 < QUESTIONS.length) setAt(i + 1)
    else go({ name: 'answers' }, { replace: true })
  }
  return (
    <div className="intro mx-auto max-w-[560px]">
      <Eyebrow>はじめに　/　{i + 1} / {QUESTIONS.length}</Eyebrow>
      <div className="bar mt-3" aria-hidden="true"><i style={{ width: ((i + 1) / QUESTIONS.length) * 100 + '%' }} /></div>
      <motion.div key={q.key} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
        <h1 className="t-title mt-8">{q.ask ? q.ask + '…' : 'どちらが近いですか'}</h1>
        <Sub>近い方をタップ。正解はありません。</Sub>
        <div className="mt-5 grid gap-3" role="group" aria-label={q.ask ?? 'どちらが近いですか'}>
          {q.options.map((o, n) => <button key={o} type="button" className="choice" aria-pressed={saved[q.key] === n} onClick={() => pick(n)}>{o}</button>)}
          <button type="button" className="choice quiet" aria-pressed={saved[q.key] === -1} onClick={() => pick(-1)}>{NEUTRAL}</button>
        </div>
      </motion.div>
      <div className="mt-8 flex gap-3">
        {i > 0 ? <Btn kind="line" onClick={() => setAt(i - 1)}>前の問いへ</Btn> : null}
        <Btn kind="quiet" onClick={() => go({ name: 'home' }, { replace: true })}>あとで続ける</Btn>
      </div>
    </div>
  )
}

export function Answers() {
  const { go } = useNav()
  const saved = useIntro(), items = useItems()
  if (!saved || !items) return null
  const rated = items.filter(x => SCALES.some(sc => (x.scales?.[sc.key] ?? 0) > 0))
  return (
    <div className="answers">
      <BackBtn onClick={() => go({ name: 'home' })} label="ホームへ" />
      <div className="pt-16 min-[900px]:pt-12" />
      <Title>最初の10問の答え</Title>
      <Sub>最初に選んだ好みと、経験に付けた★を並べています。合っているか、食い違っているかは、ご自身で読んでください。</Sub>
      <div className="card mt-4 px-5 py-2">
        {QUESTIONS.map((q, i) => (
          <div key={q.key} className="flex items-baseline gap-3 py-2.5">
            <span className="t-cap w-6 flex-none">{i + 1}</span>
            <span className="min-w-0 flex-1">{q.ask ? <span className="t-cap block">{q.ask}</span> : null}<b className={saved[q.key] === undefined ? 'text-muted !font-normal' : ''}>{textOf(q, saved[q.key]) || 'まだ答えていません'}</b></span>
          </div>
        ))}
      </div>
      <Btn kind="line" onClick={() => go({ name: 'intro' })}>答え直す</Btn>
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
