import { useEffect, useRef, useState } from 'react'
import { CUE, FEELINGS, FIELDS, WORDS } from '../config'
import { db, delKV, DRAFT, setKV, today, useDraft, useSettings, type Draft } from '../db'
import { PhotoPicker } from '../photos'
import { KindInput, ScaleInput } from '../Scales'
import { trackId } from '../cue/music'
import { ageText } from '../lib'
import { useNav } from '../nav'
import { Btn, Chips, Eyebrow, Sub, Title } from '../ui'

export default function Record() {
  const dr = useDraft()
  const loaded = useRef<Draft | null | undefined>(undefined)
  if (dr && loaded.current === undefined) loaded.current = dr.draft
  const { go } = useNav()
  useEffect(() => { if (dr && loaded.current === null) go({ name: 'home' }, { replace: true }) }, [dr, go])
  if (!loaded.current) return null
  return <Form init={loaded.current} />
}

function Form({ init }: { init: Draft }) {
  const { go, toast } = useNav()
  const birth = useSettings()?.birth
  const [f, setF] = useState(init)
  const [manual, setManual] = useState(false)
  const live = useRef(f), done = useRef(false)
  const set = (patch: Partial<Draft>) => setF(p => ({ ...p, ...patch }))
  // 書きかけは自動で残す（0.5秒ごと、画面を離れる時にも）
  useEffect(() => {
    live.current = f
    const t = setTimeout(() => { if (!done.current) setKV('draft', f) }, 500)
    return () => clearTimeout(t)
  }, [f])
  useEffect(() => {
    const flush = () => { if (!done.current) setKV('draft', live.current) }
    addEventListener('pagehide', flush)
    return () => { removeEventListener('pagehide', flush); flush() }
  }, [])
  useEffect(() => {
    if (!init.focus) return
    const el = document.getElementById(init.focus)
    el?.focus(); el?.scrollIntoView({ block: 'center' })
  }, [init.focus])

  const music = CUE === 'music'
  const fixed = f.entry === 'cue' && !!f.song.title && !!init.song.title && !manual
  const years: number[] = []
  for (let y = new Date().getFullYear(); y >= (birth || 1940); y--) years.push(y)

  const save = async () => {
    const title = f.title.trim(), sid = f.link ? trackId(f.link) : f.song.sid
    const need = (id: string, text: string) => { toast(text); document.getElementById(id)?.focus() }
    if (!f.year) return need('year', '「いつごろ」を選んでください')
    if (music && f.entry === 'cue' && !f.song.title.trim()) return need('stitle', '音楽の題名を入れてください')
    if (f.link && !sid) return need('slink', 'Spotifyのリンクは、曲（track）のリンクを貼ってください')
    const data = {
      year: f.year, title, field: f.field, good: f.good.trim(), hard: f.hard.trim(), entry: f.entry, feelings: f.feelings, scales: f.scales, aspects: f.aspects ?? {},
      song: { title: f.song.title.trim(), artist: f.song.artist.trim(), sid: sid || '' },
    }
    try {
      let id = f.id
      if (id && (await db.items.get(id))) await db.items.update(id, { ...data, updated: today() })
      else id = await db.items.add({ ...data, created: today() } as never)
      // 写真：残すものをこの経験に結びつけ、外したものと書きかけの残りを消す
      const keep = new Set(f.photoIds)
      await db.photos.where('itemId').anyOf(id as number, DRAFT).filter(ph => !keep.has(ph.id)).delete()
      await db.photos.where('id').anyOf(f.photoIds).modify({ itemId: id as number })
      done.current = true
      await delKV('draft')
      toast('保存しました')
      go({ name: 'detail', id: id as number }, { replace: true })
    } catch {
      toast('保存できませんでした。端末の空き容量を確かめてください')
    }
  }
  const cancel = async () => {
    if (!f.id && (f.title || f.good || f.hard || f.photoIds.length) && !confirm('書きかけを消しますか？')) return
    done.current = true
    await db.photos.where('itemId').equals(DRAFT).delete()
    await delKV('draft')
    go(f.id ? { name: 'detail', id: f.id } : { name: 'home' }, { replace: true })
  }

  const songPart = !music ? null : fixed ? (
    <div className="field">この頃の音楽
      <div className="card mt-2 flex items-center gap-3 px-4 py-3 font-normal">
        <span className="min-w-0 flex-1"><span className="block font-bold">♪ {f.song.title}</span><span className="t-cap block">{f.song.artist}</span></span>
        <button type="button" className="chip" onClick={() => setManual(true)}>変える</button>
      </div>
    </div>
  ) : (
    <>
      <label className="field">この頃の音楽{f.entry === 'exp' ? '（任意）' : ''}
        <small>題名を入れてください。</small>
        <input id="stitle" className="input" maxLength={80} value={f.song.title} placeholder="その頃に聴いていた音楽の題名" onChange={e => set({ song: { ...f.song, title: e.target.value } })} />
      </label>
      <label className="field">歌手（任意）
        <input id="sartist" className="input" maxLength={80} value={f.song.artist} onChange={e => set({ song: { ...f.song, artist: e.target.value } })} />
      </label>
      <label className="field">Spotifyのリンク（任意）
        <small>曲の「共有 → 曲のリンクをコピー」を貼ると、あとで試聴できます。</small>
        <input id="slink" className="input" inputMode="url" placeholder="https://open.spotify.com/track/…"
          value={f.link || (f.song.sid ? 'https://open.spotify.com/track/' + f.song.sid : '')} onChange={e => set({ link: e.target.value.trim(), song: { ...f.song, sid: '' } })} />
      </label>
    </>
  )
  return (
    <>
      <Eyebrow>{f.id ? 'EDIT' : 'REC'}　/　{f.entry === 'cue' ? '音楽から思い出す' : '経験を足す'}</Eyebrow>
      <Title>{f.id ? '記録を直す' : f.entry === 'cue' ? 'この音楽で思い出したこと' : '経験を足す'}</Title>
      {f.entry === 'cue' ? songPart : null}
      <PhotoPicker ids={f.photoIds} onChange={photoIds => set({ photoIds })} />
      <label className="field">いつごろ
        <select id="year" className="input" value={f.year} onChange={e => set({ year: +e.target.value || '' })}>
          <option value="">選ぶ</option>
          {years.map(y => <option key={y} value={y}>{y}年{ageText(birth, y) ? '（' + ageText(birth, y) + '）' : ''}</option>)}
        </select>
      </label>
      <label className="field">題目（任意）
        <small>一言で。空のままでも保存できます。</small>
        <input id="title" className="input" maxLength={40} value={f.title} onChange={e => set({ title: e.target.value })} />
      </label>
      <div className="field">その時の気持ち<small>近いものをいくつでも。選ばなくても構いません。</small></div>
      <div className="mt-2 grid grid-cols-3 gap-2 min-[900px]:grid-cols-6" role="group" aria-label="その時の気持ち">
        {FEELINGS.map(fe => {
          const on = f.feelings.includes(fe.key)
          return (
            <button key={fe.key} type="button" className="feel" aria-pressed={on} aria-label={fe.label}
              onClick={() => set({ feelings: on ? f.feelings.filter(k => k !== fe.key) : [...f.feelings, fe.key] })}>
              {fe.label}
            </button>
          )
        })}
      </div>
      <div className="field">１ページ目　この経験をふり返ると<small>★をタップ。★が多いほど、よかった・楽だった向きです。分からないものは空のままで構いません。</small></div>
      <ScaleInput value={f.scales ?? {}} onChange={scales => set({ scales })} />
      <KindInput value={f.aspects ?? {}} onChange={aspects => set({ aspects })} />
      {f.entry === 'exp' ? songPart : null}
      <div className="field">分野</div>
      <Chips items={FIELDS} value={f.field ?? -1} onChange={i => set({ field: f.field === i ? null : i })} label="分野" />
      <details id="faces" className="card mt-4 px-4 py-1" open={f.open} onToggle={e => set({ open: (e.target as HTMLDetailsElement).open })}>
        <summary className="flex min-h-[54px] items-center justify-between font-bold">
          <span>{WORDS.good}・{WORDS.hard}を言葉で書く<span className="t-cap block font-normal">任意。後からでも足せます</span></span>
          <span aria-hidden="true" className="text-muted">{f.open ? '−' : '＋'}</span>
        </summary>
        <label className="field !mt-2"><span className="text-good">{WORDS.good}</span>
          <textarea id="good" className="input" maxLength={1000} value={f.good} onChange={e => set({ good: e.target.value })} />
        </label>
        <label className="field"><span className="text-hard">{WORDS.hard}</span>
          <textarea id="hard" className="input" maxLength={1000} value={f.hard} onChange={e => set({ hard: e.target.value })} />
        </label>
        <Sub>どちらに書くかは自分で決めてください。片方だけでも構いません。</Sub>
      </details>
      <Btn onClick={save} className="mt-6">{f.id ? '直した内容で保存する' : '保存する'}</Btn>
      <Btn kind="quiet" onClick={cancel}>{f.id ? '直さずに戻る' : '書きかけを消す'}</Btn>
    </>
  )
}
