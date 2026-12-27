import { Fragment, useEffect, useRef, useState } from 'react'
import { CUE, SCALES, SIDES, WORDS, decadeOf } from '../config'
import { db, getKV, lastOf, pairKey, setKV, today, toggleFavSet, useAxes, useFavs, useItems, useSettings, type Item, type Side } from '../db'
import { editRecord, newRecord, titleOf } from '../lib'
import { useNav } from '../nav'
import { Tape } from '../Cassette'
import { BackBtn, Btn, Head, Seg, Sub, Tap, Title } from '../ui'
import { SideMark } from './Axes'
import { Thumb, usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid } from '../ExpCard'
import { Dots } from '../Scales'
import { COMPARE_MAX, TAG_ROWS, differStars, differTags, facetsOf, sharedStars, sharedTags, zen } from '../same'

/* ---- 並べる経験を、全部の年代から選ぶ。同じ札（分野・きっかけ・効いたこと・曲など）でしぼれる ---- */
export function Choose() {
  const { go, picked, setPicked, toast } = useNav()
  const items = useItems(), st = useSettings(), photos = usePhotoIndex()
  const [facet, setFacet] = useState('')
  if (!items || !st) return null
  const top = <Title>比較</Title>
  if (items.length < 2) return (
    <>{top}<Sub>経験が２つになると、並べて読めます。</Sub>
      {CUE === 'music' ? <Btn kind="line" onClick={() => go({ name: 'music' })}>音楽から思い出す</Btn> : null}
      <Btn kind="line" onClick={() => newRecord(go, 'exp')}>経験を追加</Btn></>
  )
  const groups = facetsOf(items)
  const cur = groups.flatMap(g => g.list).find(f => f.id === facet)
  const list = cur ? items.filter(x => cur.ids.includes(x.id)) : items
  const toggle = (id: number) => {
    if (picked.includes(id)) setPicked(picked.filter(i => i !== id))
    else if (picked.length >= COMPARE_MAX) toast('並べるのは' + zen(COMPARE_MAX) + 'つまでです。どれかを外してください')
    else setPicked([...picked, id])
  }
  return (
    <>{top}
      <Sub>並べたい経験を選んでください。２つから{zen(COMPARE_MAX)}つまで、年代が違っても構いません。</Sub>
      {groups.length ? (
        <div className="facets" role="group" aria-label="同じものでしぼる">
          <b className="t-cap !font-semibold">同じものでしぼる</b>
          {groups.map(g => (
            <div key={g.row.key} className="frow">
              <span className="t-cap">{g.row.label}</span>
              {g.list.map(f => <button key={f.id} type="button" className="chip" aria-pressed={facet === f.id} onClick={() => setFacet(facet === f.id ? '' : f.id)}>{f.label}<small>{f.ids.length}</small></button>)}
            </div>
          ))}
        </div>
      ) : null}
      {cur && list.length <= COMPARE_MAX && !list.every(x => picked.includes(x.id)) ? <button type="button" className="pillbtn mt-3" onClick={() => setPicked(list.map(x => x.id))}>この{zen(list.length)}つを並べる候補にする</button> : null}
      <ExpGrid>
        {list.map(x => {
          const on = picked.includes(x.id)
          return <div key={x.id} className="choice"><ExpCard x={x} photo={photos?.get(x.id)?.[0]} pressed={on} label={titleOf(x) + (on ? '（選択中）' : '')} onClick={() => toggle(x.id)}
            corner={on ? <span className="corner grid place-items-center" aria-hidden="true" style={{ background: '#fff', color: '#141416' }}>✓</span> : <span className="corner empty" aria-hidden="true" />} /></div>
        })}
      </ExpGrid>
    </>
  )
}

/* ---- 並べて、共通点を自分の言葉で書く。アプリは入力した★と札がそろっている所に印を付けるだけで、言葉の候補は出さない ---- */
export function Compare({ ids }: { ids: number[] }) {
  const { go, back, setPicked, toast } = useNav()
  const items = useItems(), axes = useAxes(), photos = usePhotoIndex(), favs = useFavs()
  const k = pairKey(ids)
  const [text, setText] = useState<string | null>(null)
  const [side, setSide] = useState<Side>('keep'), [busy, setBusy] = useState(false), lock = useRef(false)
  useEffect(() => { getKV<Record<string, string>>('cdraft', {}).then(c => setText(c[k] || '')) }, [k])
  useEffect(() => {
    if (text === null) return
    const t = setTimeout(async () => { const c = await getKV<Record<string, string>>('cdraft', {}); c[k] = text; setKV('cdraft', c) }, 500)
    return () => clearTimeout(t)
  }, [text, k])
  if (!items || !axes || !favs || text === null) return null
  const xs = ids.slice(0, COMPARE_MAX).map(id => items.find(x => x.id === id)).filter(Boolean) as Item[]
  if (xs.length < 2 || xs.length !== Math.min(ids.length, COMPARE_MAX)) return (<><Title>並べる経験を選んでください</Title><Btn kind="line" onClick={() => go({ name: 'choose' })}>経験を選ぶ</Btn></>)
  const n = xs.length, made = axes.filter(x => pairKey(x.ids) === k)
  const keep = async () => {
    const body = text.trim()
    if (!body) return toast('書かずに戻ることもできます')
    /* 保存中の2度目の押しは受け付けない（二度押しで同じ言葉が2件できていた） */
    if (lock.current) return
    lock.current = true; setBusy(true)
    const id = await db.axes.add({ ids: ids.slice(), versions: [{ body, date: today(), kind: 'はじめ' }], next: '', side } as never)
    const c = await getKV<Record<string, string>>('cdraft', {}); delete c[k]; await setKV('cdraft', c)
    setPicked([])
    go({ name: 'axis', id: id as number }, { replace: true })
  }
  const fav = favs.sets.some(f => pairKey(f.ids) === k)
  /* ★と札の行を「同じところ」「違うところ」「そのほか」に分ける。札は、そろっている分とそろっていない分を別の行にする */
  type Line = { key: string; label: string; cells: React.ReactNode[]; all?: boolean }
  const same: Line[] = [], differ: Line[] = [], rest: Line[] = []
  for (const sc of SCALES) {
    if (!xs.some(x => x.scales?.[sc.key] !== undefined)) continue
    const line = { key: sc.key, label: sc.label, cells: xs.map(x => <Dots key={x.id} v={x.scales?.[sc.key]} />) }
    ;(sharedStars(xs, sc.key) ? same : differStars(xs, sc.key) ? differ : rest).push(line)
  }
  const vals = (vs: string[]) => (vs.length ? vs.map(v => <span key={v} className="v">{v}</span>) : <span className="t-cap" aria-label="なし">―</span>)
  for (const row of TAG_ROWS) {
    if (!xs.some(x => row.of(x).length)) continue
    const s = sharedTags(xs, row), d = differTags(xs, row)
    if (s.length) same.push({ key: row.key, label: row.label, cells: [vals(s)], all: true })
    if (d) differ.push({ key: row.key, label: row.label, cells: d.map(vals) })
    if (!s.length && !d) rest.push({ key: row.key, label: row.label, cells: xs.map(x => vals(row.of(x))) })
  }
  const lines = (list: Line[], kind: 'same' | 'differ' | 'rest') => list.map(l => (
    <Fragment key={kind + l.key}>
      <span className="lab">{l.label}</span>
      {l.cells.map((c, i) => <div key={i} className="cell fact" data-kind={kind} style={l.all ? { gridColumn: 'span ' + n } : undefined}>{c}</div>)}
    </Fragment>
  ))
  const sec = (kind: 'same' | 'differ' | 'rest', mark: string, title: string, list: Line[], note: string) => (
    <>
      <h2 className="sec" data-kind={kind}><span aria-hidden="true">{mark}</span>{title}<small>{list.length}</small></h2>
      {list.length ? lines(list, kind) : <p className="none t-cap">{note}</p>}
    </>
  )
  return (
    <>
      <BackBtn onClick={back} label="戻る" /><div className="pt-14" />
      <Title>並べて比べる</Title>
      <div className="cmpwrap">
        <div className="cmp" data-n={n} style={{ '--n': n } as React.CSSProperties}>
          <span className="lab" />
          {xs.map(x => (
            <div key={x.id} className="cell">
              <span className="block w-16"><Tape dec={decadeOf(x.year)} /></span>
              <b className="mt-1.5 block text-[0.9375rem] leading-snug">{titleOf(x)}</b><span className="t-cap">{x.year}年</span>
            </div>
          ))}
          {xs.some(x => photos?.get(x.id)?.length) ? (
            <><span className="lab" />
              {xs.map(x => {
                const ps = (photos?.get(x.id) ?? []).slice(0, n > 2 ? 1 : 4)
                return <div key={x.id} className="cell">{ps.length ? <div className={'grid gap-1.5 ' + (ps.length > 1 ? 'grid-cols-2' : '')}>{ps.map(ph => <Thumb key={ph.id} photo={ph} className="aspect-square w-full rounded-lg" />)}</div> : null}</div>
              })}</>
          ) : null}
          {sec('same', '✓', '同じところ', same, '入れた★や札の中に、' + (n === 2 ? '両方' : '全部') + 'でそろっている所はまだありません。')}
          {sec('differ', '≠', '違うところ', differ, '入れた★や札の中に、はっきり違う所はまだありません。')}
          {rest.length ? sec('rest', '', 'そのほか', rest, '') : null}
          <p className="none t-cap">入れた★と札を突き合わせて分けています。★は、同じ値か、どれも4以上・どれも2以下なら「同じ」、差が2つ以上なら「違う」です。どう読むかは、あなたが決めてください。</p>
          <h2 className="sec" data-kind="rest">書いたこと</h2>
          {(['good', 'hard'] as const).map(side => (
            <Fragment key={side}>
              <span className={'lab ' + (side === 'good' ? '!text-good' : '!text-hard')}>{WORDS[side]}</span>
              {xs.map(x => <div key={x.id} className={'cell pre card p-3 text-[0.9375rem] leading-relaxed ' + (x[side] ? '' : 'text-muted')}>{x[side] || 'まだ書いていません'}</div>)}
            </Fragment>
          ))}
          <span className="lab" />
          {xs.map(x => <div key={x.id} className="cell"><Btn kind="quiet" aria-label={titleOf(x) + 'に追記する'} onClick={() => editRecord(go, x.id, 'good')}>追記する</Btn></div>)}
        </div>
      </div>
      <label className="field">並べて気づいたことを、自分の言葉で
        <small>同じところからでも、違うところからでも。次も大事にしたいこと、次は気をつけたいこと。一言でも、まとまっていなくても構いません。</small>
        <textarea id="common" className="input" maxLength={1000} value={text} onChange={e => setText(e.target.value)} />
      </label>
      <div className="mt-5"><Seg items={SIDES} value={side} onChange={setSide} label="この言葉の置き場所" /></div>
      <p className="t-cap mt-2">どちらとして残すかを選べます。あとから変えられます。</p>
      <Btn onClick={keep} disabled={busy} className="mt-3">{WORDS.axis}として残す</Btn>
      <Btn kind="line" aria-pressed={fav} onClick={async () => toast((await toggleFavSet(ids)) ? 'この並びを、お気に入りに入れました' : 'お気に入りから外しました')}>{fav ? '♥ お気に入りから外す' : '♡ この並びをお気に入りに入れる'}</Btn>
      <Btn kind="quiet" onClick={() => { setPicked(ids.slice(0, COMPARE_MAX)); go({ name: 'choose' }) }}>並べる経験を選び直す</Btn>
      <Btn kind="quiet" onClick={() => { setPicked([]); go({ name: 'home' }) }}>今は決めない</Btn>
      {made.length ? (
        <>
          <Head>この組み合わせから残した言葉</Head>
          {made.map(x => <Tap key={x.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-semibold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: x.id })}><SideMark a={x} />{lastOf(x).body}</Tap>)}
        </>
      ) : null}
      <Btn kind="quiet" onClick={() => go({ name: 'share', kind: 'pair', ids })}>人に話してみる</Btn>
    </>
  )
}
