/* 曲を開いた時に出すもの：Apple Music の枠と、その曲を添えた経験の列。最後に「この曲で思い出した経験を追加」。
   ホームの「きょうの音楽」と、音楽の画面で共通。年・年代の色は、曲ではなく経験の年から出す（真平 12/27 21:03）。 */
import { decadeOf, toneOf } from './config'
import { MusicPlayer, canPlay } from './cue/music'
import type { Item, Song } from './db'
import { newRecord, titleOf } from './lib'
import { Thumb, usePhotoIndex } from './photos'
import { useNav } from './nav'

export function SongShelf({ song, items, photos }: { song: Song; items: Item[]; photos: ReturnType<typeof usePhotoIndex> }) {
  const { go } = useNav()
  return (
    <div className="songshelf">
      {canPlay(song) ? <MusicPlayer key={song.tid} song={song} /> : null}
      {items.length ? <div className="shelfhead"><h2>この曲を添えた経験　<span className="n">{items.length}件</span></h2></div> : null}
      <div className="sqshelf">
        {items.map(x => {
          const p = photos?.get(x.id)?.[0]
          return (
            <button key={x.id} type="button" className="sq" onClick={() => go({ name: 'detail', id: x.id })} style={{ '--tone': toneOf(decadeOf(x.year)) } as React.CSSProperties}>
              <span className="pic">{p ? <Thumb photo={p} /> : <span className="textcard"><span>{titleOf(x)}</span></span>}</span>
              {p ? <b>{titleOf(x)}</b> : null}<span className="cap">{x.year}年</span>
            </button>
          )
        })}
        <button type="button" className="sq addsq" onClick={() => newRecord(go, 'cue', song)}><span className="pic"><span className="plus">＋</span></span><b>この曲で思い出した経験を追加</b></button>
      </div>
    </div>
  )
}
