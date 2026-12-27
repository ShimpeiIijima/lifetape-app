/* 音楽の画面（真平 12/27 21:05、値は design/mockups/39-today-music/SPEC.md の末尾）。
   一番上に曲を探す欄、その下に登録した曲のリスト。行を押すとその場で開き、Apple Music の枠と、その曲を添えた経験が並ぶ。
   曲は「思い出すきっかけ」なので、気持ちや分野などの分類とは混ぜず、この画面だけで扱う。
   登録した曲の行は、番号と曲名と細い線だけ（真平 12/27 23:07）。歌手・件数・写真は、行を開いた中に出る。
   年・年代の色は、曲の発売年ではなく、添えた経験の年から出す。ジャケット画像は並べない（真平 12/27 21:07）。 */
import { useState } from 'react'
import { songOf } from '../cue/apple'
import { SongSearch } from '../cue/SongSearch'
import { useItems, type Item, type Song } from '../db'
import { newRecord, songGroups, songLabel } from '../lib'
import { usePhotoIndex } from '../photos'
import { SongShelf } from '../SongShelf'
import { useNav } from '../nav'
import { Title } from '../ui'

/* 行の右に出す2つ（真平 12/27 23:09「登録日と実際の経験日が見れるほうがいい」）。
   経験した年＝その曲を添えた経験の「いつごろ」の年（曲の発売年ではない）。経験が複数なら古い順に2つまで、それ以上は「ほか」。
   登録日＝その曲を添えた経験のうち、いちばん早く足した日。曲ごとの登録日は保存していないので、経験を足した日で代えている。 */
const yearsText = (xs: Item[]) => { const ys = [...new Set(xs.map(x => x.year))].sort((a, b) => a - b); return ys.slice(0, 2).map(y => y + '年').join('・') + (ys.length > 2 ? ' ほか' : '') }
const firstAdded = (xs: Item[]) => xs.map(x => x.created).filter(Boolean).sort()[0] ?? ''
const dateText = (d: string) => d.replace(/-/g, '/')

export default function Music() {
  const { go } = useNav()
  const items = useItems(), photos = usePhotoIndex()
  const [open, setOpen] = useState<string | null>(null)
  const [found, setFound] = useState<Song | null>(null)
  if (!items) return null
  /* 曲ごとのまとまり。1つの経験に曲がいくつあっても、それぞれの曲の行に入る。新しく添えた順 */
  const rows = songGroups(items)
  /* 行は番号と曲名だけ（真平 12/27 23:07「タイトルだけのシンプルな表示」）。同じ題名の曲が並んだ時だけ、見分けるために歌手名を添える */
  const twice = new Set(rows.map(r => r.song.title).filter((t, i, a) => a.indexOf(t) !== i))
  const foundXs = found ? rows.find(r => r.k === songLabel(found))?.xs ?? [] : []
  return (
    <div className="musicpage">
      <Title>音楽</Title>
      <SongSearch keep picked={found?.tid} placeholder="曲名・歌手で探す" onPick={h => { setFound(songOf(h)); setOpen(null) }}
        after={<button type="button" className="textlink" onClick={() => newRecord(go, 'cue')}>見つからない時は、手で書いて足す</button>} />
      {found ? (
        <div className="cuenow">
          <h2>{found.title}　<small>{found.artist}</small></h2>
          <SongShelf song={found} items={foundXs} photos={photos} />
        </div>
      ) : null}
      {rows.length ? (
        <>
          <div className="shelfhead"><h2>登録した曲　<span className="n">{rows.length}曲</span></h2></div>
          <div className="songlist">
            <div className="songcols" aria-hidden="true"><span className="no" /><span className="names">曲名</span><span className="when">経験した年</span><span className="added">登録日</span></div>
            {rows.map(({ k, song, xs }, i) => {
              const on = open === k
              return (
                <div key={k} className="songitem">
                  <button type="button" className="songrow" aria-expanded={on} onClick={() => { setOpen(on ? null : k); setFound(null) }}>
                    <span className="no" aria-hidden="true">{i + 1}</span>
                    <span className="names"><b>{song.title}</b>{twice.has(song.title) && song.artist ? <small>{song.artist}</small> : null}</span>
                    <span className="when">{yearsText(xs)}</span>
                    <span className="added">{dateText(firstAdded(xs))}</span>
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
