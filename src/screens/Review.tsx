import { useState } from 'react'
import { motion } from 'motion/react'
import { CUE, FEELINGS, FIELDS, WORDS, decadeOf, feelingOf } from '../config'
import { db, lastOf, useAxes, useItems, useSettings, type Item } from '../db'
import { Gallery, Thumb, usePhotoIndex } from '../photos'
import { SongRow, songText } from '../cue/music'
import { Deck } from '../Deck'
import { editRecord, inDecade, metaOf, newRecord, shelfDecades, titleOf } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Chips, Head, Jacket, Sub, Tap, Title } from '../ui'

/* ---- 見返す：年代のアルバムの棚 ---- */
export const Feels = ({ x, className = '' }: { x: Item; className?: string }) =>
  x.feelings?.length ? <span className={'feels ' + className} aria-label={'気持ち：' + x.feelings.map(k => feelingOf(k)?.label).join('、')}>{x.feelings.map(k => feelingOf(k)?.emoji).join(' ')}</span> : null

export function Review() {
  const { go } = useNav()
  const items = useItems(), st = useSettings()
  if (!items || !st) return null
  return (
    <>
      <Title>見返す</Title>
      <Sub>年代ごとのアルバムです。経験は、その年の年代のアルバムに１曲として入っていきます。</Sub>
      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-7 min-[900px]:grid-cols-4">
        {shelfDecades(items, st.birth).map((dec, i) => {
          const n = inDecade(items, dec).length
          return (
            <motion.button key={dec} type="button" className="alb block text-left cursor-pointer" onClick={() => go({ name: 'disc', dec })}
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, type: 'spring', stiffness: 200, damping: 24 }} whileTap={{ scale: 0.96 }}>
              <Jacket dec={dec} count={n} layoutId={'jk-' + dec} sizes="(min-width: 480px) 208px, 44vw" eager={i < 4} />
              <b className="mt-3 block leading-tight">{dec}年代</b>
              <span className="t-cap">{n ? n + ' 曲' : 'この年代を思い出す'}</span>
            </motion.button>
          )
        })}
      </div>
      {items.length >= 2 ? <Btn kind="line" className="mt-8" onClick={() => go({ name: 'choose' })}>２つを並べてみる</Btn> : null}
    </>
  )
}

/* ---- １枚のアルバム：その年代の経験が曲として並ぶ ---- */
export function Disc({ dec }: { dec: number }) {
  const { go, picked, setPicked, toast, dir } = useNav()
  const items = useItems(), st = useSettings()
  const [tab, setTab] = useState(0), [filter, setFilter] = useState(-1), [feel, setFeel] = useState('')
  const photos = usePhotoIndex()
  if (!items || !st) return null
  const all = inDecade(items, dec), side = tab ? 'hard' : 'good', birth = st.birth
  const list = all.filter(x => (filter < 0 || x.field === filter) && (!feel || x.feelings?.includes(feel)))
  const used = FEELINGS.filter(f => all.some(x => x.feelings?.includes(f.key)))
  const toggle = (id: number) => {
    if (picked.includes(id)) setPicked(picked.filter(i => i !== id))
    else if (picked.length >= 2) toast('並べるのは２つまでです。どちらかを外してください')
    else setPicked([...picked, id])
  }
  return (
    <>
      <BackBtn onClick={() => go({ name: 'review' })} label="アルバムの棚へ" />
      <Deck dec={all.length ? dec : null} position={null} drop={dir === 1} />
      <div className="relative -mt-9 flex items-end gap-4">
        <Jacket dec={dec} count={all.length} layoutId={'jk-' + dec} className="w-[84px] flex-none" sizes="84px" eager />
        <div className="min-w-0 pb-1">
          <h1 className="t-title !text-[1.75rem]">{dec}年代</h1>
          <p className="t-cap">{dec}〜{dec + 9}年 ・ {all.length} 曲{birth && dec + 9 >= birth ? ' ・ ' + Math.max(0, dec - birth) + '〜' + (dec + 9 - birth) + '歳ごろ' : ''}</p>
        </div>
      </div>
      {!all.length ? (
        <>
          <p className="mt-5">{dec}年代の経験は、まだ入っていません。この頃のことを思い出してみますか。</p>
          {CUE === 'music' ? <Btn onClick={() => go({ name: 'cue' })}>♪ 音楽から思い出す</Btn> : null}
          <Btn kind={CUE === 'music' ? 'line' : 'primary'} onClick={() => newRecord(go, 'exp')}>✎ この年代の経験を書く</Btn>
        </>
      ) : (
        <>
          <div className="seg mt-5" role="tablist">
            {[WORDS.good, WORDS.hard].map((t, i) => (
              <button key={t} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>
                {tab === i ? <motion.span layoutId="segthumb" className="thumb" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>
          <Chips items={['すべて', ...FIELDS]} value={filter + 1} onChange={i => setFilter(i - 1)} label="分野で絞り込む" />
          {used.length ? (
            <div className="-mt-1 mb-3 flex flex-wrap gap-2" role="group" aria-label="気持ちで絞り込む">
              {used.map(f => <button key={f.key} type="button" className="chip" aria-pressed={feel === f.key} onClick={() => setFeel(feel === f.key ? '' : f.key)}>{f.emoji} {f.label}</button>)}
            </div>
          ) : null}
          {list.length ? null : <Sub>この条件に合う経験は、このアルバムにはまだありません。</Sub>}
          {list.map(x => {
            const on = picked.includes(x.id), no = all.indexOf(x) + 1, ph = photos?.get(x.id)?.[0]
            return (
              <div key={x.id} className="item card mt-3 overflow-hidden">
                <Tap className="open flex w-full gap-3.5 px-4 pt-4 pb-2 text-left cursor-pointer" onClick={() => go({ name: 'detail', id: x.id })}>
                  <span aria-hidden="true" className="w-6 flex-none pt-0.5 text-center font-bold tabular-nums text-muted">{no}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3"><b className="leading-snug">{titleOf(x)}</b><span className="t-cap flex-none tabular-nums">{x.year}</span></span>
                    <Feels x={x} className="mt-1 block text-[1.125rem]" />
                    {x[side] || !x.feelings?.length ? (
                      <span className={'pre mt-1.5 block text-[0.9375rem] leading-relaxed ' + (x[side] ? (tab ? 'text-hard' : 'text-good') : 'text-muted')}>
                        {x[side] || WORDS[side] + 'は、まだ書いていません。'}
                      </span>
                    ) : null}
                    {CUE === 'music' && songText(x.song) ? <span className="t-cap mt-1.5 block">♪ {songText(x.song)}</span> : null}
                  </span>
                  {ph ? <Thumb photo={ph} className="h-[72px] w-[72px] flex-none rounded-xl" /> : null}
                </Tap>
                <div className="flex justify-end px-3 pb-3">
                  <button type="button" className="chip pick" aria-pressed={on} aria-label={titleOf(x) + 'を比べる相手に選ぶ'} onClick={() => toggle(x.id)}>{on ? '✓ 選択中' : '比べる'}</button>
                </div>
              </div>
            )
          })}
        </>
      )}
    </>
  )
}

/* ---- １つの経験 ---- */
export function Detail({ id }: { id: number }) {
  const { go, setPicked } = useNav()
  const items = useItems(), axes = useAxes(), st = useSettings()
  if (!items || !axes || !st) return null
  const x = items.find(i => i.id === id)
  if (!x) return (<><Title>この経験は見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'review' })}>見返すへ</Btn></>)
  const dec = decadeOf(x.year), all = inDecade(items, dec), no = all.findIndex(y => y.id === id)
  const related = axes.filter(a => a.ids.includes(id))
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
      <BackBtn onClick={() => go({ name: 'disc', dec })} label="収録曲へ" />
      <Deck dec={dec} position={all.length > 1 ? no / (all.length - 1) : 0} />
      <div className="relative -mt-6">
        <span className="t-cap">{dec}年代　{no + 1} 曲目</span>
        <h1 className="t-title mt-0.5">{titleOf(x)}</h1>
        <p className="t-sub mt-1">{metaOf(x, st.birth)}</p>
        {x.feelings?.length ? (
          <div className="mt-3 flex flex-wrap gap-2" aria-label="その時の気持ち">
            {x.feelings.map(k => feelingOf(k)).filter(Boolean).map(f => <span key={f!.key} className="glass !rounded-full px-3.5 py-1.5 text-[0.9375rem] font-semibold">{f!.emoji} {f!.label}</span>)}
          </div>
        ) : null}
      </div>
      <Gallery itemId={id} />
      {CUE === 'music' ? <SongRow song={x.song} /> : null}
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
    </>
  )
}
