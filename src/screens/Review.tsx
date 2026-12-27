import { MemoView } from '../Memo'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CUE, FEELINGS, FIELDS, WORDS, decadeOf, feelingOf, toneOf } from '../config'
import { db, lastOf, useAxes, useItems, useSettings } from '../db'
import { Gallery, Thumb, usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid, Feels } from '../ExpCard'
import { KindView, ScaleView } from '../Scales'
export { Feels }
import { SongRow } from '../cue/music'
import { Cassette, HAS_CASSETTE, Tape } from '../Cassette'
import { Deck } from '../Deck'
import { coverOf, PHOTO, Pic } from '../pic'
import { editRecord, inDecade, metaOf, newRecord, shelfDecades, titleOf } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Chips, Head, Sub, Tap, Title } from '../ui'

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
  const { go, setPicked } = useNav()
  const items = useItems(), st = useSettings()
  const [filter, setFilter] = useState(-1), [feel, setFeel] = useState('')
  const photos = usePhotoIndex()
  if (!items || !st) return null
  const all = inDecade(items, dec), birth = st.birth
  const list = all.filter(x => (filter < 0 || x.field === filter) && (!feel || x.feelings?.includes(feel)))
  const used = FEELINGS.filter(f => all.some(x => x.feelings?.includes(f.key)))
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Title>これまでの経験</Title>
        {items.length >= 2 ? <button type="button" className="pillbtn" onClick={() => { setPicked([]); go({ name: 'choose' }) }}>２つを比べる</button> : null}
      </div>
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
            {CUE === 'music' ? <Btn onClick={() => go({ name: 'music' })}>音楽から思い出す</Btn> : null}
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
                return (
                  <div key={x.id} className="item">
                    <ExpCard x={x} photo={photos?.get(x.id)?.[0]} onClick={() => go({ name: 'detail', id: x.id })} />
                  </div>
                )
              })}
              <button type="button" className="addcard" onClick={() => newRecord(go, 'exp')}>＋ この年代に足す</button>
            </ExpGrid>
          </>
        )}
      </motion.div>
    </>
  )
}

const opened = new Set<number>()
/* ---- １つの経験 ---- */
export function Detail({ id }: { id: number }) {
  const { go, setPicked, dir } = useNav()
  const items = useItems(), axes = useAxes(), st = useSettings(), photos = usePhotoIndex()
  const calm = useReducedMotion()
  /* 大きいレコードを見せるのは、初めて開いた時だけ。戻って来た時、一度開いた経験、動きを減らす設定では最初から小さく止める */
  const [big, setBig] = useState(() => dir === 1 && !calm && !opened.has(id))
  useEffect(() => {
    opened.add(id)
    if (!big) return
    const end = () => setBig(false)
    const t = setTimeout(end, 4300)
    /* 動きを待たせない：途中でクリック、スクロール、キー操作があればすぐ小さくする */
    const ev = ['pointerdown', 'wheel', 'keydown', 'touchmove'] as const
    const arm = setTimeout(() => ev.forEach(e => addEventListener(e, end, { passive: true })), 300)
    return () => { clearTimeout(t); clearTimeout(arm); ev.forEach(e => removeEventListener(e, end)) }
  }, [big, id])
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
      <b className={'t-cap !font-semibold ' + (k === 'good' ? '!text-good' : '!text-hard')}>{WORDS[k]}</b>
      {x[k] ? <p className="pre mt-1.5">{x[k]}</p> : <p className="mt-1.5 text-muted">まだ書いていません。</p>}
      {x[k] ? null : <Btn kind="quiet" onClick={() => editRecord(go, id, k)}>書き足す</Btn>}
    </div>
  )
  return (
    <div className="detail" style={{ '--tone': toneOf(dec) } as React.CSSProperties}>
      <BackBtn onClick={() => go({ name: 'disc', dec })} label="一覧へ" />
      {/* レコードは開いた時に一度だけ。約3秒で小さく止まり、題の横の盤を押すとまた回る */}
      <AnimatePresence initial={false}>
        {big ? (
          <motion.div key="deck" className="detail-deck" exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
            {HAS_CASSETTE ? <Cassette dec={dec} /> : <Deck dec={dec} photo={photo ?? null} position={all.length > 1 ? no / (all.length - 1) : 0} drop />}
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="detail-head">
        {HAS_CASSETTE ? (
          <button type="button" className="minitape" onClick={() => setBig(true)} aria-label="カセットをもう一度回す" disabled={big} data-hide={big ? '' : undefined}><Tape dec={dec} /></button>
        ) : (
          <button type="button" className="minidisc" onClick={() => setBig(true)} aria-label="レコードをもう一度回す" disabled={big} data-hide={big ? '' : undefined}>
            <Pic data={PHOTO.record} sizes="120px" eager />
            <span className="label">{photo ? <Thumb photo={photo} /> : null}</span>
          </button>
        )}
        <div className="min-w-0">
          <span className="yearline">{dec}年代 ・ {x.year}年<span className="sr-only">　{no + 1} 曲目</span></span>
          <h1 className="t-title mt-0.5">{titleOf(x)}</h1>
          <p className="t-sub mt-1">{metaOf(x, st.birth)}</p>
          {x.feelings?.length ? (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="その時の気持ち">
              {x.feelings.map(k => feelingOf(k)).filter(Boolean).map(f => <span key={f!.key} className="tagchip">{f!.label}</span>)}
            </div>
          ) : null}
        </div>
      </div>
      <ScaleView x={x} />
      <KindView x={x} />
      {x.memo ? <div className="glass memocard mt-3 p-5"><b className="t-cap !font-semibold">メモ</b><MemoView html={x.memo} /></div> : null}
      <div className="grid gap-3 min-[900px]:grid-cols-2">{face('good')}{face('hard')}</div>
      <Gallery itemId={id} />
      {CUE === 'music' ? <SongRow song={x.song} /> : null}
      <Btn className="mt-6" onClick={() => { setPicked([id]); go({ name: 'choose' }) }}>これと比べる</Btn>
      <Btn kind="line" onClick={() => editRecord(go, id)}>書き足す・直す</Btn>
      {related.length ? (
        <>
          <Head>この経験から生まれた言葉</Head>
          {related.map(a => (
            <Tap key={a.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-semibold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}>{lastOf(a).body}</Tap>
          ))}
        </>
      ) : null}
      <Btn kind="danger" className="mt-6" onClick={remove}>この経験を消す</Btn>
    </div>
  )
}
