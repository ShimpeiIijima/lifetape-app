/* 写真のカセット。年代ごとに色の違う本体の写真を使い、無地のラベルに本人の写真とタイトルを載せる。
   リールは、本体の写真のリールの部分を丸く切ってその場で回す（別の画像は要らない）。
   音は出さず、動きは音楽と同期しない。回り続けさせず、spinFor ミリ秒で止める。 */
import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { CASSETTE } from './config'
import type { Photo } from './db'
import { Thumb } from './photos'

const files = import.meta.glob('./assets/cassette/shell-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const SHELL: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.replace(/^.*shell-|\.webp$/g, ''), v]))
/** 年代の本体。その年代の写真がなければ、基準の黒 */
export const shellOf = (dec: number | null) => SHELL[String(dec)] ?? SHELL.base

const { ratio, reels, reelSize: d, label } = CASSETTE
const dh = d * ratio
/** リール1つ分：本体の写真の同じ場所を、丸い窓から見せる */
const reelStyle = (r: { x: number; y: number }, src: string): React.CSSProperties => ({
  left: r.x + '%', top: r.y + '%', width: d + '%', backgroundImage: 'url(' + src + ')',
  backgroundSize: (10000 / d) + '% ' + (10000 / dh) + '%',
  backgroundPosition: ((r.x - d / 2) / (100 - d)) * 100 + '% ' + ((r.y - dh / 2) / (100 - dh)) * 100 + '%',
})

/** spin: リールを回すか。title・year・photo: ラベルに載せるもの（渡さなければ無地のまま） */
export function Tape({ dec, spin, title, year, photo }: { dec: number | null; spin?: boolean; title?: string; year?: number; photo?: Photo | null }) {
  const src = shellOf(dec)
  return (
    <div className="tape" data-spin={spin ? '' : undefined} style={{ aspectRatio: String(ratio) }} aria-hidden="true">
      <img className="shell" src={src} alt="" draggable={false} />
      {reels.map((r, i) => <span key={i} className="reel" style={reelStyle(r, src)} />)}
      {title || photo ? (
        <div className="tlabel" style={{ left: label.left + '%', right: label.right + '%', top: label.top + '%', height: label.height + '%' }}>
          {photo ? <span className="ph"><Thumb photo={photo} /></span> : null}
          <span className="tx">{title ? <b>{title}</b> : null}{year ? <small>{year}</small> : null}</span>
        </div>
      ) : null}
    </div>
  )
}
/** 経験を開いた時の大きいカセット。現れてから、リールが spinFor ミリ秒だけ回る */
export function Cassette({ dec, spinFor = 3000, title, year, photo }: { dec: number | null; spinFor?: number; title?: string; year?: number; photo?: Photo | null }) {
  const calm = useReducedMotion()
  const [spin, setSpin] = useState(false)
  useEffect(() => {
    setSpin(false)
    if (calm) return
    const t = setTimeout(() => setSpin(true), 650), u = setTimeout(() => setSpin(false), 650 + spinFor)
    return () => { clearTimeout(t); clearTimeout(u) }
  }, [dec, calm, spinFor])
  return <div className="cassette" data-calm={calm ? '' : undefined}><Tape dec={dec} spin={spin} title={title} year={year} photo={photo} /></div>
}
