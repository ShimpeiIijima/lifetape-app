import { useMemo, useState } from 'react'
import { decadeOf, toneOf } from '../config'
import { SONGS } from '../cue/songs'
import { SpotifyPlayer } from '../cue/music'
import { useSettings } from '../db'
import { newRecord } from '../lib'
import { useNav } from '../nav'
import { BackBtn, Btn, Eyebrow, Head, Sub, Tap, Title } from '../ui'

const periods = () => {
  const ys = SONGS.map(s => s[0]), out: number[] = []
  if (!ys.length) return out
  for (let y = Math.floor(Math.min(...ys) / 5) * 5; y <= Math.max(...ys); y += 5) if (SONGS.some(s => s[0] >= y && s[0] < y + 5)) out.push(y)
  return out
}
export default function CueMusic() {
  const { go, back } = useNav()
  const birth = useSettings()?.birth
  const ps = useMemo(periods, [])
  const [period, setPeriod] = useState<number | null>(null)
  const [playing, setPlaying] = useState<number | null>(null)
  const want = birth ? birth + 17 : 1990
  const cur = period ?? ps.reduce((best, p) => (Math.abs(p + 2 - want) < Math.abs(best + 2 - want) ? p : best), ps[0])
  const list = SONGS.map((s, i) => ({ i, year: s[0], title: s[1], artist: s[2], sid: s[3] })).filter(s => s.year >= cur && s.year < cur + 5)
  const now = playing !== null ? SONGS[playing] : null
  return (
    <>
      <BackBtn onClick={back} label="戻る" />
      <div className="pt-14" />
      <Eyebrow>MUSIC　/　音楽から思い出す</Eyebrow>
      <Title>あの頃、流れていた音楽</Title>
      <Sub>年代を選んで、気になるものを聴いてみてください。何か思い出したら、それを書き留めます。</Sub>
      <div className="-mx-[22px] my-3 flex gap-2 overflow-x-auto px-[22px] pb-1 [scrollbar-width:none]" role="group" aria-label="年代">
        {ps.map(p => (
          <button key={p} type="button" className="chip !leading-tight" aria-pressed={p === cur} onClick={() => { setPeriod(p); setPlaying(null) }}>
            {p}〜{String(p + 4).slice(2)}
            {birth && p + 4 >= birth ? <span className="block text-[0.6875rem] font-normal opacity-75">{Math.max(0, p - birth)}〜{p + 4 - birth}歳</span> : null}
          </button>
        ))}
      </div>
      {list.map(s => (
        <Tap key={s.i} className="card track mt-2.5 flex min-h-[68px] w-full items-center gap-3.5 px-4 py-3 text-left cursor-pointer" aria-pressed={playing === s.i} onClick={() => setPlaying(s.i)}>
          <span aria-hidden="true" className="h-10 w-1.5 rounded-full" style={{ background: toneOf(decadeOf(s.year)) }} />
          <span className="min-w-0 flex-1">
            <span className="block font-bold leading-snug">{s.title}</span>
            <span className="t-cap block">{s.year}年　{s.artist}{s.sid ? '' : '　（音なし）'}</span>
          </span>
          <span aria-hidden="true" className="text-muted">{playing === s.i ? '♪' : '▷'}</span>
        </Tap>
      ))}
      {now ? (
        <>
          <Head>{now[1]}　<span className="t-cap">{now[2]}</span></Head>
          {now[3] ? <SpotifyPlayer sid={now[3]} /> : <Sub>この音楽は音を用意できていません。題名から思い出してみてください。</Sub>}
          <Btn onClick={() => newRecord(go, 'cue', { title: now[1], artist: now[2], sid: now[3] }, now[0])}>この音楽で思い出したことを書く</Btn>
          <Sub>何も浮かばなければ、別の音楽や年代へ。思い出せないものがあって当たり前です。</Sub>
        </>
      ) : null}
      <Btn kind="line" onClick={() => newRecord(go, 'cue')}>一覧にない音楽で書く</Btn>
      <Sub>この一覧は試作用に選んだたたき台で、ヒットの順位を表すものではありません。</Sub>
    </>
  )
}
