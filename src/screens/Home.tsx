/* ホーム：上に「きょうの音楽」の横長カード（design/mockups/39-today-music/SPEC.md、真平 12/27 20:48）、下に棚が3つ（きょう／最近足した経験／年代のアルバム）。見た目の値は design/mockups/38-home/SPEC.md（真平 12/27 20:35 承認）。
   説明文や常設の写真置き場は置かない。写真は画面のどこに置いても新しい経験が始まり、強調はドラッグ中だけ。 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CUE, QUESTIONS, decadeOf, toneOf } from '../config'
import { MusicPlayer, canPlay, songText } from '../cue/music'
import { today, useDraft, useIntro, useItems, useSettings, type Item, type Photo } from '../db'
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

/* きょうの曲は、その日のうちは変えない。選び直した時だけ端末に覚える */
const dayNumber = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000) }
const readToday = () => { try { const v = JSON.parse(localStorage.getItem('lifetape-today') ?? 'null'); return v && v.d === today() ? (v.k as string) : null } catch { return null } }
const writeToday = (k: string) => { try { localStorage.setItem('lifetape-today', JSON.stringify({ d: today(), k })) } catch { /* 覚えられなくても動く */ } }
const Tri = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>

/** きょうの音楽。押すと別の画面へ移らず、その場で試聴の枠と、その曲を添えた経験が開く */
function Today({ songs, photo, holder, open, setOpen, another, photos }: { songs: Item[]; photo?: Photo; holder: Item; open: boolean; setOpen: (v: boolean) => void; another?: () => void; photos: ReturnType<typeof usePhotoIndex> }) {
  const { go } = useNav()
  const song = (songs.find(x => canPlay(x.song)) ?? songs[0]).song, tone = toneOf(decadeOf(holder.year))
  return (
    <section className="today" aria-label="きょうの音楽" style={{ '--tone': tone } as React.CSSProperties}>
      <div className="wide">
        <span className="bg">{photo ? <Thumb photo={photo} /> : null}</span>
        <div className="pane">
          <span className="cap">きょうの音楽</span>
          <b>{song.title}</b>
          {song.artist ? <span className="artist">{song.artist}</span> : null}
          <span className="btns">
            <button type="button" className="listen" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '閉じる' : <><Tri />{canPlay(song) ? '聴いて思い出す' : 'この曲の経験を見る'}</>}</button>
            {another ? <button type="button" className="other" onClick={another}>ほかの曲にする</button> : null}
          </span>
        </div>
        <span className="tagline">{holder.year}年　{titleOf(holder)}{songs.length > 1 ? '　ほか' + (songs.length - 1) + '件' : ''}</span>
      </div>
      {open ? (
        <div className="opened">
          {canPlay(song) ? <MusicPlayer key={song.tid} song={song} /> : null}
          <div className="shelfhead"><h2>この曲を添えた経験　<span className="n">{songs.length}件</span></h2></div>
          <div className="sqshelf">
            {songs.map(x => {
              const p = photos?.get(x.id)?.[0]
              return (
                <button key={x.id} type="button" className="sq" onClick={() => go({ name: 'detail', id: x.id })} style={{ '--tone': toneOf(decadeOf(x.year)) } as React.CSSProperties}>
                  <span className="pic">{p ? <Thumb photo={p} /> : <span className="textcard"><span>{titleOf(x)}</span></span>}</span>
                  {p ? <b>{titleOf(x)}</b> : null}<span className="cap">{x.year}年</span>
                </button>
              )
            })}
            <button type="button" className="sq addsq" onClick={() => newRecord(go, 'cue', song)}><span className="pic"><span className="plus">＋</span></span><b>この曲で思い出した経験を足す</b></button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default function Home() {
  const { go } = useNav()
  const items = useItems(), dr = useDraft(), intro = useIntro(), st = useSettings(), photos = usePhotoIndex()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [play, setPlay] = useState(false)
  const [chosen, setChosen] = useState<string | null>(() => readToday())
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
  /* きょうの音楽：添えた曲から無作為に1つ。その日のうちは同じ曲（真平 12/27 20:49）。「ほかの曲にする」で替える */
  const keyOf = (xs: Item[]) => songText(xs[0].song)
  const pick = CUE !== 'music' || !songs.length ? null : songs.find(xs => keyOf(xs) === chosen) ?? songs[Math.floor(dayNumber() % songs.length)]
  const another = () => { const rest = songs.filter(xs => xs !== pick); const nx = keyOf(rest[Math.floor(Math.random() * rest.length)]); writeToday(nx); setChosen(nx); setPlay(false) }
  const photoOf = (xs: Item[]): Photo | undefined => { for (const x of xs) { const p = photos?.get(x.id)?.[0]; if (p) return p } }
  const recent = [...items].sort((a, b) => b.id - a.id)

  const add = dr.draft
    ? <TCard key="add" kind="add" onClick={() => go({ name: 'record' })} top={<span className="plus">＋</span>} cap="書きかけ" name="続きを書く" note="書きかけの記録があります" />
    : <TCard key="add" kind="add" onClick={() => (matchMedia('(min-width: 900px)').matches ? input.current?.click() : newRecord(go, 'exp'))} top={<span className="plus">＋</span>} cap="新しく" name={busy ? '読み込んでいます…' : '経験を足す'} note="写真を置く・選ぶ・貼り付ける" />
  const ten = left ? <TCard key="ten" kind="ten" onClick={() => go({ name: 'intro' })} top={<span className="big">10</span>} cap={left < QUESTIONS.length ? 'あと ' + left + ' 問' : 'タップで答える'} name="最初の10問" note={left < QUESTIONS.length ? '続きから答える' : 'いまの自分を確かめる'} /> : null
  const first = [add, ten].filter(Boolean)
  /* 空いた分だけ、経験のある年代のアルバムを新しく足した順に並べる */
  const decs = [...new Set(recent.map(x => decadeOf(x.year)))].slice(0, Math.max(0, 4 - first.length))
  const albums = shelfDecades(items, null)

  return (
    <div className="home">
      <Title>ホーム</Title>
      {pick ? <Today songs={pick} photo={photoOf(pick)} holder={pick.find(x => photos?.get(x.id)?.[0]) ?? pick[0]} open={play} setOpen={setPlay} another={songs.length > 1 ? another : undefined} photos={photos} /> : null}
      {/* 曲をまだ1つも添えていない時は、同じ形のカードが「音楽から思い出す」の入口になる（真平 12/27 20:50） */}
      {!pick && CUE === 'music' ? (
        <section className="today" aria-label="音楽から思い出す" style={{ '--tone': toneOf(1980) } as React.CSSProperties}>
          <div className="wide">
            <span className="bg"><Cover dec={1980} sizes="(min-width: 900px) 1128px, 100vw" /></span>
            <div className="pane">
              <span className="cap">音楽から思い出す</span>
              <b>その頃の曲を聴いて、思い出す</b>
              <span className="btns"><button type="button" className="listen" onClick={() => go({ name: 'cue' })}>曲を探す</button></span>
            </div>
          </div>
        </section>
      ) : null}
      <div className="shelfhead"><h2>きょう</h2></div>
      <div className="tshelf">
        {first}
        {decs.map(d => <TCard key={d} kind="glassy" onClick={() => go({ name: 'disc', dec: d })} bg={<Cover dec={d} sizes="248px" />} cap="アルバム" name={d + '年代'} note={'経験 ' + inDecade(items, d).length + '件'} />)}
      </div>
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
