/* 写真のカセット。本体の写真の上に、切り抜いたリールを2つ重ねて回す。
   写真は src/assets/cassette/ に置いたものを使う。置いていなければ HAS_CASSETTE が false になり、呼ぶ側はレコード（Deck）のままにする。
   音は出さず、動きは音楽と同期しない。回り続けさせず、spinFor ミリ秒で止める。 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { CASSETTE } from './config'

const files = import.meta.glob('./assets/cassette/*.{png,jpg,jpeg,webp,avif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const named = (word: string) => Object.keys(files).filter(k => (k.split('/').pop() ?? '').startsWith(word)).sort().map(k => files[k])
const SHELLS = named('shell'), REEL = named('reel')[0]
export const HAS_CASSETTE = SHELLS.length > 0
/** 年代ごとに、置いてある本体の写真を順に使う */
const shellOf = (dec: number | null) => SHELLS[Math.abs(Math.round((dec ?? 0) / 10)) % Math.max(1, SHELLS.length)]

/** spin: リールを回すか。mini: 小さく置く版（動かない） */
export function Tape({ dec, spin }: { dec: number | null; spin?: boolean }) {
  return (
    <div className="tape" data-spin={spin ? '' : undefined} style={{ aspectRatio: String(CASSETTE.ratio) }}>
      <img className="shell" src={shellOf(dec)} alt="" draggable={false} />
      {REEL ? CASSETTE.reels.map((r, i) => <img key={i} className="reel" src={REEL} alt="" draggable={false} style={{ left: r.x + '%', top: r.y + '%', width: CASSETTE.reelSize + '%' }} />) : null}
    </div>
  )
}
/** 経験を開いた時の大きいカセット。現れてから、リールが spinFor ミリ秒だけ回る */
export function Cassette({ dec, spinFor = 3000 }: { dec: number | null; spinFor?: number }) {
  const calm = useReducedMotion()
  const [spin, setSpin] = useState(false)
  useEffect(() => {
    setSpin(false)
    if (calm) return
    const t = setTimeout(() => setSpin(true), 650), u = setTimeout(() => setSpin(false), 650 + spinFor)
    return () => { clearTimeout(t); clearTimeout(u) }
  }, [dec, calm, spinFor])
  return <div className="cassette" data-calm={calm ? '' : undefined} aria-hidden="true"><Tape dec={dec} spin={spin} /></div>
}
