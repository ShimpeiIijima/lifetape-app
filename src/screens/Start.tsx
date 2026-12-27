import { useState } from 'react'
import { motion } from 'motion/react'
import { CUE, VERSION, WORDS } from '../config'
import { setKV } from '../db'
import { useNav } from '../nav'
import { Btn, Eyebrow, Jacket, Sub } from '../ui'
import { InstallHint } from './Settings'

export default function Start() {
  const { go, toast } = useNav()
  const [birth, setBirth] = useState('')
  const begin = async () => {
    const b = +birth
    if (birth && !(b >= 1920 && b <= 2020)) return toast('生まれた年は西暦４けたで入れてください')
    await setKV('settings', { started: true, birth: b || null })
    go({ name: 'intro' }, { replace: true })
  }
  return (
    <>
      <Eyebrow>LIFETAPE　/　{VERSION}</Eyebrow>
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
      <label className="field">生まれた年（任意）
        <small>その頃の年齢の表示に使います。あとで変えられます。</small>
        <input id="birth" className="input" type="number" inputMode="numeric" min={1920} max={2020} placeholder="例：1968" value={birth} onChange={e => setBirth(e.target.value)} />
      </label>
      <Btn onClick={begin} className="mt-6">はじめる</Btn>
      <Sub>記録はこの端末だけに残り、どこにも送られません。{CUE === 'music' ? '音楽を試聴する時だけ、Spotifyのプレーヤーに接続します。' : ''}</Sub>
    </>
  )
}
