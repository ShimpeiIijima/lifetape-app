/* ホーム：棚が3つ（きょう／最近足した経験／年代のアルバム）。見た目の値は design/mockups/38-home/SPEC.md（真平 12/27 20:35 承認）。
   説明文や常設の写真置き場は置かない。写真は画面のどこに置いても新しい経験が始まり、強調はドラッグ中だけ。 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CUE, QUESTIONS, decadeOf, toneOf } from '../config'
import { SpotifyPlayer, songText } from '../cue/music'
import { useDraft, useIntro, useItems, useSettings, type Item, type Photo } from '../db'
import { inDecade, newRecord, newRecordWithPhotos, shelfDecades, titleOf } from '../lib'
import { Thumb, usePhotoIndex } from '../photos'
import { coverOf, Pic } from '../pic'
import { useNav } from '../nav'
import { Title } from '../ui'

const Cover = ({ dec, sizes }: { dec: number; sizes: string }) => {
  const cv = coverOf(dec)
  return cv.standin || dec < 1970 ? <span className="nocover" style={{ background: toneOf(dec) }}>{dec}</span> : <Pic data={cv.pic} sizes={sizes} eager />
}
/** 縦長のカード。下の帯に、小さい見出し／大きい名前／補足 */
function TCard({ kind, onClick, bg, top, cap, name, note, children, label }: { kind: string; onClick: () => void; bg?: ReactNode; top?: ReactNode; cap: string; name: string; note?: string; children?: ReactNode; label?: string }) {
  return (
    <div className={'tcard ' + kind}>
      <button type="button" className="hit" onClick={onClick} aria-label={label ?? name}>
        {bg ? <span className="bg">{bg}</span> : null}
        {top}
        <span className="foot"><span className="cap">{cap}</span><b>{name}</b>{note ? <span className="cap">{note}</span> : null}</span>
      </button>
      {children}
    </div>
  )
}

export default function Home() {
  const { go } = useNav()
  const items = useItems(), dr = useDraft(), intro = useIntro(), st = useSettings(), photos = usePhotoIndex()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [play, setPlay] = useState(false)
  const [seed, setSeed] = useState(() => Math.random())
  const start = async (files: File[]) => { setBusy(true); try { await newRecordWithPhotos(go, files) } finally { setBusy(false) } }
  const startRef = useRef(start); startRef.current = start
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter(f => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); startRef.current(files) }
    }
    /* 画面のどこに置いても受け取る。強調するのは、ファイルを引きずっている間だけ */
    const hasFiles = (e: DragEvent) => [...(e.dataTransfer?.types ?? [])].includes('Files')
    let depth = 0
    const enter = (e: DragEvent) => { if (hasFiles(e)) { depth++; setOver(true) } }
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setOver(false) }
    const dragover = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault() }
    const drop = (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; setOver(false); startRef.current([...(e.dataTransfer?.files ?? [])]) }
    document.addEventListener('paste', paste); addEventListener('dragenter', enter); addEventListener('dragleave', leave); addEventListener('dragover', dragover); addEventListener('drop', drop)
    return () => { document.removeEventListener('paste', paste); removeEventListener('dragenter', enter); removeEventListener('dragleave', leave); removeEventListener('dragover', dragover); removeEventListener('drop', drop) }
  }, [])
  /* 曲ごとに、その曲を添えた経験をまとめる */
  const songs = useMemo(() => {
    const m = new Map<string, Item[]>()
    for (const x of items ?? []) if (x.song?.title) { const k = songText(x.song); m.set(k, [...(m.get(k) ?? []), x]) }
    return [...m.values()]
  }, [items])
  if (!items || !dr || !intro || !st) return null
  const left = QUESTIONS.filter(q => intro[q.key] === undefined).length
  const pick = CUE === 'music' && songs.length ? songs[Math.min(songs.length - 1, Math.floor(seed * songs.length))] : null
  const another = () => { let s = seed; while (songs[Math.min(songs.length - 1, Math.floor(s * songs.length))] === pick) s = Math.random(); setSeed(s); setPlay(false) }
  const photoOf = (xs: Item[]): Photo | undefined => { for (const x of xs) { const p = photos?.get(x.id)?.[0]; if (p) return p } }
  const recent = [...items].sort((a, b) => b.id - a.id)
  const glassBg = (xs: Item[]) => { const p = photoOf(xs); return p ? <Thumb photo={p} /> : <span className="fill" style={{ background: toneOf(decadeOf(xs[0].year)) }} /> }

  const add = dr.draft
    ? <TCard key="add" kind="add" onClick={() => go({ name: 'record' })} top={<span className="plus">＋</span>} cap="書きかけ" name="続きを書く" note="書きかけの記録があります" />
    : <TCard key="add" kind="add" onClick={() => (matchMedia('(min-width: 900px)').matches ? input.current?.click() : newRecord(go, 'exp'))} top={<span className="plus">＋</span>} cap="新しく" name={busy ? '読み込んでいます…' : '経験を足す'} note="写真を置く・選ぶ・貼り付ける" />
  const ten = left ? <TCard key="ten" kind="ten" onClick={() => go({ name: 'intro' })} top={<span className="big">10</span>} cap={left < QUESTIONS.length ? 'あと ' + left + ' 問' : 'タップで答える'} name="最初の10問" note={left < QUESTIONS.length ? '続きから答える' : 'いまの自分を確かめる'} /> : null
  const music = pick ? (
    <TCard key="music" kind="music glassy" onClick={() => go({ name: 'detail', id: pick[0].id })} bg={glassBg(pick)} cap="きょうの音楽" name={pick[0].song.title} note={pick[0].song.artist} label={pick[0].song.title + 'を添えた経験を開く'}>
      {pick[0].song.sid ? <button type="button" className="playbtn" style={{ color: toneOf(decadeOf(pick[0].year)) }} aria-label={pick[0].song.title + 'を試聴する'} aria-pressed={play} onClick={() => setPlay(true)}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg></button> : null}
    </TCard>
  ) : null
  const cue = CUE === 'music' && !items.length ? <TCard key="cue" kind="glassy" onClick={() => go({ name: 'cue' })} bg={<Cover dec={1980} sizes="248px" />} cap="音楽から" name="思い出す" note="その頃の曲を聴いて、思い出す" label="音楽から思い出す" /> : null
  const first = (items.length ? [music, add, ten] : [add, cue, ten]).filter(Boolean)
  /* 空いた分だけ、経験のある年代のアルバムを新しく足した順に並べる */
  const decs = [...new Set(recent.map(x => decadeOf(x.year)))].slice(0, Math.max(0, 4 - first.length))
  const albums = shelfDecades(items, null)

  return (
    <div className="home">
      <Title>ホーム</Title>
      <div className="shelfhead"><h2>きょう</h2>{songs.length > 1 && pick ? <button type="button" className="mini" onClick={another}>ほかの曲にする</button> : null}</div>
      <div className="tshelf">
        {first}
        {decs.map(d => <TCard key={d} kind="glassy" onClick={() => go({ name: 'disc', dec: d })} bg={<Cover dec={d} sizes="248px" />} cap="アルバム" name={d + '年代'} note={'経験 ' + inDecade(items, d).length + '件'} />)}
      </div>
      {play && pick?.[0].song.sid ? <div className="homeplayer"><SpotifyPlayer sid={pick[0].song.sid} /></div> : null}
      {recent.length ? (
        <>
          <div className="shelfhead"><h2><button type="button" onClick={() => go({ name: 'review' })}>最近足した経験 <span aria-hidden="true">›</span></button></h2></div>
          <div className="sqshelf">
            {recent.slice(0, 6).map(x => {
              const p = photos?.get(x.id)?.[0]
              return (
                <button key={x.id} type="button" className="sq" onClick={() => go({ name: 'detail', id: x.id })} style={{ '--tone': toneOf(decadeOf(x.year)) } as React.CSSProperties}>
                  <span className="pic">{p ? <Thumb photo={p} /> : <span className="textcard"><span>{titleOf(x)}</span></span>}</span>
                  {p ? <b>{titleOf(x)}</b> : null}<span className="cap">{x.year}年</span>
                </button>
              )
            })}
          </div>
        </>
      ) : null}
      <div className="shelfhead"><h2><button type="button" onClick={() => go({ name: 'review' })}>年代のアルバム <span aria-hidden="true">›</span></button></h2></div>
      <div className="sqshelf">
        {albums.map(d => {
          const n = inDecade(items, d).length
          return <button key={d} type="button" className="sq" onClick={() => go({ name: 'disc', dec: d })}><span className="pic"><Cover dec={d} sizes="(min-width: 900px) 170px, 30vw" /></span><b>{d}年代</b>{n ? <span className="cap">{n}件</span> : null}</button>
        })}
      </div>
      <input ref={input} id="homefile" type="file" accept="image/*" multiple hidden onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) start(fs) }} />
      {over ? <div className="dropveil" aria-hidden="true"><b>ここに置くと、新しい経験が始まります</b></div> : null}
    </div>
  )
}
