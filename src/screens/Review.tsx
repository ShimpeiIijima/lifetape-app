import { MemoView } from '../Memo'
import { useState } from 'react'
import { motion } from 'motion/react'
import { CUE, FEELINGS, FIELDS, WORDS, decadeOf, feelingOf, toneOf } from '../config'
import { db, dropFavItem, lastOf, songsOf, toggleFavItem, useAxes, useFavs, useItems, useSettings } from '../db'
import { Gallery, usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid, Feels } from '../ExpCard'
import { KindView, ScaleView } from '../Scales'
export { Feels }
import { SongRows } from '../cue/music'
import { Player, Tape } from '../Cassette'
import { editRecord, inDecade, metaOf, newRecord, shelfDecades, titleOf } from '../lib'
import { useNav } from '../nav'
import { SideMark } from './Axes'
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
        {items.length >= 2 ? <button type="button" className="pillbtn" onClick={() => { setPicked([]); go({ name: 'choose' }) }}>並べて比べる</button> : null}
      </div>
      <div className="decbar mt-4" role="tablist" aria-label="年代を選ぶ" style={{ '--n': shelfDecades(items, birth).length } as React.CSSProperties}>
        {shelfDecades(items, birth).map(d => {
          const n = inDecade(items, d).length
          return (
            <button key={d} type="button" role="tab" aria-selected={d === dec} className="alb" data-empty={n ? undefined : ''} style={{ '--tone': toneOf(d) } as React.CSSProperties}
              onClick={() => { setFilter(-1); setFeel(''); go({ name: 'disc', dec: d }, { replace: true }) }}>
              <span className="castile"><Tape dec={d} /></span>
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

/* ---- １つの経験：左に再生する装置（中のカセットに紙テープのメモ）、その下に書いたこと。右にタイトルと曲と写真（真平 12/27 23:21） ---- */
export function Detail({ id }: { id: number }) {
  const { go, setPicked, toast } = useNav()
  const items = useItems(), axes = useAxes(), st = useSettings(), favs = useFavs()
  const [again, setAgain] = useState(0)
  if (!items || !axes || !st || !favs) return null
  const x = items.find(i => i.id === id)
  if (!x) return (<><Title>この経験は見つかりません</Title><Btn kind="line" onClick={() => go({ name: 'review' })}>見返すへ</Btn></>)
  const dec = decadeOf(x.year), all = inDecade(items, dec), no = all.findIndex(y => y.id === id)
  const related = axes.filter(a => a.ids.includes(id))
  const remove = async () => {
    if (!confirm('「' + titleOf(x) + '」を消しますか？元に戻せません。' + (related.length ? '\nこの経験から生まれた言葉は残ります。' : ''))) return
    await db.items.delete(id); await db.photos.where('itemId').equals(id).delete(); await dropFavItem(id); setPicked([])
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
      <div className="detail-cols">
        {/* 開いた時に、再生キーが下がってリールが数秒回る。装置を押すと、もう一度回る */}
        <div className="detail-player">
          <button type="button" className="playerbtn" onClick={() => setAgain(n => n + 1)} aria-label="カセットをもう一度回す"><Player dec={dec} memo={titleOf(x)} again={again} /></button>
        </div>
        {/* 思い出す手がかり（タイトル・曲・写真）は装置の右 */}
        <div className="detail-side">
          <div className="detail-head">
            <div className="min-w-0">
              <span className="yearline">{dec}年代 ・ {x.year}年<span className="sr-only">　{no + 1} 曲目</span></span>
              <h1 className="t-title mt-0.5">{titleOf(x)}</h1>
              <p className="t-sub mt-1">{metaOf(x, st.birth)}</p>
            </div>
          </div>
          {CUE === 'music' ? <SongRows songs={songsOf(x)} /> : null}
          <Gallery itemId={id} />
        </div>
        {/* 自分で書いたこと（気持ち・★・きっかけ・メモ・よかった所・しんどかった所）は装置の下 */}
        <div className="detail-info">
          {x.feelings?.length ? (
            <div className="mb-1 flex flex-wrap gap-2" aria-label="その時の気持ち">
              {x.feelings.map(k => feelingOf(k)).filter(Boolean).map(f => <span key={f!.key} className="tagchip">{f!.label}</span>)}
            </div>
          ) : null}
          <ScaleView x={x} />
          <KindView x={x} />
          {x.memo ? <div className="glass memocard mt-3 p-5"><b className="t-cap !font-semibold">メモ</b><MemoView html={x.memo} /></div> : null}
          <div className="detail-faces">{face('good')}{face('hard')}</div>
          <Btn className="mt-6" onClick={() => { setPicked([id]); go({ name: 'choose' }) }}>ほかの経験と並べる</Btn>
          <Btn kind="line" aria-pressed={favs.items.includes(id)} onClick={async () => toast((await toggleFavItem(id)) ? 'お気に入りに入れました' : 'お気に入りから外しました')}>{favs.items.includes(id) ? '♥ お気に入りから外す' : '♡ お気に入りに入れる'}</Btn>
          <Btn kind="line" onClick={() => go({ name: 'axisnew', id })}>この経験から、{WORDS.axis}を残す</Btn>
          <Btn kind="line" onClick={() => editRecord(go, id)}>書き足す・直す</Btn>
          {related.length ? (
            <>
              <Head>この経験から生まれた言葉</Head>
              {related.map(a => (
                <Tap key={a.id} className="card mt-2.5 block w-full px-5 py-4 text-left font-serif text-[1.125rem] font-semibold leading-relaxed cursor-pointer" onClick={() => go({ name: 'axis', id: a.id })}><SideMark a={a} />{lastOf(a).body}</Tap>
              ))}
            </>
          ) : null}
          <Btn kind="danger" className="mt-6" onClick={remove}>この経験を消す</Btn>
        </div>
      </div>
    </div>
  )
}
