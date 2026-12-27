import { useState } from 'react'
import { KINDS, WORDS, decadeOf } from '../config'
import { db, lastOf, today, useAxes, useItems, useSettings, type Item } from '../db'
import { metaOf, titleOf } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Eyebrow, Head, Jacket, Row, Sub, Tap, Title } from '../ui'

/* ---- 基準の言葉の一覧 ---- */
export function Axes() {
  const { go } = useNav()
  const axes = useAxes(), items = useItems()
  if (!axes || !items) return null
  return (
    <>
      <Eyebrow>LINER NOTES　/　{WORDS.axis}</Eyebrow>
      <Title>自分の基準</Title>
      {axes.length ? axes.slice().reverse().map(a => {
        const src = a.ids.map(id => items.find(x => x.id === id)).filter(Boolean).map(x => x!.year + '年 ' + titleOf(x!)).join('　×　')
        return (
          <Tap key={a.id} className="paper card mt-3 block w-full px-5 py-5 text-left cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}>
            <span className="pre block font-serif text-[1.25rem] font-bold leading-relaxed">{lastOf(a).body}</span>
            {a.next ? <span className="mt-2 block text-[0.9375rem]">次にやるなら：{a.next}</span> : null}
            <span className="t-cap mt-2 block">{src || '元の経験は消されています'}{a.versions.length > 1 ? '　/　' + a.versions.length + ' 版' : ''}</span>
          </Tap>
        )
      }) : (
        <>
          <Sub>経験を２つ並べて書いた共通点が、ここに並びます。言葉はあとから何度でも直せます。</Sub>
          <Btn kind="line" onClick={() => go({ name: 'choose' })}>２つを並べてみる</Btn>
        </>
      )}
    </>
  )
}

/* ---- １つの言葉：直す、前の言葉も残す ---- */
export function AxisPage({ id }: { id: number }) {
  const { go, toast, route } = useNav()
  const axes = useAxes(), items = useItems(), st = useSettings()
  const a = axes?.find(x => x.id === id)
  const fromTalk = route.name === 'axis' && !!route.talk
  const [next, setNext] = useState<string | null>(null)
  const [body, setBody] = useState<string | null>(null)
  const [kind, setKind] = useState(fromTalk ? KINDS[1] : KINDS[0])
  if (!axes || !items || !st) return null
  if (!a) return (<><Title>この言葉は見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'axes' })}>{WORDS.axis}へ</Btn></>)
  const z = lastOf(a), src = a.ids.map(i => items.find(x => x.id === i)).filter(Boolean) as Item[]
  const revise = async () => {
    const b = (body ?? z.body).trim()
    if (!b) return toast('空のままなら、直さずに戻れます')
    if (b === z.body) return toast('言葉が同じなら、そのままで大丈夫です')
    await db.axes.update(id, { versions: [...a.versions, { body: b, date: today(), kind }] })
    setBody(null); toast('前の言葉も残して直しました')
  }
  return (
    <>
      <BackBtn onClick={() => go({ name: 'axes' })} label={WORDS.axis + 'の一覧へ'} /><div className="pt-14" />
      <Eyebrow>LINER NOTES　/　{a.versions.length} 版</Eyebrow>
      <div className="card mt-3 px-6 py-7">
        <p className="words pre font-serif text-[1.5rem] font-bold leading-relaxed">{z.body}</p>
        <p className="t-cap mt-3">{z.date}　{z.kind}</p>
      </div>
      <label className="field">次にやるなら（任意）
        <small>一言だけ。空のままでも構いません。</small>
        <input id="next" className="input" maxLength={120} value={next ?? a.next} onChange={e => setNext(e.target.value)} />
      </label>
      <Btn kind="line" onClick={async () => { const v = (next ?? a.next).trim(); await db.axes.update(id, { next: v }); toast(v ? '残しました' : '空のまま残しました') }}>「次にやるなら」を残す</Btn>
      <Head>元になった経験</Head>
      {src.length ? src.map(x => <Row key={x.id} lead={<Jacket dec={decadeOf(x.year)} className="w-12 flex-none" sizes="48px" />} title={titleOf(x)} sub={metaOf(x, st.birth)} onClick={() => go({ name: 'detail', id: x.id })} />) : <Sub>元の経験は消されています。</Sub>}
      {src.length === 2 ? <Btn kind="quiet" onClick={() => go({ name: 'compare', ids: a.ids.slice() })}>２つを並べて読み直す</Btn> : null}
      <details id="revise" className="card mt-4 px-4 py-1" open={fromTalk}>
        <summary className="flex min-h-[54px] items-center justify-between font-bold">言葉を直す<span aria-hidden="true" className="text-muted">＋</span></summary>
        <label className="field !mt-1">きっかけ
          <select id="kind" className="input" value={kind} onChange={e => setKind(e.target.value)}>{KINDS.map(k => <option key={k}>{k}</option>)}</select>
        </label>
        <label className="field">今の言葉
          <textarea id="body" className="input" maxLength={1000} value={body ?? z.body} onChange={e => setBody(e.target.value)} />
        </label>
        <Btn onClick={revise} className="mb-4">前の言葉も残して直す</Btn>
      </details>
      {a.versions.length > 1 ? (
        <>
          <Head>言葉の変化</Head>
          <div className="card px-5 py-2">
            {a.versions.slice().reverse().map((v, i) => (
              <div key={i} className="verse border-b border-edge py-3 last:border-0">
                <span className="t-cap">{i ? '' : '今　'}{v.date}　{v.kind}</span>
                <p className="pre mt-0.5">{v.body}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}
      <Btn kind="quiet" className="mt-4" onClick={() => go({ name: 'share', kind: 'axis', id })}>人に話してみる</Btn>
      <Btn kind="danger" onClick={async () => { if (confirm('この言葉と、直した履歴を消しますか？元に戻せません。')) { await db.axes.delete(id); go({ name: 'axes' }, { replace: true }) } }}>この言葉を消す</Btn>
    </>
  )
}
