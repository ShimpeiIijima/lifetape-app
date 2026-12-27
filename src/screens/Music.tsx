/* 音楽のタブ。曲名がそのままタブになり、その曲を付けた経験と写真が並ぶ。
   曲は「思い出すきっかけ」なので、気持ちや分野などの分類とは混ぜず、この画面だけで扱う。 */
import { useState } from 'react'
import { motion } from 'motion/react'
import { decadeOf } from '../config'
import { SongRow, songText } from '../cue/music'
import { useItems, type Item } from '../db'
import { Thumb, usePhotoIndex } from '../photos'
import { titleOf } from '../lib'
import { useNav } from '../nav'
import { Btn, Eyebrow, Jacket, Sub, Tap, Title } from '../ui'
import { Feels } from './Review'

export default function Music() {
  const { go } = useNav()
  const items = useItems(), photos = usePhotoIndex()
  const [sel, setSel] = useState<string | null>(null)
  if (!items) return null
  const groups = new Map<string, Item[]>()
  for (const x of items) if (x.song?.title) { const k = songText(x.song); groups.set(k, [...(groups.get(k) ?? []), x]) }
  const keys = [...groups.keys()], cur = sel && groups.has(sel) ? sel : keys[0]
  const xs = cur ? groups.get(cur)! : []
  return (
    <>
      <Eyebrow>MUSIC　/　思い出すきっかけ</Eyebrow>
      <Title>音楽</Title>
      {!keys.length ? (
        <>
          <Sub>経験に付けた音楽が、曲名のタブになってここに並びます。曲を選ぶと、その曲に結びつけた経験と写真が出ます。</Sub>
          <Btn onClick={() => go({ name: 'cue' })}>♪ 音楽から思い出す</Btn>
        </>
      ) : (
        <>
          <div className="songtabs -mx-[22px] my-3 flex gap-2 overflow-x-auto px-[22px] pb-1 [scrollbar-width:none] min-[900px]:mx-0 min-[900px]:flex-wrap min-[900px]:px-0" role="tablist" aria-label="曲">
            {keys.map(k => (
              <button key={k} type="button" role="tab" aria-selected={k === cur} className="songtab" onClick={() => setSel(k)}>
                {k === cur ? <motion.span layoutId="songtab" className="on" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                <span className="relative">♪ {groups.get(k)![0].song.title}</span>
              </button>
            ))}
          </div>
          <motion.section key={cur} className="musicgroup" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <SongRow song={xs[0].song} />
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 min-[900px]:grid-cols-4">
              {xs.map(x => {
                const ph = photos?.get(x.id)?.[0]
                return (
                  <Tap key={x.id} className="block text-left cursor-pointer" onClick={() => go({ name: 'detail', id: x.id })}>
                    {ph ? <Thumb photo={ph} className="aspect-square w-full rounded-2xl shadow-[0_14px_28px_-16px_rgb(0_0_0/.5)]" /> : <Jacket dec={decadeOf(x.year)} sizes="200px" />}
                    <span className="mt-2 block font-bold leading-snug">{titleOf(x)}</span>
                    <span className="t-cap">{x.year}年 <Feels x={x} /></span>
                  </Tap>
                )
              })}
            </div>
          </motion.section>
          <Btn kind="line" className="mt-8" onClick={() => go({ name: 'cue' })}>♪ ほかの音楽から思い出す</Btn>
        </>
      )}
    </>
  )
}
