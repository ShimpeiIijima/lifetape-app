/* 思い出すきっかけ：音楽。config.ts の CUE を 'none' にすると、この部品はどこにも出ない。
   試聴は Spotify 公式の埋め込みプレーヤー。押した時にだけ Spotify に接続し、プレーヤーは隠さない。 */
import { useEffect, useRef, useState } from 'react'
import type { Song } from '../db'
import { Tap } from '../ui'

export const trackId = (s: string) => (s.match(/track\/([A-Za-z0-9]{22})/) || s.match(/^([A-Za-z0-9]{22})$/) || [])[1] || ''
export const songText = (s?: Song) => (s && s.title ? [s.title, s.artist].filter(Boolean).join(' / ') : '')

export function SpotifyPlayer({ sid }: { sid: string }) {
  return (
    <div className="mt-3">
      <iframe title="Spotifyの試聴プレーヤー" src={'https://open.spotify.com/embed/track/' + sid + '?utm_source=generator'}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"
        className="block h-[152px] w-full rounded-[14px] border-0" />
      <p className="t-cap mt-2">再生ボタンを押すと試聴できます。鳴らない時は <a className="underline" href={'https://open.spotify.com/track/' + sid} target="_blank" rel="noopener">Spotifyで開く</a></p>
    </div>
  )
}
/** 経験の詳細に出す「この頃の音楽」の行。押すと試聴プレーヤーに替わる */
export function SongRow({ song }: { song: Song }) {
  const [open, setOpen] = useState(false)
  if (!song.title) return null
  if (open && song.sid) return <SpotifyPlayer sid={song.sid} />
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="t-cap block">この頃の音楽</span>
        <span className="block font-semibold leading-snug">{song.title}</span>
        <span className="t-cap block">{song.artist}</span>
      </span>
      {song.sid ? <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-btn text-btnfg">▶</span> : null}
    </>
  )
  return song.sid
    ? <Tap className="glass mt-3 flex w-full items-center gap-3 px-4 py-3 text-left cursor-pointer" onClick={() => setOpen(true)} aria-label={song.title + 'を試聴する'}>{inner}</Tap>
    : <div className="glass mt-3 flex items-center gap-3 px-4 py-3">{inner}</div>
}

/* ---- 押した時に鳴らす試聴（ホームの「きょうの音楽」）。Spotify の iFrame API を、押した時に初めて読み込む。
   play() はブラウザによって止められる（Safari など）。約2秒たっても鳴り始めなければ、枠の中のボタンを案内する。
   API が読み込めない時は、ふつうの埋め込みの枠を出す。枠は隠さない。
   https://developer.spotify.com/documentation/embeds/references/iframe-api ---- */
type Ctrl = { play(): void; destroy(): void; addListener(name: string, fn: () => void): void }
type Api = { createController(el: HTMLElement, opt: { uri: string; width: string | number; height: number }, cb: (c: Ctrl) => void): void }
let api: Promise<Api> | undefined
const loadApi = () => (api ??= new Promise<Api>(done => {
  const w = window as unknown as { onSpotifyIframeApiReady?: (a: Api) => void }
  w.onSpotifyIframeApiReady = done
  const el = document.createElement('script')
  el.src = 'https://open.spotify.com/embed/iframe-api/v1'; el.async = true
  document.head.append(el)
}))
export function AutoPlayer({ sid }: { sid: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [plain, setPlain] = useState(false), [quiet, setQuiet] = useState(false)
  useEffect(() => {
    let gone = false, ctrl: Ctrl | undefined, started = false, hint = 0
    const wait = () => { clearTimeout(hint); hint = window.setTimeout(() => { if (!gone && !started) setQuiet(true) }, 2200) }
    const fallback = window.setTimeout(() => { if (!gone && !ctrl) { setPlain(true); wait() } }, 2500)
    loadApi().then(a => {
      if (gone || !box.current || box.current.dataset.plain) return
      const slot = document.createElement('div'); box.current.replaceChildren(slot)
      a.createController(slot, { uri: 'spotify:track:' + sid, width: '100%', height: 152 }, c => {
        if (gone) return c.destroy()
        ctrl = c
        c.addListener('playback_started', () => { started = true; if (!gone) setQuiet(false) })
        c.addListener('ready', () => { c.play(); wait() })
      })
    })
    return () => { gone = true; clearTimeout(fallback); clearTimeout(hint); try { ctrl?.destroy() } catch { /* すでに消えている */ } }
  }, [sid])
  return (
    <div className="autoplayer">
      <div ref={box} className="frame" data-plain={plain ? '' : undefined}>
        {plain ? <iframe title="Spotifyの試聴プレーヤー" src={'https://open.spotify.com/embed/track/' + sid + '?utm_source=generator'} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" /> : null}
      </div>
      {quiet ? <p className="t-cap mt-2">音が出ない時は、枠の中の再生ボタンを押してください。</p> : null}
    </div>
  )
}
