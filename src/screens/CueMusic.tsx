/* 音楽から思い出す：自分で曲を探して、Apple Music の枠で聴く（真平 12/27 21:01「自分で検索して聴く」）。
   用意した代表曲の一覧は置かない。聴いた後に、その曲を添えた経験の入力へ進む。 */
import { useState } from 'react'
import { songOf } from '../cue/apple'
import { MusicPlayer } from '../cue/music'
import { SongSearch } from '../cue/SongSearch'
import type { Song } from '../db'
import { newRecord } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Sub, Title } from '../ui'

export default function CueMusic() {
  const { go, back } = useNav()
  const [song, setSong] = useState<Song | null>(null)
  return (
    <div className="cuefind">
      <BackBtn onClick={back} label="戻る" />
      <div className="pt-14" />
      <Title>音楽から思い出す</Title>
      <Sub>その頃によく聴いた曲を、探してみてください。聴いて何か思い出したら、それを書き留めます。</Sub>
      <SongSearch keep autoFocus picked={song?.tid} onPick={h => setSong(songOf(h))}
        after={<button type="button" className="textlink" onClick={() => newRecord(go, 'cue')}>見つからない時は、手で書いて足す</button>} />
      {song ? (
        <div className="cuenow">
          <h2>{song.title}　<small>{song.artist}{song.year ? '　' + song.year + '年' : ''}</small></h2>
          <MusicPlayer key={song.tid} song={song} />
          <button type="button" className="cuego" onClick={() => newRecord(go, 'cue', song)}>この曲で思い出した経験を足す</button>
          <Sub>何も浮かばなければ、別の曲へ。思い出せないものがあって当たり前です。</Sub>
        </div>
      ) : null}
    </div>
  )
}
