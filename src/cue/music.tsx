/* 思い出すきっかけ：音楽。config.ts の CUE を 'none' にすると、この部品はどこにも出ない。
   試聴は Apple Music 公式の埋め込みの枠（真平 12/27 20:59）。押した時にだけ Apple に接続し、枠は隠さず、ほかの音を重ねない。
   番号（tid・cid）のない曲は、枠を出さず曲名だけを見せる。 */
import { useState } from 'react'
import type { Song } from '../db'
import { Tap } from '../ui'

export const songText = (s?: Song) => (s && s.title ? [s.title, s.artist].filter(Boolean).join(' / ') : '')
export const canPlay = (s?: Song) => !!s && !!s.tid && !!s.cid

export function MusicPlayer({ song }: { song: Song }) {
  if (!canPlay(song)) return null
  return (
    <div className="musicplayer">
      <iframe title="Apple Musicの試聴の枠" src={'https://embed.music.apple.com/jp/album/' + song.cid + '?i=' + song.tid} height={175}
        allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
        sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" />
      <p className="t-cap mt-2">枠の中の再生ボタンを押してください。</p>
    </div>
  )
}
/** 経験の詳細に出す「この頃の音楽」。添えた曲を1行ずつ並べ、押した曲だけが試聴の枠に替わる（鳴らすのは一度に1曲） */
export function SongRows({ songs }: { songs: Song[] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!songs.length) return null
  return (
    <div className="songrows glass mt-3 px-4 py-3">
      <span className="t-cap block">この頃の音楽{songs.length > 1 ? '　' + songs.length + '曲' : ''}</span>
      {songs.map((song, i) => {
        const inner = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{song.title}</span>
              <span className="t-cap block">{song.artist}</span>
            </span>
            {canPlay(song) ? <span aria-hidden="true" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-btn text-btnfg">{open === i ? '×' : '▶'}</span> : null}
          </>
        )
        return (
          <div key={i} className="songline">
            {canPlay(song)
              ? <Tap className="flex w-full items-center gap-3 text-left cursor-pointer" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} aria-label={open === i ? song.title + 'の試聴を閉じる' : song.title + 'を試聴する'}>{inner}</Tap>
              : <div className="flex items-center gap-3">{inner}</div>}
            {open === i ? <div className="mt-2"><MusicPlayer song={song} /></div> : null}
          </div>
        )
      })}
    </div>
  )
}
