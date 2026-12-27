/* 経験に添える曲を選ぶ部品。いくつでも足せる（真平 12/27 22:58「1経験あたり複数曲」）。
   選んだ曲は札で並び、札を押すと外れる。下の欄で探して足す。見つからない時は手で書いて足す。
   置く側は songs と onChange を渡すだけ。保存の形（songs と、1曲目の写しの song）は db.ts の withSongs でそろえる。 */
import { useState } from 'react'
import { songKey, type Song } from '../db'
import { songOf } from './apple'
import { SongSearch } from './SongSearch'

/** 1つの経験に添えられる曲の数。画面が長くなりすぎないための上限 */
export const MAX_SONGS = 10

export function SongPicker({ songs, onChange }: { songs: Song[]; onChange: (songs: Song[]) => void }) {
  const [manual, setManual] = useState(false), [title, setTitle] = useState(''), [artist, setArtist] = useState('')
  const full = songs.length >= MAX_SONGS
  const add = (s: Song) => { if (s.title && !full && !songs.some(o => songKey(o) === songKey(s))) onChange([...songs, s]) }
  const drop = (s: Song) => onChange(songs.filter(o => o !== s))
  const addTyped = () => { const t = title.trim(); if (!t) return; add({ title: t, artist: artist.trim(), sid: '' }); setTitle(''); setArtist('') }
  return (
    <div className="songpicker">
      <div className="tags" role="group" aria-label="添えた曲">
        {songs.map(s => <button key={songKey(s)} type="button" className="tag" aria-pressed={true} aria-label={s.title + 'を外す'} onClick={() => drop(s)}>{s.title}{s.artist ? <small>{s.artist}</small> : null}</button>)}
      </div>
      {full ? <span className="hint">曲は{MAX_SONGS}曲まで添えられます。入れ替える時は、上の曲を押して外してください。</span> : !manual ? (
        <SongSearch placeholder={songs.length ? 'もう1曲、曲名や歌手の名前で探す' : undefined} onPick={h => add(songOf(h))}
          after={<button type="button" className="textlink" onClick={() => setManual(true)}>見つからない時は、手で書く</button>} />
      ) : (
        <div className="songform">
          <input id="stitle" className="line" maxLength={80} value={title} placeholder="曲の題名" aria-label="曲の題名" onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addTyped() } }} />
          <input id="sartist" className="line" maxLength={80} value={artist} placeholder="歌手（任意）" aria-label="歌手" onChange={e => setArtist(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addTyped() } }} />
          <button type="button" className="tag plain" disabled={!title.trim()} onClick={addTyped}>この曲を足す</button>
          <span className="hint">手で書いた曲は、題名だけが残ります（試聴の枠は出ません）。<button type="button" className="textlink" onClick={() => setManual(false)}>探して選ぶ</button></span>
        </div>
      )}
    </div>
  )
}
