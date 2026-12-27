/* 写真のカセットと、再生する装置。年代ごとに色の違う本体の写真を使う。
   本体に写真やタイトルは載せない（真平 12/27 21:50）。代わりに、紙テープにマジックのなぐり書きでメモを貼る（真平 12/27 21:53、強さ「2 ふつう」21:58）。
   値は design/mockups/41-cassette-all/SPEC.md と design/assets/deck/README.md。差し替える所は config.ts の CASSETTE と DECK。
   リールは、本体の写真のリールの部分を丸く切ってその場で回す（別の画像は要らない）。
   音は出さず、動きは音楽と同期しない。回り続けさせず、spinFor ミリ秒で止める。 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { CASSETTE, DECK } from './config'
import tapeSrc from './assets/cassette/tape.webp'
import deckSrc from './assets/deck/deck.webp'
import keySrc from './assets/deck/key.webp'
import spindleL from './assets/deck/spindleL.webp'
import spindleR from './assets/deck/spindleR.webp'

const files = import.meta.glob('./assets/cassette/shell-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const SHELL: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.replace(/^.*shell-|\.webp$/g, ''), v]))
/** 年代の本体。その年代の写真がなければ、基準の黒 */
export const shellOf = (dec: number | null) => SHELL[String(dec)] ?? SHELL.base
/** 幕を出す前に読み込んでおく画像 */
export const DECK_IMAGES = [deckSrc, keySrc, spindleL, spindleR, SHELL.base]

const { ratio, reels, reelSize: d, memo: M, decade: D } = CASSETTE
const dh = d * ratio
/** リール1つ分：本体の写真の同じ場所を、丸い窓から見せる */
const reelStyle = (r: { x: number; y: number }, src: string): React.CSSProperties => ({
  left: r.x + '%', top: r.y + '%', width: d + '%', backgroundImage: 'url(' + src + ')',
  backgroundSize: (10000 / d) + '% ' + (10000 / dh) + '%',
  backgroundPosition: ((r.x - d / 2) / (100 - d)) * 100 + '% ' + ((r.y - dh / 2) / (100 - dh)) * 100 + '%',
})

/* 同じ言葉はいつも同じ形になるよう、乱数は言葉そのものから決める */
function seedOf(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
function rng(seed: number) { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** 紙テープのメモ。1文字ずつ、傾き・大きさ・高さ・字間をばらつかせ、線を少しゆらす。大きさはカセットの幅に合わせて伸び縮みする */
export function Memo({ text }: { text: string }) {
  const chars = useMemo(() => {
    const r = rng(seedOf(text)), u = (x: number) => (r() * 2 - 1) * x
    return [...text].map(ch => ({ ch, rot: u(M.rot), sc: 1 + u(M.scale), dy: u(M.dy), sp: u(M.gap) }))
  }, [text])
  if (!chars.length) return null
  return (
    <span className="papertape" style={{ left: M.left + '%', top: M.top + '%', width: M.width + '%', rotate: M.tilt + 'deg', '--n': chars.length } as React.CSSProperties}>
      <img src={tapeSrc} alt="" draggable={false} />
      <span className="ink">
        <span style={{ transform: 'rotate(' + M.line + 'deg) skewX(' + M.skew + 'deg)' }}>
          {chars.map((c, i) => <span key={i} style={{ transform: 'translateY(' + c.dy.toFixed(2) + 'em) rotate(' + c.rot.toFixed(1) + 'deg) scale(' + c.sc.toFixed(2) + ')', marginRight: c.sp.toFixed(2) + 'em' }}>{c.ch}</span>)}
        </span>
      </span>
    </span>
  )
}
/** カセットに直接書いた年代。ラベルの窓の下・中央に、紙テープと同じ書体とばらつきで書く（真平 12/27 23:01）。言葉は config.ts の CASSETTE.decade.text */
export function DecadeInk({ dec }: { dec: number }) {
  const text = D.text(dec)
  const chars = useMemo(() => {
    const r = rng(seedOf(text) + 1), u = (x: number) => (r() * 2 - 1) * x
    return [...text].map(ch => ({ ch, dy: u(M.dy), rot: u(M.rot), sc: 1 + u(M.scale) }))
  }, [text])
  return (
    <span className="decink" style={{ left: D.side + '%', right: D.side + '%', top: D.top + '%', height: D.height + '%' }}>
      <span style={{ transform: 'rotate(' + D.line + 'deg) skewX(' + M.skew + 'deg)' }}>
        {chars.map((c, i) => <span key={i} style={{ transform: 'translateY(' + c.dy.toFixed(2) + 'em) rotate(' + c.rot.toFixed(1) + 'deg) scale(' + c.sc.toFixed(2) + ')' }}>{c.ch}</span>)}
      </span>
    </span>
  )
}
/** なぐり書きの線をゆらすフィルタ。アプリに1つだけ置く（大きいカセット用と、小さいカセット用） */
export const InkFilters = () => (
  <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
    <defs>
      <filter id="ink" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={M.wobble} /></filter>
      <filter id="ink-s" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={M.wobbleSmall} /></filter>
    </defs>
  </svg>
)

/** spin: リールを回すか。memo: 紙テープに書く言葉（なければ貼らない）。年代はラベルに手書きで入る（plain で書かない。ごく小さいカセットでは CSS で隠す） */
export function Tape({ dec, spin, memo, plain }: { dec: number | null; spin?: boolean; memo?: string; plain?: boolean }) {
  const src = shellOf(dec)
  return (
    <div className="tape" data-spin={spin ? '' : undefined} style={{ aspectRatio: String(ratio) }} aria-hidden="true">
      <img className="shell" src={src} alt="" draggable={false} />
      {reels.map((r, i) => <span key={i} className="reel" style={reelStyle(r, src)} />)}
      {dec !== null && !plain ? <DecadeInk dec={dec} /> : null}
      {memo ? <Memo text={memo} /> : null}
    </div>
  )
}

/** 再生する装置。くぼみにカセットが収まり、play の間は再生キーが下がって、リールと軸が回る */
export function Deck({ dec, play, memo }: { dec: number | null; play?: boolean; memo?: string }) {
  const c = DECK.cassette
  return (
    <div className="cdeck" data-play={play ? '' : undefined} aria-hidden="true">
      <img className="unit" src={deckSrc} alt="" draggable={false} />
      <span className="spindle" style={{ left: DECK.spindles[0] + '%', backgroundImage: 'url(' + spindleL + ')' }} />
      <span className="spindle" style={{ left: DECK.spindles[1] + '%', backgroundImage: 'url(' + spindleR + ')' }} />
      <div className="slot" style={{ left: c.left + '%', top: c.top + '%', width: c.width + '%' }}><Tape dec={dec} spin={play} memo={memo} /></div>
      <img className="key" src={keySrc} alt="" draggable={false} />
    </div>
  )
}
/** 経験を開いた時の装置。現れてから、spinFor ミリ秒だけ再生キーが下がってリールが回る。again を変えると、もう一度回る */
export function Player({ dec, memo, spinFor = 3600, again = 0 }: { dec: number | null; memo?: string; spinFor?: number; again?: number }) {
  const calm = useReducedMotion()
  const [play, setPlay] = useState(false)
  useEffect(() => {
    setPlay(false)
    if (calm) return
    const t = setTimeout(() => setPlay(true), again ? 60 : 700), u = setTimeout(() => setPlay(false), (again ? 60 : 700) + spinFor)
    return () => { clearTimeout(t); clearTimeout(u) }
  }, [dec, calm, spinFor, again])
  return <Deck dec={dec} play={play} memo={memo} />
}
