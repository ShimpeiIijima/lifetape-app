import { useEffect, useMemo, useRef, useState } from 'react'
import { CUE, QUESTIONS, WORDS } from '../config'
import { SongRow, songText } from '../cue/music'
import { useAxes, useDraft, useIntro, useItems, type Item } from '../db'
import { ExpCard, ExpGrid } from '../ExpCard'
import { newRecord, newRecordWithPhotos } from '../lib'
import { usePhotoIndex } from '../photos'
import { useNav } from '../nav'
import { Btn, Head, Row, Sub, Title } from '../ui'

/* ホーム：経験を足す入口（写真を置くだけで始められる）と、経験に添えた曲を1つ（開くたびに無作為）。
   ほかの行き先はメニューにあるので、ここに写しを置かない。 */
export default function Home() {
  const { go } = useNav()
  const items = useItems(), axes = useAxes(), dr = useDraft(), intro = useIntro(), photos = usePhotoIndex()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false)
  const [seed, setSeed] = useState(() => Math.random())
  const start = async (files: File[]) => { setBusy(true); try { await newRecordWithPhotos(go, files) } finally { setBusy(false) } }
  const startRef = useRef(start); startRef.current = start
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter(f => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); startRef.current(files) }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  }, [])
  /* 曲ごとに、その曲を添えた経験をまとめる */
  const songs = useMemo(() => {
    const m = new Map<string, Item[]>()
    for (const x of items ?? []) if (x.song?.title) { const k = songText(x.song); m.set(k, [...(m.get(k) ?? []), x]) }
    return [...m.values()]
  }, [items])
  if (!items || !axes || !dr || !intro) return null
  const answered = QUESTIONS.filter(q => intro[q.key] !== undefined).length
  const pick = songs.length ? songs[Math.min(songs.length - 1, Math.floor(seed * songs.length))] : null
  const another = () => { if (songs.length < 2) return; let s = seed; while (songs[Math.floor(s * songs.length)] === pick) s = Math.random(); setSeed(s) }
  return (
    <div className="home">
      <Title>{items.length ? '思い出したことを、また１つ。' : '最初の経験を、１つ足してみましょう。'}</Title>
      {dr.draft ? <><Btn onClick={() => go({ name: 'record' })}>続きを書く</Btn><Sub>書きかけの記録があります。</Sub></> : null}
      <div className={'homedrop' + (over ? ' over' : '')}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); start([...e.dataTransfer.files]) }}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="8.5" cy="10" r="1.6" /><path d="M21 15l-4.5-4.5L8 19" /></svg>
        <b>{busy ? '読み込んでいます…' : '写真やスクショを、ここに置く'}</b>
        <span className="t-sub">置くだけで、新しい経験が始まります。貼り付け（⌘V / Ctrl+V）でも始められます。</span>
        <div className="acts">
          <button type="button" className="pillbtn dark" onClick={() => input.current?.click()}>写真を選ぶ</button>
          <button type="button" className="pillbtn" onClick={() => newRecord(go, 'exp')}>写真なしで足す</button>
        </div>
        <input ref={input} id="homefile" type="file" accept="image/*" multiple hidden onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) start(fs) }} />
      </div>
      <p className="counts mt-5">経験 <b>{items.length}</b> 件　{WORDS.axis} <b>{axes.length}</b> 件</p>
      {CUE === 'music' ? (
        <section className="todaymusic">
          <div className="flex items-center justify-between gap-4">
            <Head>きょうの音楽</Head>
            {songs.length > 1 ? <button type="button" className="pillbtn mt-6" onClick={another}>ほかの曲</button> : null}
          </div>
          {pick ? (
            <>
              <Sub>経験に添えた曲から、１つ。聴くと、その頃のことを思い出すかもしれません。</Sub>
              <SongRow song={pick[0].song} />
              <ExpGrid>{pick.map(x => <ExpCard key={x.id} x={x} photo={photos?.get(x.id)?.[0]} onClick={() => go({ name: 'detail', id: x.id })} />)}</ExpGrid>
            </>
          ) : (
            <>
              <Sub>経験に曲を添えると、ここにその中から１つが出ます。その頃に聴いていた曲から、経験を思い出すこともできます。</Sub>
              <Btn kind="line" onClick={() => go({ name: 'cue' })}>音楽から思い出す</Btn>
            </>
          )}
        </section>
      ) : null}
      {answered < QUESTIONS.length
        ? <div className="mt-8"><Row title="最初の10問" sub={answered ? 'あと ' + (QUESTIONS.length - answered) + ' 問。続きから答えられます' : 'タップで答える10問。自分の好みを先に書き留めておきます'} onClick={() => go({ name: 'intro' })} /></div>
        : null}
    </div>
  )
}
