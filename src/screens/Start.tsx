import { motion } from 'motion/react'
import { CUE, WORDS } from '../config'
import { getKV, setKV, type Settings } from '../db'
import { useNav } from '../nav'
import { Btn, Jacket, Sub } from '../ui'
import { InstallHint } from './Settings'

export default function Start() {
  const { go } = useNav()
  const begin = async () => {
    const cur = await getKV<Settings>('settings', { started: false, birth: null })
    await setKV('settings', { ...cur, started: true })
    go({ name: 'intro' }, { replace: true })
  }
  return (
    <>
      <div className="relative mx-auto mt-6 mb-9 h-[62vw] max-h-[300px] w-[86%]">
        {[1970, 1990, 1980].map((dec, i) => (
          <motion.div key={dec} className="absolute top-0 h-full aspect-square" style={{ left: ['0%', '34%', '14%'][i], zIndex: i }}
            initial={{ opacity: 0, y: 30, rotate: 0 }} animate={{ opacity: 1, y: [8, 14, 0][i], rotate: [-7, 6, -1][i], scale: [0.86, 0.86, 1][i] }}
            transition={{ type: 'spring', stiffness: 140, damping: 16, delay: 0.1 + i * 0.12 }}>
            <Jacket dec={dec} sizes="300px" eager className="h-full" />
          </motion.div>
        ))}
      </div>
      <h1 className="t-title">うまくいかなかった経験にも、<br />よかった所がある。</h1>
      <p className="mt-3">
        過去の経験を{CUE === 'music' ? '、あの頃の音楽をきっかけに' : ''}思い出して書き留めます。「{WORDS.good}」と「{WORDS.hard}」に分けて見返し、２つを並べて、自分が大事にしていることを自分の言葉にします。
      </p>
      <InstallHint />
      <Btn onClick={begin} className="mt-6">はじめる</Btn>
      <Sub>記録はこの端末だけに残り、どこにも送られません。{CUE === 'music' ? '曲を探す時は打った言葉が Apple に送られ、試聴する時は Apple Music の枠を読み込みます。' : ''}</Sub>
    </>
  )
}
