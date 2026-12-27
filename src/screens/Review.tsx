import { useState } from 'react'
import { motion } from 'motion/react'
import { CUE, FEELINGS, FIELDS, WORDS, decadeOf, feelingOf, toneOf } from '../config'
import { db, lastOf, useAxes, useItems, useSettings } from '../db'
import { Gallery, usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid, Feels } from '../ExpCard'
import { KindView, ScaleView } from '../Scales'
export { Feels }
import { SongRow } from '../cue/music'
import { Deck } from '../Deck'
import { coverOf, Pic } from '../pic'
import { editRecord, inDecade, metaOf, newRecord, shelfDecades, titleOf } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Chips, Head, Jacket, Sub, Tap, Title } from '../ui'

/* ---- 見返す：上で年代を選ぶと、その年代の経験が下に写真と一緒に並ぶ（真平 12/27）。一覧にレコードの画像は置かない ---- */
export function Review() {
  const items = useItems(), st = useSettings()
  if (!items || !st) return null
  const decs = shelfDecades(items, st.birth)
  const withItems = decs.filter(d => inDecade(items, d).length)
  return <Shelf dec={withItems[withItems.length - 1] ?? decs[decs.length - 1]} />
}
export const Disc = ({ dec }: { dec: number }) => <Shelf dec={dec} />

function Shelf({ dec }: { dec: number }) {
  const { go, picked, setPicked, toast } = useNav()
  const items = useItems(), st = useSettings()
  const [filter, setFilter] = useState(-1), [feel, setFeel] = useState('')
  const photos = usePhotoIndex()
  if (!items || !st) return null
  const all = inDecade(items, dec), birth = st.birth
  const list = all.filter(x => (filter < 0 || x.field === filter) && (!feel || x.feelings?.includes(feel)))
  const used = FEELINGS.filter(f => all.some(x => x.feelings?.includes(f.key)))
  const toggle = (id: number) => {
    if (picked.includes(id)) setPicked(picked.filter(i => i !== id))
    else if (picked.length >= 2) toast('並べるのは２つまでです。どちらかを外してください')
    else setPicked([...picked, id])
  }
  return (
    <>
      <Title>見返す</Title>
      <Sub>年代を選ぶと、その年代の経験が下に並びます。</Sub>
      <div className="decbar mt-4" role="tablist" aria-label="年代を選ぶ" style={{ '--n': shelfDecades(items, birth).length } as React.CSSProperties}>
        {shelfDecades(items, birth).map(d => {
          const n = inDecade(items, d).length
          return (
            <button key={d} type="button" role="tab" aria-selected={d === dec} className="alb" style={{ '--tone': toneOf(d) } as React.CSSProperties}
              onClick={() => { setFilter(-1); setFeel(''); go({ name: 'disc', dec: d }, { replace: true }) }}>
              <span className="cover">{coverOf(d).standin || d < 1970 ? null : <Pic data={coverOf(d).pic} sizes="(min-width: 900px) 160px, 30vw" eager />}</span>
              <i />
              <b>{d}年代</b><span className="n">{n ? n + ' 件' : 'まだありません'}</span>
            </button>
          )
        })}
      </div>
      <motion.div key={dec} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <h2 className="dechead" style={{ '--tone': toneOf(dec) } as React.CSSProperties}><i />{dec}年代の経験</h2>
        <p className="t-cap">{dec}〜{dec + 9}年 ・ {all.length} 件{birth && dec + 9 >= birth ? ' ・ ' + Math.max(0, dec - birth) + '〜' + (dec + 9 - birth) + '歳ごろ' : ''}</p>
        {!all.length ? (
          <>
            <p className="mt-3">{dec}年代の経験は、まだ入っていません。この頃のことを思い出してみますか。</p>
            {CUE === 'music' ? <Btn onClick={() => go({ name: 'cue' })}>音楽から思い出す</Btn> : null}
            <Btn kind={CUE === 'music' ? 'line' : 'primary'} onClick={() => newRecord(go, 'exp')}>この年代の経験を足す</Btn>
          </>
        ) : (
          <>
            {all.length > 4 ? <Chips items={['すべて', ...FIELDS]} value={filter + 1} onChange={i => setFilter(i - 1)} label="分野で絞り込む" /> : null}
            {all.length > 4 && used.length ? (
              <div className="-mt-1 mb-3 flex flex-wrap gap-2" role="group" aria-label="気持ちで絞り込む">
                {used.map(f => <button key={f.key} type="button" className="chip" aria-pressed={feel === f.key} onClick={() => setFeel(feel === f.key ? '' : f.key)}>{f.label}</button>)}
              </div>
            ) : null}
            {list.length ? null : <Sub>この条件に合う経験は、この年代にはまだありません。</Sub>}
            <ExpGrid>
              {list.map(x => {
                const on = picked.includes(x.id)
                return (
                  <div key={x.id} className="item">
                    <ExpCard x={x} photo={photos?.get(x.id)?.[0]} pressed={on || undefined} onClick={() => go({ name: 'detail', id: x.id })}
                      corner={<button type="button" className="corner pick" aria-pressed={on} aria-label={titleOf(x) + 'を比べる相手に選ぶ'} onClick={() => toggle(x.id)}>{on ? '選択中' : '比べる'}</button>} />
                  </div>
                )
              })}
              <button type="button" className="addcard" onClick={() => newRecord(go, 'exp')}>＋ この年代に足す</button>
            </ExpGrid>
          </>
        )}
      </motion.div>
      {items.length >= 2 ? <Btn kind="line" className="mt-8" onClick={() => go({ name: 'choose' })}>２つを並べてみる</Btn> : null}
    </>
  )
}

/* ---- １つの経験 ---- */
export function Detail({ id }: { id: number }) {
  const { go, setPicked, dir } = useNav()
  const items = useItems(), axes = useAxes(), st = useSettings(), photos = usePhotoIndex()
  if (!items || !axes || !st) return null
  const x = items.find(i => i.id === id)
  if (!x) return (<><Title>この経験は見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'review' })}>見返すへ</Btn></>)
  const dec = decadeOf(x.year), all = inDecade(items, dec), no = all.findIndex(y => y.id === id)
  const related = axes.filter(a => a.ids.includes(id))
  const photo = photos?.get(id)?.[0]
  const remove = async () => {
    if (!confirm('「' + titleOf(x) + '」を消しますか？元に戻せません。' + (related.length ? '\nこの経験から生まれた言葉は残ります。' : ''))) return
    await db.items.delete(id); await db.photos.where('itemId').equals(id).delete(); setPicked([])
    go({ name: 'review' }, { replace: true })
  }
  const face = (k: 'good' | 'hard') => (
    <div className="glass mt-3 p-5">
      <b className={'t-cap !font-bold ' + (k === 'good' ? '!text-good' : '!text-hard')}>{WORDS[k]}</b>
      {x[k] ? <p className="pre mt-1.5">{x[k]}</p> : <p className="mt-1.5 text-muted">まだ書いていません。</p>}
      {x[k] ? null : <Btn kind="quiet" onClick={() => editRecord(go, id, k)}>書き足す</Btn>}
    </div>
  )
  return (
    <>
      <BackBtn onClick={() => go({ name: 'disc', dec })} label="一覧へ" />
      <div className="detail">
      <div className="detail-deck">
      {/* 開いた経験のレコード：ジャケットとラベルは本人の写真。写真がなければ年代の色 */}
      <Deck dec={dec} photo={photo ?? null} position={all.length > 1 ? no / (all.length - 1) : 0} drop={dir === 1} />
      </div>
      <div className="detail-body">
      <div className="detail-head relative -mt-6 flex items-end gap-4" style={{ '--tone': toneOf(dec) } as React.CSSProperties}>
        <Jacket dec={dec} photo={photo ?? null} className="mine w-[96px] flex-none min-[900px]:w-[150px]" />
        <div className="min-w-0">
        <span className="yearline">{dec}年代 ・ {x.year}年<span className="sr-only">　{no + 1} 曲目</span></span>
        <h1 className="t-title mt-0.5">{titleOf(x)}</h1>
        <p className="t-sub mt-1">{metaOf(x, st.birth)}</p>
        </div>
      </div>
      <div>
        {x.feelings?.length ? (
          <div className="mt-3 flex flex-wrap gap-2" aria-label="その時の気持ち">
            {x.feelings.map(k => feelingOf(k)).filter(Boolean).map(f => <span key={f!.key} className="glass !rounded-full px-3.5 py-1.5 text-[0.9375rem] font-semibold">{f!.label}</span>)}
          </div>
        ) : null}
      </div>
      <Gallery itemId={id} />
      {CUE === 'music' ? <SongRow song={x.song} /> : null}
      <ScaleView x={x} />
      <KindView x={x} />
      {face('good')}{face('hard')}
      <Btn className="mt-6" onClick={() => { setPicked([id]); go({ name: 'choose' }) }}>ほかの経験と並べて比べる</Btn>
      <Btn kind="line" onClick={() => editRecord(go, id)}>書き足す・直す</Btn>
      {related.length ? (
        <>
          <Head>この経験から生まれた言葉</Head>
          {related.map(a => (
            <Tap key={a.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-bold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}>{lastOf(a).body}</Tap>
          ))}
        </>
      ) : null}
      <Btn kind="danger" className="mt-6" onClick={remove}>この経験を消す</Btn>
      </div>
      </div>
    </>
  )
}
