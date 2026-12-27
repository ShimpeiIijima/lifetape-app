import { newRecord } from './lib'
import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react'
import { CUE } from './config'
import { useSettings } from './db'
import { NavProvider, useNav, type Route } from './nav'
import { Tap } from './ui'
import { zen } from './same'
import Start from './screens/Start'
import Home from './screens/Home'
import Music from './screens/Music'
import Record from './screens/Record'
import { Review, Disc, Detail } from './screens/Review'
import { Choose, Compare } from './screens/Compare'
import { Axes, AxisNew, AxisPage } from './screens/Axes'
import Share from './screens/Share'
import Settings from './screens/Settings'
import Favs from './screens/Favs'
import { Answers, Intro } from './screens/Intro'
import { Splash } from './Splash'
import { useHand } from './hand'
import { InkFilters } from './Cassette'

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'start': return <Start />
    case 'home': return <Home />
    case 'intro': return <Intro again={!!route.again} />
    case 'answers': return <Answers />
    case 'cue': return CUE === 'music' ? <Music /> : <Home />
    case 'music': return CUE === 'music' ? <Music /> : <Home />
    case 'record': return <Record />
    case 'review': return <Review />
    case 'disc': return <Disc dec={route.dec} />
    case 'detail': return <Detail id={route.id} />
    case 'choose': return <Choose />
    case 'compare': return <Compare ids={route.ids} />
    case 'axes': return <Axes />
    case 'axis': return <AxisPage id={route.id} />
    case 'axisnew': return <AxisNew id={route.id} />
    case 'share': return <Share route={route} />
    case 'favs': return <Favs />
    case 'settings': return <Settings />
  }
}

const TABS: { name: 'home' | 'review' | 'music' | 'choose' | 'axes' | 'answers' | 'favs' | 'settings'; label: string; icon: string }[] = [
  { name: 'home', label: 'ホーム', icon: 'M3 11 12 3 21 11V21H15V14H9V21H3Z' },
  { name: 'review', label: '経験', icon: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z' },
  ...(CUE === 'music' ? [{ name: 'music' as const, label: '音楽', icon: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z' }] : []),
  { name: 'choose', label: '比較', icon: 'M4 4h6v16H4zM14 4h6v16h-6z' },
  { name: 'axes', label: '自分の基準', icon: 'M12 6Q7 3 2 4V20Q7 19 12 22Q17 19 22 20V4Q17 3 12 6V22' },
  { name: 'answers', label: '分析', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { name: 'favs', label: 'お気に入り', icon: 'M12 20.5S4 15.6 4 9.6A4.3 4.3 0 0 1 12 7.4A4.3 4.3 0 0 1 20 9.6C20 15.6 12 20.5 12 20.5Z' },
  { name: 'settings', label: '設定', icon: 'M4 7H20M4 12H20M4 17H20M8 5V9M15 10V14M10 15V19' },
]
const tabOf = (r: Route) => (['review', 'disc', 'detail', 'axisnew'].includes(r.name) ? 'review' : ['choose', 'compare'].includes(r.name) ? 'choose' : r.name === 'favs' ? 'favs' : ['axes', 'axis', 'share'].includes(r.name) ? 'axes' : r.name === 'settings' ? 'settings' : r.name === 'answers' ? 'answers' : ['music', 'cue'].includes(r.name) ? 'music' : 'home')

function Shell() {
  const { route, idx, dir, go, picked, setPicked } = useNav()
  const bare = route.name === 'start' || route.name === 'record' || route.name === 'intro'
  const showPick = picked.length > 0 && route.name === 'choose'
  return (
    <div className="app">
      <LayoutGroup>
        <AnimatePresence initial={false} custom={dir}>
          <motion.main key={idx + ':' + route.name} className="page" data-bare={bare ? '' : undefined} data-pick={showPick ? '' : undefined} custom={dir}
            variants={{ in: (d: number) => ({ opacity: 0, x: 26 * d }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: -26 * d }) }}
            initial="in" animate="on" exit="out" transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
            <Screen route={route} />
          </motion.main>
        </AnimatePresence>
      </LayoutGroup>
      <AnimatePresence>
        {showPick ? (
          <motion.div className="pickbar" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
            <span className="flex-1">{picked.length >= 2 ? zen(picked.length) + 'つ選びました' : '１つ選びました。もう１つ選ぶと並べられます'}</span>
            {picked.length >= 2 ? <button type="button" className="do" onClick={() => go({ name: 'compare', ids: picked.slice() })}>並べて比べる</button> : null}
            <button type="button" onClick={() => setPicked([])}>やめる</button>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {bare ? null : (
        <nav className="tabbar glass" aria-label="メイン">
          <div className="brand" aria-hidden="true">LIFETAPE</div>
          <button type="button" className="addbtn" onClick={() => newRecord(go, 'exp')}>＋ 経験を追加</button>
          {TABS.map(t => {
            const on = tabOf(route) === t.name
            return (
              <Tap key={t.name} className={t.name === 'settings' ? 'apart' : undefined} onClick={() => go({ name: t.name })} aria-current={on ? 'page' : undefined}>
                {on ? <motion.span layoutId="tabpill" className="pill" transition={{ type: 'spring', stiffness: 400, damping: 34 }} /> : null}
                <svg className="relative" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
                <span className="relative">{t.label}</span>
              </Tap>
            )
          })}
        </nav>
      )}
    </div>
  )
}

export default function App() {
  const settings = useSettings()
  useHand()
  /* 開いた時の動きの長さは、開いた時点で「はじめる」を済ませていたかで決める（途中で変えない） */
  const [first, setFirst] = useState<boolean | null>(null)
  if (settings && first === null) setFirst(!settings.started)
  if (!settings || first === null) return <div className="app" />
  return (
    <MotionConfig reducedMotion="user">
      <NavProvider initial={{ name: settings.started ? 'home' : 'start' }}>
        <Shell />
      </NavProvider>
      <InkFilters />
      <Splash first={first} />
    </MotionConfig>
  )
}
