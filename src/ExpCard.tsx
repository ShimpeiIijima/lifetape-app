/* 経験１件のサムネイル：上に画像、下にタイトル。写真のない経験は、年代の色の面にタイトルを載せた文字カード。年代ごとに色分けする（色はレコードのジャケットの帯と同じ）。 */
import type { ReactNode } from 'react'
import { FIELDS, decadeOf, feelingOf, toneOf } from './config'
import type { Item, Photo } from './db'
import { titleOf } from './lib'
import { Thumb } from './photos'
import { Tap } from './ui'

export const Feels = ({ x, className = '' }: { x: Item; className?: string }) =>
  x.feelings?.length ? <span className={'feels ' + className} aria-label={'気持ち：' + x.feelings.map(k => feelingOf(k)?.label).join('、')}>{x.feelings.map(k => feelingOf(k)?.label).filter(Boolean).join('・')}</span> : null

export function ExpCard({ x, photo, onClick, corner, pressed, label }: { x: Item; photo?: Photo; onClick: () => void; corner?: ReactNode; pressed?: boolean; label?: string }) {
  const dec = decadeOf(x.year)
  return (
    <div className="expcard relative" style={{ '--tone': toneOf(dec) } as React.CSSProperties} data-on={pressed ? '' : undefined}>
      <Tap className="open block w-full text-left cursor-pointer" onClick={onClick} aria-pressed={pressed} aria-label={label}>
        <span className="frame">
          {photo ? <Thumb photo={photo} className="h-full w-full" /> : <span className="textcard"><span>{titleOf(x)}</span></span>}
        </span>
        <span className="year">{x.year}</span>
        {photo ? <b className="ttl block leading-snug">{titleOf(x)}</b> : null}
        <span className="t-cap block">{x.field !== null && x.field !== undefined ? FIELDS[x.field] + ' ' : ''}<Feels x={x} /></span>
      </Tap>
      {corner}
    </div>
  )
}
export const ExpGrid = ({ children }: { children: ReactNode }) => <div className="expgrid mt-4 grid grid-cols-2 gap-x-4 gap-y-6 min-[900px]:grid-cols-4">{children}</div>
