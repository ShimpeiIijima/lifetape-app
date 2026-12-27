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
/** 経験の詳細に出す「この頃の音楽」の行。押すと試聴の枠に替わる */
export function SongRow({ song }: { song: Song }) {
  const [open, setOpen] = useState(false)
  if (!song.title) return null
  if (open && canPlay(song)) return <div className="mt-3"><MusicPlayer song={song} /></div>
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="t-cap block">この頃の音楽</span>
        <span className="block font-semibold leading-snug">{song.title}</span>
        <span className="t-cap block">{song.artist}</span>
      </span>
      {canPlay(song) ? <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-btn text-btnfg">▶</span> : null}
    </>
  )
  return canPlay(song)
    ? <Tap className="glass mt-3 flex w-full items-center gap-3 px-4 py-3 text-left cursor-pointer" onClick={() => setOpen(true)} aria-label={song.title + 'を試聴する'}>{inner}</Tap>
    : <div className="glass mt-3 flex items-center gap-3 px-4 py-3">{inner}</div>
}
