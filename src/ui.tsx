import type { Photo } from './db'
import { Thumb } from './photos'
/* 画面で共通に使う部品 */
import { motion, type HTMLMotionProps } from 'motion/react'
import type { ReactNode } from 'react'
import { toneOf } from './config'
import { coverOf, Pic } from './pic'

const tap = { whileTap: { scale: 0.97 }, transition: { type: 'spring', stiffness: 500, damping: 30 } } as const

type BtnProps = HTMLMotionProps<'button'> & { kind?: 'primary' | 'line' | 'quiet' | 'danger' }
export function Btn({ kind = 'primary', className = '', ...p }: BtnProps) {
  const css = kind === 'primary' ? 'btn btn-primary mt-3' : kind === 'line' ? 'btn btn-line mt-3' : 'btn btn-quiet mt-1' + (kind === 'danger' ? ' btn-danger' : '')
  return <motion.button type="button" {...tap} {...p} className={css + ' ' + className} />
}
export function Tap(p: HTMLMotionProps<'button'>) {
  return <motion.button type="button" {...tap} {...p} />
}
export const Eyebrow = ({ children }: { children: ReactNode }) => <div className="t-eyebrow">{children}</div>
export const Title = ({ children }: { children: ReactNode }) => <h1 className="t-title mt-1 mb-3">{children}</h1>
export const Head = ({ children }: { children: ReactNode }) => <h2 className="t-head mt-8 mb-2">{children}</h2>
export const Sub = ({ children }: { children: ReactNode }) => <p className="t-sub my-2 pre">{children}</p>

/** 年代のアルバムのジャケット。写真の表紙に、年代の帯を重ねる */
/** photo を渡すと本人の写真がジャケットになる。null なら年代の色の面。渡さなければ年代の表紙 */
export function Jacket({ dec, count, layoutId, className = '', sizes = '160px', eager, photo }: { dec: number; count?: number; layoutId?: string; className?: string; sizes?: string; eager?: boolean; photo?: Photo | null }) {
  const cv = coverOf(dec)
  return (
    <motion.span layoutId={layoutId} className={'jacket ' + className} style={{ '--tone': toneOf(dec) } as React.CSSProperties}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }} aria-hidden="true">
      {photo ? <Thumb photo={photo} /> : photo === null ? <span className="plain" /> : <Pic data={cv.pic} sizes={sizes} style={cv.zoom ? { transform: cv.zoom } : undefined} eager={eager} />}
      <span className="obi"><i /><b>{[...String(dec), '年', '代'].map((ch, i) => <span key={i}>{ch}</span>)}</b>{count ? <u>{count}</u> : null}</span>
    </motion.span>
  )
}

/** 行の形のボタン（左に小さなジャケットか記号、右に矢印） */
export function Row({ lead, title, sub, onClick, trail = '›', pressed, label }: { lead?: ReactNode; title: ReactNode; sub?: ReactNode; onClick: () => void; trail?: ReactNode; pressed?: boolean; label?: string }) {
  return (
    <Tap onClick={onClick} aria-pressed={pressed} aria-label={label}
      className="card mt-2.5 flex w-full items-center gap-3.5 px-4 py-3 text-left min-h-[68px] cursor-pointer">
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-snug">{title}</span>
        {sub ? <span className="t-cap block mt-0.5">{sub}</span> : null}
      </span>
      <span aria-hidden="true" className="text-muted text-xl">{trail}</span>
    </Tap>
  )
}
export function Chips({ items, value, onChange, label }: { items: string[]; value: number; onChange: (i: number) => void; label: string }) {
  return (
    <div className="my-3 flex flex-wrap gap-2" role="group" aria-label={label}>
      {items.map((n, i) => <button key={n} type="button" className="chip" aria-pressed={value === i} onClick={() => onChange(i)}>{n}</button>)}
    </div>
  )
}
export function BackBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Tap className="backbtn glass" onClick={onClick} aria-label={label}>
      <svg width="11" height="19" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 2 2 10l8 8" /></svg>
    </Tap>
  )
}
