/* 写真のレコードプレーヤー。写真の部品（本体・盤・アーム）を重ねて動かす。
   音は出さず、動きは音楽と同期しない（音楽の枠にほかの音や動きを重ねない決まり）。 */
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { toneOf } from './config'
import type { Photo } from './db'
import { Thumb } from './photos'
import { coverOf, PHOTO, Pic } from './pic'

const ARM_REST = 0, ARM_OUT = 17, ARM_IN = 33

/** spinFor: 回す長さ（ミリ秒）。photo: 盤のラベルにする本人の写真（null なら年代の色、渡さなければ年代の表紙）。dec: 載せる年代。position: 針の位置（0=外周〜1=内周、null=盤だけ載せて針は上げたまま）。drop: 盤が降りてくる動きを見せる */
export function Deck({ dec, position, drop, photo, spinFor }: { dec: number | null; position: number | null; drop?: boolean; photo?: Photo | null; spinFor?: number }) {
  const calm = useReducedMotion()
  const [down, setDown] = useState(false)
  const playing = dec !== null && position !== null
  useEffect(() => {
    setDown(false)
    if (!playing) return
    if (calm) return
    const start = drop ? 1250 : 700
    const t = setTimeout(() => setDown(true), start)
    /* 回り続けさせない：spinFor ミリ秒だけ回して止める（目的のない動きを続けない） */
    const u = spinFor ? setTimeout(() => setDown(false), start + spinFor) : 0
    return () => { clearTimeout(t); clearTimeout(u) }
  }, [playing, dec, drop, calm, spinFor])
  const deg = playing ? ARM_OUT + (ARM_IN - ARM_OUT) * Math.min(1, Math.max(0, position!)) : ARM_REST
  const cv = dec !== null ? coverOf(dec) : null
  return (
    <div className="deck" data-playing={down ? '' : undefined} aria-hidden="true">
      <div className="photo">
        <Pic data={PHOTO.base} sizes="(min-width: 480px) 592px, 124vw" className="base" eager />
        {cv ? (
          <motion.div key={dec} className="rec"
            initial={drop && !calm ? { opacity: 0, scale: 1.22, y: '-16%', filter: 'drop-shadow(0 40px 30px rgb(0 0 0 / .5))' } : false}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'drop-shadow(0 3px 4px rgb(0 0 0 / .45))' }}
            transition={{ type: 'spring', stiffness: 120, damping: 17, delay: 0.25 }}>
            <div className="spin">
              <Pic data={PHOTO.record} sizes="(min-width: 480px) 320px, 67vw" eager />
              <div className="label" style={{ background: toneOf(dec!) }}>{photo ? <Thumb photo={photo} /> : photo === null ? null : <Pic data={cv.pic} sizes="120px" eager />}</div>
            </div>
          </motion.div>
        ) : null}
        <motion.div className="arm" initial={false} animate={{ rotate: deg }}
          transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 38, damping: 13, delay: playing ? (drop ? 0.75 : 0.2) : 0 }}>
          <Pic data={PHOTO.arm} sizes="80px" eager />
        </motion.div>
      </div>
    </div>
  )
}
