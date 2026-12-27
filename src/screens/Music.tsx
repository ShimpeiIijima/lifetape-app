/* 音楽の画面（真平 12/27 21:05、値は design/mockups/39-today-music/SPEC.md の末尾）。
   一番上に曲を探す欄、その下に登録した曲のリスト。行を押すとその場で開き、Apple Music の枠と、その曲を添えた経験が並ぶ。
   曲は「思い出すきっかけ」なので、気持ちや分野などの分類とは混ぜず、この画面だけで扱う。
   年・年代の色は、曲の発売年ではなく、添えた経験の年から出す。ジャケット画像は出さない（確認中）。 */
import { useState } from 'react'
import { decadeOf, toneOf } from '../config'
import { songOf } from '../cue/apple'
import { canPlay, songText } from '../cue/music'
import { SongSearch } from '../cue/SongSearch'
import { useItems, type Item, type Song } from '../db'
import { newRecord } from '../lib'
import { Thumb, usePhotoIndex } from '../photos'
import { SongShelf } from '../SongShelf'
import { useNav } from '../nav'
import { Title } from '../ui'

export default function Music() {
  const { go } = useNav()
  const items = useItems(), photos = usePhotoIndex()
  const [open, setOpen] = useState<string | null>(null)
  const [found, setFound] = useState<Song | null>(null)
  if (!items) return null
  const groups = new Map<string, Item[]>()
  for (const x of items) if (x.song?.title) { const k = songText(x.song); groups.set(k, [...(groups.get(k) ?? []), x]) }
  /* 新しく添えた順 */
  const rows = [...groups.entries()].map(([k, xs]) => ({ k, xs: [...xs].sort((a, b) => b.id - a.id) })).sort((a, b) => b.xs[0].id - a.xs[0].id)
  return (
    <div className="musicpage">
      <Title>音楽</Title>
      <SongSearch keep picked={found?.tid} placeholder="曲名・歌手で探す" onPick={h => { setFound(songOf(h)); setOpen(null) }}
        after={<button type="button" className="textlink" onClick={() => newRecord(go, 'cue')}>見つからない時は、手で書いて足す</button>} />
      {found ? (
        <div className="cuenow">
          <h2>{found.title}　<small>{found.artist}</small></h2>
          <SongShelf song={found} items={groups.get(songText(found)) ?? []} photos={photos} />
        </div>
      ) : null}
      {rows.length ? (
        <>
          <div className="shelfhead"><h2>登録した曲　<span className="n">{rows.length}曲</span></h2></div>
          <div className="songlist">
            {rows.map(({ k, xs }) => {
              const song = (xs.find(x => canPlay(x.song)) ?? xs[0]).song, on = open === k
              return (
                <div key={k} className="songitem">
                  <button type="button" className="songrow" aria-expanded={on} onClick={() => { setOpen(on ? null : k); setFound(null) }}>
                    <span className="names"><b>{song.title}</b>{song.artist ? <small>{song.artist}</small> : null}</span>
                    <span className="n">経験 {xs.length}件</span>
                    <span className="minis">
                      {xs.slice(0, 3).map(x => { const p = photos?.get(x.id)?.[0]; return <span key={x.id} className="mini" style={{ background: toneOf(decadeOf(x.year)) }}>{p ? <Thumb photo={p} /> : null}</span> })}
                    </span>
                  </button>
                  {on ? <SongShelf song={song} items={xs} photos={photos} /> : null}
                </div>
              )
            })}
          </div>
        </>
      ) : <p className="nosong">曲を探して、その頃のことを思い出してみましょう。</p>}
    </div>
  )
}
