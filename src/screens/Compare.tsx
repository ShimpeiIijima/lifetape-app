import { useEffect, useState } from 'react'
import { CUE, WORDS, decadeOf } from '../config'
import { db, getKV, lastOf, pairKey, setKV, today, useAxes, useItems, useSettings, type Item } from '../db'
import { decadesOf, editRecord, inDecade, metaOf, newRecord, titleOf } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Eyebrow, Head, Jacket, Sub, Tap, Title } from '../ui'
import { Thumb, usePhotoIndex } from '../photos'
import { Feels } from './Review'

/* ---- 比べる２つを、全部の年代の経験から選ぶ ---- */
export function Choose() {
  const { go, back, picked, setPicked, toast } = useNav()
  const items = useItems(), st = useSettings()
  if (!items || !st) return null
  const top = (<><BackBtn onClick={back} label="戻る" /><div className="pt-14" /><Title>２つを並べてみる</Title></>)
  if (items.length < 2) return (
    <>{top}<Sub>経験が２つになると、並べて読めます。</Sub>
      {CUE === 'music' ? <Btn kind="line" onClick={() => go({ name: 'cue' })}>♪ 音楽から思い出す</Btn> : null}
      <Btn kind="line" onClick={() => newRecord(go, 'exp')}>✎ 経験から書く</Btn></>
  )
  const toggle = (id: number) => {
    if (picked.includes(id)) setPicked(picked.filter(i => i !== id))
    else if (picked.length >= 2) toast('並べるのは２つまでです。どちらかを外してください')
    else setPicked([...picked, id])
  }
  return (
    <>{top}
      <Sub>並べたい経験を２つ選んでください。年代が違っても構いません。</Sub>
      {decadesOf(items).map(dec => (
        <div key={dec}>
          <h2 className="mt-6 mb-1 flex items-center gap-3 font-bold"><Jacket dec={dec} className="w-9 flex-none" sizes="36px" />{dec}年代</h2>
          {inDecade(items, dec).map(x => {
            const on = picked.includes(x.id)
            return (
              <Tap key={x.id} className="choice card mt-2.5 flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left cursor-pointer" aria-pressed={on} onClick={() => toggle(x.id)}
                style={on ? { borderColor: 'var(--fg)', boxShadow: '0 0 0 1.5px var(--fg)' } : undefined}>
                <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{titleOf(x)}</span><span className="t-cap block">{metaOf(x, st.birth)}</span></span>
                <span aria-hidden="true" className={'grid h-7 w-7 place-items-center rounded-full border text-sm font-bold ' + (on ? 'border-transparent bg-btn text-btnfg' : 'border-edge')}>{on ? '✓' : ''}</span>
              </Tap>
            )
          })}
        </div>
      ))}
    </>
  )
}

/* ---- ２つを並べて、共通点を自分の言葉で書く（アプリは候補を出さない） ---- */
export function Compare({ ids }: { ids: number[] }) {
  const { go, back, setPicked, toast } = useNav()
  const items = useItems(), axes = useAxes(), photos = usePhotoIndex()
  const k = pairKey(ids)
  const [text, setText] = useState<string | null>(null)
  useEffect(() => { getKV<Record<string, string>>('cdraft', {}).then(c => setText(c[k] || '')) }, [k])
  useEffect(() => {
    if (text === null) return
    const t = setTimeout(async () => { const c = await getKV<Record<string, string>>('cdraft', {}); c[k] = text; setKV('cdraft', c) }, 500)
    return () => clearTimeout(t)
  }, [text, k])
  if (!items || !axes || text === null) return null
  const [a, b] = ids.map(id => items.find(x => x.id === id))
  if (!a || !b) return (<><Title>比べる経験を２つ選んでください</Title><Btn kind="line" onClick={() => go({ name: 'choose' })}>２つを選ぶ</Btn></>)
  const made = axes.filter(x => pairKey(x.ids) === k)
  const keep = async () => {
    const body = text.trim()
    if (!body) return toast('書かずに戻ることもできます')
    const id = await db.axes.add({ ids: ids.slice(), versions: [{ body, date: today(), kind: 'はじめ' }], next: '' } as never)
    const c = await getKV<Record<string, string>>('cdraft', {}); delete c[k]; await setKV('cdraft', c)
    setPicked([])
    go({ name: 'axis', id: id as number }, { replace: true })
  }
  const top = (x: Item) => (
    <div className="flex items-center gap-2.5">
      <Jacket dec={decadeOf(x.year)} className="w-10 flex-none" sizes="40px" />
      <span className="min-w-0"><b className="block text-[0.9375rem] leading-snug">{titleOf(x)}</b><span className="t-cap">{x.year}年</span></span>
    </div>
  )
  const pics = (x: Item) => {
    const ps = photos?.get(x.id) ?? []
    return (
      <div className="min-w-0">
        {ps.length ? <div className="grid grid-cols-2 gap-1.5">{ps.slice(0, 4).map(ph => <Thumb key={ph.id} photo={ph} className="aspect-square w-full rounded-lg" />)}</div> : null}
        <Feels x={x} className="mt-1.5 block text-[1.25rem]" />
      </div>
    )
  }
  const cell = (x: Item, s: 'good' | 'hard') => <div className={'pre card p-3 text-[0.9375rem] leading-relaxed ' + (x[s] ? '' : 'text-muted')}>{x[s] || 'まだ書いていません'}</div>
  return (
    <>
      <BackBtn onClick={back} label="戻る" /><div className="pt-14" />
      <Eyebrow>MIX　/　比べる</Eyebrow>
      <Title>２つを並べてみる</Title>
      <div className="pair grid grid-cols-2 gap-x-3 gap-y-2.5">
        {top(a)}{top(b)}
        {pics(a)}{pics(b)}
        <div className="col-span-2 mt-2 text-[0.8125rem] font-bold text-good">{WORDS.good}</div>{cell(a, 'good')}{cell(b, 'good')}
        <div className="col-span-2 mt-2 text-[0.8125rem] font-bold text-hard">{WORDS.hard}</div>{cell(a, 'hard')}{cell(b, 'hard')}
        <Btn kind="quiet" onClick={() => editRecord(go, a.id, 'good')}>左を書き足す</Btn>
        <Btn kind="quiet" onClick={() => editRecord(go, b.id, 'good')}>右を書き足す</Btn>
      </div>
      <label className="field">共通点を、自分の言葉で
        <small>２つに共通していること、どちらでも大事にしていたこと。うまくまとまっていなくて構いません。</small>
        <textarea id="common" className="input" maxLength={1000} value={text} onChange={e => setText(e.target.value)} />
      </label>
      <Btn onClick={keep} className="mt-5">{WORDS.axis}として残す</Btn>
      <Btn kind="quiet" onClick={() => { setPicked([]); go({ name: 'home' }) }}>今は決めない</Btn>
      {made.length ? (
        <>
          <Head>この２つから残した言葉</Head>
          {made.map(x => <Tap key={x.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-bold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: x.id })}>{lastOf(x).body}</Tap>)}
        </>
      ) : null}
      <Btn kind="quiet" onClick={() => go({ name: 'share', kind: 'pair', ids })}>人に話してみる</Btn>
    </>
  )
}
