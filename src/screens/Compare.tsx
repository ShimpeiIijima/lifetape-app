import { Fragment, useEffect, useState } from 'react'
import { CUE, SCALES, WORDS, decadeOf } from '../config'
import { db, getKV, lastOf, pairKey, setKV, today, useAxes, useItems, useSettings, type Item } from '../db'
import { editRecord, newRecord, titleOf } from '../lib'
import { useNav } from '../nav'
import { Tape } from '../Cassette'
import { BackBtn, Btn, Head, Sub, Tap, Title } from '../ui'
import { Thumb, usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid } from '../ExpCard'
import { Dots } from '../Scales'
import { COMPARE_MAX, TAG_ROWS, facetsOf, overlaps, sharedStars, sharedTags, zen } from '../same'

/* ---- 並べる経験を、全部の年代から選ぶ。同じ札（分野・きっかけ・効いたこと・曲など）でしぼれる ---- */
export function Choose() {
  const { go, back, picked, setPicked, toast } = useNav()
  const items = useItems(), st = useSettings(), photos = usePhotoIndex()
  const [facet, setFacet] = useState('')
  if (!items || !st) return null
  const top = (<><BackBtn onClick={back} label="戻る" /><div className="pt-14" /><Title>並べて比べる</Title></>)
  if (items.length < 2) return (
    <>{top}<Sub>経験が２つになると、並べて読めます。</Sub>
      {CUE === 'music' ? <Btn kind="line" onClick={() => go({ name: 'music' })}>音楽から思い出す</Btn> : null}
      <Btn kind="line" onClick={() => newRecord(go, 'exp')}>経験を足す</Btn></>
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
            corner={on ? <span className="corner grid place-items-center" aria-hidden="true" style={{ background: '#fff', color: '#141416' }}>✓</span> : null} /></div>
        })}
      </ExpGrid>
    </>
  )
}

/* ---- 並べて、共通点を自分の言葉で書く。アプリは入力した★と札がそろっている所に印を付けるだけで、言葉の候補は出さない ---- */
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
  const xs = ids.slice(0, COMPARE_MAX).map(id => items.find(x => x.id === id)).filter(Boolean) as Item[]
  if (xs.length < 2 || xs.length !== Math.min(ids.length, COMPARE_MAX)) return (<><Title>並べる経験を選んでください</Title><Btn kind="line" onClick={() => go({ name: 'choose' })}>経験を選ぶ</Btn></>)
  const n = xs.length, made = axes.filter(x => pairKey(x.ids) === k), same = overlaps(xs)
  const keep = async () => {
    const body = text.trim()
    if (!body) return toast('書かずに戻ることもできます')
    const id = await db.axes.add({ ids: ids.slice(), versions: [{ body, date: today(), kind: 'はじめ' }], next: '' } as never)
    const c = await getKV<Record<string, string>>('cdraft', {}); delete c[k]; await setKV('cdraft', c)
    setPicked([])
    go({ name: 'axis', id: id as number }, { replace: true })
  }
  const Mark = ({ children }: { children: string }) => <span className="same"><span aria-hidden="true">✓</span>{children}</span>
  const stars = SCALES.filter(sc => xs.some(x => x.scales?.[sc.key] !== undefined))
  const tags = TAG_ROWS.filter(row => xs.some(x => row.of(x).length))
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
          {stars.map(sc => {
            const s = sharedStars(xs, sc.key)
            return (
              <Fragment key={sc.key}>
                <span className="lab">{sc.label}{s ? <Mark>{s}</Mark> : null}</span>
                {xs.map(x => <div key={x.id} className="cell fact" data-same={s ? '' : undefined}><Dots v={x.scales?.[sc.key]} /></div>)}
              </Fragment>
            )
          })}
          {tags.map(row => {
            const s = sharedTags(xs, row)
            return (
              <Fragment key={row.key}>
                <span className="lab">{row.label}{s.length ? <Mark>{'同じ：' + s.join('・')}</Mark> : null}</span>
                {xs.map(x => (
                  <div key={x.id} className="cell fact" data-same={s.length ? '' : undefined}>
                    {row.of(x).length ? row.of(x).map(v => <span key={v} className="v" data-same={s.includes(v) ? '' : undefined}>{v}</span>) : <span className="t-cap" aria-label="なし">―</span>}
                  </div>
                ))}
              </Fragment>
            )
          })}
          {(['good', 'hard'] as const).map(side => (
            <Fragment key={side}>
              <span className={'lab ' + (side === 'good' ? '!text-good' : '!text-hard')}>{WORDS[side]}</span>
              {xs.map(x => <div key={x.id} className={'cell pre card p-3 text-[0.9375rem] leading-relaxed ' + (x[side] ? '' : 'text-muted')}>{x[side] || 'まだ書いていません'}</div>)}
            </Fragment>
          ))}
          <span className="lab" />
          {xs.map(x => <div key={x.id} className="cell"><Btn kind="quiet" aria-label={titleOf(x) + 'を書き足す'} onClick={() => editRecord(go, x.id, 'good')}>書き足す</Btn></div>)}
        </div>
      </div>
      <div className="sameboard card mt-5 px-5 py-4" aria-label="そろっている所">
        <b className="block text-[0.9375rem]">そろっている所</b>
        {same.length
          ? <ul>{same.map(s => <li key={s}><span aria-hidden="true">✓</span>{s}</li>)}</ul>
          : <p className="t-cap mt-1">入れた★や札の中に、{n === 2 ? '両方' : '全部'}でそろっている所はまだありません。</p>}
        <p className="t-cap mt-2">入れた★と札が重なった所だけを並べています。どう読むかは、あなたが決めてください。</p>
      </div>
      <label className="field">共通点を、自分の言葉で
        <small>並べた経験に共通していること、どれでも大事にしていたこと。一言でも、まとまっていなくても構いません。</small>
        <textarea id="common" className="input" maxLength={1000} value={text} onChange={e => setText(e.target.value)} />
      </label>
      <Btn onClick={keep} className="mt-5">{WORDS.axis}として残す</Btn>
      <Btn kind="quiet" onClick={() => { setPicked(ids.slice(0, COMPARE_MAX)); go({ name: 'choose' }) }}>並べる経験を選び直す</Btn>
      <Btn kind="quiet" onClick={() => { setPicked([]); go({ name: 'home' }) }}>今は決めない</Btn>
      {made.length ? (
        <>
          <Head>この組み合わせから残した言葉</Head>
          {made.map(x => <Tap key={x.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-semibold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: x.id })}>{lastOf(x).body}</Tap>)}
        </>
      ) : null}
      <Btn kind="quiet" onClick={() => go({ name: 'share', kind: 'pair', ids })}>人に話してみる</Btn>
    </>
  )
}
