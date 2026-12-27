/* お気に入り：個別（経験）と比較（並べた組）。入れる・外すは、経験を開いた画面と、並べて比べる画面から。 */
import { useState } from 'react'
import { decadeOf } from '../config'
import { lastOf, pairKey, toggleFavSet, useAxes, useCompareDrafts, useFavs, useItems, type Item } from '../db'
import { titleOf } from '../lib'
import { useNav } from '../nav'
import { Tape } from '../Cassette'
import { Btn, Chips, Sub, Tap, Title } from '../ui'
import { usePhotoIndex } from '../photos'
import { ExpCard, ExpGrid } from '../ExpCard'
import { zen } from '../same'

export default function Favs() {
  const { go, toast } = useNav()
  const items = useItems(), favs = useFavs(), axes = useAxes(), drafts = useCompareDrafts(), photos = usePhotoIndex()
  const [tab, setTab] = useState(0)
  if (!items || !favs || !axes || !drafts) return null
  const singles = favs.items.map(id => items.find(x => x.id === id)).filter(Boolean) as Item[]
  return (
    <>
      <Title>お気に入り</Title>
      <Chips items={['個別', '比較']} value={tab} onChange={setTab} label="お気に入りの種類" />
      {tab === 0 ? (
        singles.length ? (
          <ExpGrid>{singles.map(x => <ExpCard key={x.id} x={x} photo={photos?.get(x.id)?.[0]} onClick={() => go({ name: 'detail', id: x.id })} />)}</ExpGrid>
        ) : (
          <>
            <Sub>経験を開いて「お気に入りに入れる」を押すと、ここに並びます。</Sub>
            <Btn kind="line" onClick={() => go({ name: 'review' })}>経験を見る</Btn>
          </>
        )
      ) : favs.sets.length ? (
        favs.sets.slice().reverse().map(set => {
          const k = pairKey(set.ids), xs = set.ids.map(id => items.find(x => x.id === id)).filter(Boolean) as Item[], gone = set.ids.length - xs.length
          /* 書いた共通点：「自分の基準」に残した言葉があればそれ、なければ書きかけ */
          const kept = axes.filter(a => pairKey(a.ids) === k), words = kept.length ? lastOf(kept[kept.length - 1]).body : drafts[k]?.trim()
          const ok = xs.length >= 2
          return (
            <div key={k} className="favset card mt-3 px-5 py-4">
              <Tap className="block w-full text-left cursor-pointer disabled:cursor-default" disabled={!ok} onClick={() => go({ name: 'compare', ids: xs.map(x => x.id) })} aria-label={xs.map(titleOf).join('、') + 'を並べて開く'}>
                <span className="flex flex-wrap gap-x-5 gap-y-3">
                  {xs.map(x => <span key={x.id} className="flex min-w-0 items-center gap-2.5"><span className="w-12 flex-none"><Tape dec={decadeOf(x.year)} /></span><span className="min-w-0"><b className="block text-[0.9375rem] leading-snug">{titleOf(x)}</b><span className="t-cap">{x.year}年</span></span></span>)}
                </span>
                <span className={'pre mt-3 block ' + (words ? 'font-serif text-[1.0625rem] font-semibold leading-relaxed' : 't-cap')}>{words || '並べて気づいたことは、まだ書いていません。'}</span>
                {gone ? <span className="t-cap mt-2 block">並べていた経験のうち{zen(gone)}つは消されています。{ok ? '残りを並べて開きます。' : '並べるには２つ以上が必要です。'}</span> : null}
              </Tap>
              <div className="mt-2 flex items-center justify-between gap-3"><span className="t-cap">{set.date}</span><button type="button" className="textlink t-cap min-h-[44px]" onClick={async () => { await toggleFavSet(set.ids); toast('お気に入りから外しました') }}>外す</button></div>
            </div>
          )
        })
      ) : (
        <>
          <Sub>並べて比べた画面で「この並びをお気に入りに入れる」を押すと、ここに並びます。書いた言葉も一緒に残ります。</Sub>
          <Btn kind="line" onClick={() => go({ name: 'choose' })}>経験を並べてみる</Btn>
        </>
      )}
    </>
  )
}
