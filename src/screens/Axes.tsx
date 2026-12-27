import { useRef, useState } from 'react'
import { KINDS, SIDES, WORDS, decadeOf } from '../config'
import { db, lastOf, sideOf, today, useAxes, useItems, useSettings, type Axis, type Item, type Side } from '../db'
import { metaOf, titleOf } from '../lib'
import { useNav } from '../nav'
import { Tape } from '../Cassette'
import { BackBtn, Btn, Head, Row, Seg, Sub, Tap, Title } from '../ui'

/** 言葉の置き場所の札。色だけに頼らず、言葉で示す */
export const SideMark = ({ a }: { a: Pick<Axis, 'side'> }) => <span className="sidemark mb-1 flex font-sans" data-side={sideOf(a)}>{SIDES.find(s => s.key === sideOf(a))!.label}</span>

/* ---- 基準の言葉の一覧 ---- */
export function Axes() {
  const { go } = useNav()
  const axes = useAxes(), items = useItems()
  if (!axes || !items) return null
  return (
    <>
      <Title>自分の基準</Title>
      {axes.length ? SIDES.map(g => {
        const list = axes.filter(a => sideOf(a) === g.key).reverse()
        return (
          <section key={g.key} data-side={g.key}>
            <Head>{g.label}<small className="t-cap ml-2">{list.length}</small></Head>
            {list.length ? list.map(a => {
              const src = a.ids.map(id => items.find(x => x.id === id)).filter(Boolean).map(x => x!.year + '年 ' + titleOf(x!)).join('　×　')
              return (
                <Tap key={a.id} className="paper card mt-3 block w-full px-5 py-5 text-left cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}>
                  <span className="pre block font-serif text-[1.25rem] font-semibold leading-relaxed">{lastOf(a).body}</span>
                  {a.next ? <span className="mt-2 block text-[0.9375rem]">次にやるなら：{a.next}</span> : null}
                  <span className="t-cap mt-2 block">{src || '元の経験は消されています'}{a.versions.length > 1 ? '　/　' + a.versions.length + ' 版' : ''}</span>
                </Tap>
              )
            }) : <Sub>{g.key === 'care' ? '次は気をつけたいと思うことを、自分の言葉で残せます。' : '次も大事にしたいと思うことを、自分の言葉で残せます。'}経験を開いた画面か、並べて比べた画面で「{g.label}」を選んでください。</Sub>}
          </section>
        )
      }) : (
        <>
          <Sub>経験を振り返って書いた言葉が、「大事にしたいこと」と「気をつけたいこと」に分かれて、ここに並びます。どちらに置くかはあなたが選び、言葉はあとから何度でも直せます。</Sub>
          <Btn kind="line" onClick={() => go({ name: 'choose' })}>経験を並べてみる</Btn>
          <Btn kind="line" onClick={() => go({ name: 'review' })}>１つの経験から残す</Btn>
        </>
      )}
    </>
  )
}

/* ---- １つの経験から、基準の言葉を残す。並べなくても、しんどかった経験１つから「気をつけたいこと」を残せる ---- */
export function AxisNew({ id }: { id: number }) {
  const { go, back, toast } = useNav()
  const items = useItems(), axes = useAxes()
  const [text, setText] = useState(''), [side, setSide] = useState<Side>('keep'), [busy, setBusy] = useState(false), lock = useRef(false)
  if (!items || !axes) return null
  const x = items.find(i => i.id === id)
  if (!x) return (<><Title>この経験は見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'review' })}>経験の一覧へ</Btn></>)
  const made = axes.filter(a => a.ids.length === 1 && a.ids[0] === id)
  const keep = async () => {
    const body = text.trim()
    if (!body) return toast('書かずに戻ることもできます')
    if (lock.current) return
    lock.current = true; setBusy(true)
    const aid = await db.axes.add({ ids: [id], versions: [{ body, date: today(), kind: 'はじめ' }], next: '', side } as never)
    go({ name: 'axis', id: aid as number }, { replace: true })
  }
  return (
    <>
      <BackBtn onClick={back} label="戻る" /><div className="pt-14" />
      <Title>この経験から残す</Title>
      <Sub>{x.year}年「{titleOf(x)}」</Sub>
      {(['good', 'hard'] as const).map(k => (x[k] ? (
        <div key={k} className="card mt-3 p-4">
          <b className={'t-cap !font-semibold ' + (k === 'good' ? '!text-good' : '!text-hard')}>{WORDS[k]}</b>
          <p className="pre mt-1 text-[0.9375rem] leading-relaxed">{x[k]}</p>
        </div>
      ) : null))}
      <label className="field">この経験から、自分の言葉で
        <small>次も大事にしたいこと、次は気をつけたいこと。一言でも、まとまっていなくても構いません。</small>
        <textarea id="word" className="input" maxLength={1000} value={text} onChange={e => setText(e.target.value)} />
      </label>
      <div className="mt-5"><Seg items={SIDES} value={side} onChange={setSide} label="この言葉の置き場所" /></div>
      <p className="t-cap mt-2">どちらとして残すかを選べます。あとから変えられます。</p>
      <Btn onClick={keep} disabled={busy} className="mt-3">{WORDS.axis}として残す</Btn>
      <Btn kind="quiet" onClick={back}>今は残さない</Btn>
      {made.length ? (
        <>
          <Head>この経験から残した言葉</Head>
          {made.map(a => <Tap key={a.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-semibold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}><SideMark a={a} />{lastOf(a).body}</Tap>)}
        </>
      ) : null}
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
      <div className="card mt-3 px-6 py-7">
        <SideMark a={a} />
        <p className="words pre font-serif text-[1.5rem] font-semibold leading-relaxed">{z.body}</p>
        <p className="t-cap mt-3">{z.date}　{z.kind}</p>
      </div>
      <div className="mt-3"><Seg items={SIDES} value={sideOf(a)} onChange={async k => { if (k === sideOf(a)) return; await db.axes.update(id, { side: k }); toast('「' + SIDES.find(s => s.key === k)!.label + '」へ移しました') }} label="この言葉の置き場所" /></div>
      <label className="field">次にやるなら（任意）
        <small>一言だけ。空のままでも構いません。</small>
        <input id="next" className="input" maxLength={120} value={next ?? a.next} onChange={e => setNext(e.target.value)} />
      </label>
      <Btn kind="line" onClick={async () => { const v = (next ?? a.next).trim(); await db.axes.update(id, { next: v }); toast(v ? '残しました' : '空のまま残しました') }}>「次にやるなら」を残す</Btn>
      <Head>元になった経験</Head>
      {src.length ? src.map(x => <Row key={x.id} lead={<span className="w-14 flex-none"><Tape dec={decadeOf(x.year)} /></span>} title={titleOf(x)} sub={metaOf(x, st.birth)} onClick={() => go({ name: 'detail', id: x.id })} />) : <Sub>元の経験は消されています。</Sub>}
      {src.length >= 2 && src.length === a.ids.length ? <Btn kind="quiet" onClick={() => go({ name: 'compare', ids: a.ids.slice() })}>並べて読み直す</Btn> : null}
      <details id="revise" className="card mt-4 px-4 py-1" open={fromTalk}>
        <summary className="flex min-h-[54px] items-center justify-between font-semibold">言葉を直す<span aria-hidden="true" className="text-muted">＋</span></summary>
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
