/* 音楽のタブ。曲名がそのままタブになり、その曲を付けた経験と写真が並ぶ。
   曲は「思い出すきっかけ」なので、気持ちや分野などの分類とは混ぜず、この画面だけで扱う。 */
import { useState } from 'react'
import { motion } from 'motion/react'
import { decadeOf } from '../config'
import { SongRow, canPlay, songText } from '../cue/music'
import { Deck } from '../Deck'
import { useItems, type Item } from '../db'
import { usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid } from '../ExpCard'
import { useNav } from '../nav'
import { Btn, Sub, Title } from '../ui'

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
      <Title>音楽</Title>
      {!keys.length ? (
        <>
          <Sub>経験に付けた音楽が、曲名のタブになってここに並びます。曲を選ぶと、その曲に結びつけた経験と写真が出ます。</Sub>
          <Btn onClick={() => go({ name: 'cue' })}>音楽から思い出す</Btn>
        </>
      ) : (
        <>
          <div className="songtabs -mx-[22px] my-3 flex gap-2 overflow-x-auto px-[22px] pb-1 [scrollbar-width:none] min-[900px]:mx-0 min-[900px]:flex-wrap min-[900px]:px-0" role="tablist" aria-label="曲">
            {keys.map(k => (
              <button key={k} type="button" role="tab" aria-selected={k === cur} className="songtab" onClick={() => setSel(k)}>
                {k === cur ? <motion.span layoutId="songtab" className="on" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
                <span className="relative">{groups.get(k)![0].song.title}</span>
              </button>
            ))}
          </div>
          <motion.section key={cur} className="musicgroup" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="musicdeck"><Deck dec={decadeOf(xs[0].year)} position={0.15} drop spinFor={3600} /></div>
            <SongRow song={(xs.find(x => canPlay(x.song)) ?? xs[0]).song} />
            <ExpGrid>{xs.map(x => <ExpCard key={x.id} x={x} photo={photos?.get(x.id)?.[0]} onClick={() => go({ name: 'detail', id: x.id })} />)}</ExpGrid>
          </motion.section>
          <Btn kind="line" className="mt-8" onClick={() => go({ name: 'cue' })}>ほかの音楽から思い出す</Btn>
        </>
      )}
    </>
  )
}
