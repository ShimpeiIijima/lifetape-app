/* 経験を足す・直す。1ページにまとめた形（真平 12/27 22:55「複数ページは使い勝手が悪い。1ページに集約」）と、保存のあと。
   上にタイトル。PCの幅では2列：左に 音楽・いつごろ（年齢）・写真、右に 気持ち・分野・きっかけ・人・効いたこと・★8つ（真平 12/27 23:14）。
   その下に よかった所・しんどかった所 を横に並べ、一番下に何でも書けるメモ。
   必須は「いつごろ」だけ。上と下の「保存する」で、どこまで入れていても保存できる。文字と余白は10問の画面と 38-experience-input/SPEC.md に合わせる。
   項目と言葉は config.ts のまま。入力は触るたびに自動で残る。 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ASPECTS, CUE, FEELINGS, FIELDS, SCALES, WORDS, decadeOf, toneOf } from '../config'
import { songOf } from '../cue/apple'
import { SongSearch } from '../cue/SongSearch'
import { db, delKV, DRAFT, setKV, today, useDraft, useItems, useSettings, type Draft } from '../db'
import { editRecord } from '../lib'
import { MemoInput, sanitizeMemo } from '../Memo'
import { PhotoPicker, usePhotoUrls } from '../photos'
import { useNav } from '../nav'

const Star = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" /></svg>
const Row = ({ name, children, id, must }: { name: string; children: ReactNode; id?: string; must?: boolean }) => <div className="row" id={id} tabIndex={id ? -1 : undefined}><span className="name">{name}{must ? <small className="must">必須</small> : null}</span><div className="val">{children}</div></div>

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
  const settings = useSettings(), birth = settings?.birth, items = useItems()
  const [f, setF] = useState(init)
  const [dec, setDec] = useState<number | null>(init.year ? decadeOf(init.year) : null)
  const [manual, setManual] = useState(false)
  /* 「何歳のころ」と年は連動する。年齢を入れると年代と年が選ばれ、年を選ぶと年齢が入る（生まれ年が分かる時だけ） */
  const [age, setAge] = useState(() => (birth && init.year ? String(init.year - birth) : ''))
  const typeAge = (raw: string) => {
    const v = raw.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[^0-9]/g, '')
    setAge(v)
    if (!birth) return
    if (!v) return set({ year: '' })
    const y = birth + +v
    if (y <= new Date().getFullYear()) { set({ year: y }); setDec(decadeOf(y)) }
  }
  /* 設定は少し遅れて届くので、届いた時に年齢の欄を合わせる */
  useEffect(() => { if (birth && init.year) setAge(a => a || String(+init.year - birth)) }, [birth, init.year])
  const [adding, setAdding] = useState<string | null>(null), [word, setWord] = useState('')
  const [saved, setSaved] = useState<number | null>(null)
  const [hover, setHover] = useState<[string, number] | null>(null)
  /* 生まれ年が分かる時は年齢だけで入れ、年の一覧は「年から選ぶ」で開く（真平 12/27 23:14「年齢のみでいいかも」） */
  const [picked, setPick] = useState<boolean | null>(null)
  const pick = picked ?? (settings !== undefined && !birth)
  const [tip, setTip] = useState(SCALES[0].key)
  const live = useRef(f), done = useRef(false)
  const set = (patch: Partial<Draft>) => setF(p => ({ ...p, ...patch }))
  const urls = usePhotoUrls(f.photoIds)

  // 入力は自動で残す（0.5秒ごと、画面を離れる時にも）
  useEffect(() => {
    live.current = f
    const t = setTimeout(() => { if (!done.current) setKV('draft', live.current) }, 500)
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
  const tone = f.year ? toneOf(decadeOf(f.year)) : dec ? toneOf(dec) : 'oklch(.55 .2 232)'
  const now = new Date().getFullYear(), from = birth ? decadeOf(birth) : 1940
  const decades: number[] = []; for (let d = from; d <= now; d += 10) decades.push(d)
  const years = dec === null ? [] : Array.from({ length: 10 }, (_, k) => dec + k).filter(y => y <= now && (!birth || y >= birth))
  const rated = SCALES.filter(sc => f.scales[sc.key] !== undefined).length

  const save = async (): Promise<number | null> => {
    const title = f.title.trim()
    const need = (id: string, text: string) => { toast(text); const el = document.getElementById(id); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.focus({ preventScroll: true }); return null }
    if (!f.year) return need('when', '「いつごろ」を選んでください')
    if (music && f.entry === 'cue' && !f.song.title.trim()) return need(manual ? 'stitle' : 'ssearch', '音楽を選んでください')
    const data = {
      year: f.year, title, field: f.field, good: f.good.trim(), hard: f.hard.trim(), entry: f.entry, feelings: f.feelings, scales: f.scales, aspects: f.aspects ?? {}, memo: sanitizeMemo(f.memo),
      song: { ...f.song, title: f.song.title.trim(), artist: f.song.artist.trim(), sid: '' },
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
      setSaved(id as number)
      return id as number
    } catch {
      toast('保存できませんでした。端末の空き容量を確かめてください')
      return null
    }
  }
  const cancel = async () => {
    if (!f.id && (f.title || f.good || f.hard || f.memo || f.photoIds.length) && !confirm('書きかけを消しますか？')) return
    done.current = true
    await db.photos.where('itemId').equals(DRAFT).delete()
    await delKV('draft')
    go(f.id ? { name: 'detail', id: f.id } : { name: 'home' }, { replace: true })
  }
  const style = { '--tone': tone } as React.CSSProperties

  /* ---- 保存のあと ---- */
  if (saved !== null) {
    return (
      <div className="rec recdone" style={style}>
        <div className="body"><div className="col">
          <p className="count">経験を足す</p>
          <h1>保存しました。</h1>
          <div className="donecard">
            {urls[0] ? <img src={urls[0].url} alt="" /> : <span className="noimg" />}
            <span><span className="yr">{f.year}年</span><b>{f.title.trim() || '無題の記録'}</b></span>
          </div>
          {rated < SCALES.length ? <p className="note">★は {rated} / {SCALES.length} まで付いています。残りは、あとからでも足せます。</p> : null}
          <div className="acts">
            <button type="button" className="go" onClick={() => go({ name: 'detail', id: saved }, { replace: true })}>この経験を見る</button>
            {rated < SCALES.length ? <button type="button" className="ghost" onClick={() => editRecord(go, saved, 'stars')}>続きを入れる</button> : null}
            <button type="button" className="ghost" onClick={() => go({ name: 'home' }, { replace: true })}>ホームへ</button>
          </div>
        </div></div>
      </div>
    )
  }

  const none = { title: '', artist: '', sid: '' }
  const songBlock = !music ? null : (
    <Row name="音楽">
      <div className="tags">
        {f.song.title ? <button type="button" className="tag" aria-pressed={true} aria-label={f.song.title + 'を外す'} onClick={() => set({ song: none })}>{f.song.title}{f.song.artist ? <small>{f.song.artist}</small> : null}</button> : null}
      </div>
      {!manual ? (
        <SongSearch picked={f.song.tid} onPick={h => set({ song: songOf(h) })} after={<button type="button" className="textlink" onClick={() => setManual(true)}>見つからない時は、手で書く</button>} />
      ) : (
        <div className="songform">
          <input id="stitle" className="line" maxLength={80} value={f.song.title} placeholder="曲の題名" aria-label="曲の題名" onChange={e => set({ song: { title: e.target.value, artist: f.song.artist, sid: '' } })} />
          <input id="sartist" className="line" maxLength={80} value={f.song.artist} placeholder="歌手（任意）" aria-label="歌手" onChange={e => set({ song: { title: f.song.title, artist: e.target.value, sid: '' } })} />
          <span className="hint">手で書いた曲は、題名だけが残ります（試聴の枠は出ません）。<button type="button" className="textlink" onClick={() => setManual(false)}>探して選ぶ</button></span>
        </div>
      )}
    </Row>
  )


  return (
    <div className="rec one" style={style}>
      <header>
        <button type="button" className="nav" onClick={cancel} aria-label={f.id ? '直さずに戻る' : '書きかけを消して閉じる'}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <span className="count">{f.id ? '記録を直す' : '経験を足す'}</span>
        <button type="button" className="go small" data-wait={f.year ? undefined : ''} onClick={() => save()}>保存する</button>
      </header>
      <div className="body">
        <div className="col">
          <h1>どんな経験でしたか。</h1>
          <p className="lead">必須は「いつごろ」だけです。ほかは分かる所だけで構いません。あとからでも足せます。</p>
          <div className="rows top">
        <Row name="タイトル"><input id="title" className="title" maxLength={40} value={f.title} placeholder="一言で（空のままでも保存できます）" aria-label="タイトル" onChange={e => set({ title: e.target.value })} /></Row>
          </div>
          <div className="cols">
            <section className="rows" aria-label="経験のこと">
        {songBlock}
        <Row name="いつごろ" id="when" must>
          {birth ? (
            <div className="agebox">
              <input id="age" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} placeholder="30" aria-label="何歳のころ" value={age} onChange={e => typeAge(e.target.value)} />
              <span>歳のころ</span>
              {f.year ? <span className="yearnote">{f.year}年</span> : null}
              <button type="button" className="textlink" aria-expanded={pick} onClick={() => setPick(!pick)}>{pick ? '年の一覧を閉じる' : '年から選ぶ'}</button>
            </div>
          ) : null}
          {pick ? (
            <>
              <div className="tags" role="group" aria-label="年代">
                {decades.map(d => <button key={d} type="button" className="tag" aria-pressed={dec === d} onClick={() => { setDec(d); if (f.year && decadeOf(f.year) !== d) { set({ year: '' }); setAge('') } }}>{d}年代</button>)}
              </div>
              {dec !== null ? (
                <div className="tags years" role="group" aria-label="年">
                  {years.map(y => <button key={y} type="button" className="tag yearchip" aria-pressed={f.year === y} aria-label={y + '年'} onClick={() => { set({ year: f.year === y ? '' : y }); setAge(f.year === y || !birth ? '' : String(y - birth)) }}>{y}{birth && y >= birth ? <small>{y - birth}歳</small> : null}</button>)}
                </div>
              ) : null}
            </>
          ) : <span className="hint">だいたいで構いません。</span>}
        </Row>
        <Row name="写真">
          <PhotoPicker ids={f.photoIds} onChange={photoIds => set({ photoIds })} query={f.title} />
        </Row>
            </section>
            <section className="rows" aria-label="ふりかえり">
        <Row name="気持ち">
          <div className="tags" role="group" aria-label="その時の気持ち">
            {FEELINGS.map(fe => { const on = f.feelings.includes(fe.key); return <button key={fe.key} type="button" className="tag" aria-pressed={on} onClick={() => set({ feelings: on ? f.feelings.filter(k => k !== fe.key) : [...f.feelings, fe.key] })}>{fe.label}</button> })}
          </div>
        </Row>
        <Row name="分野">
          <div className="tags" role="group" aria-label="分野">
            {FIELDS.map((n, i) => <button key={n} type="button" className="tag" aria-pressed={f.field === i} onClick={() => set({ field: f.field === i ? null : i })}>{n}</button>)}
          </div>
        </Row>
        {ASPECTS.map(a => {
          const all = f.aspects ?? {}, cur = all[a.key] ?? [], full = !!a.max && cur.length >= a.max
          const put = (nx: string[]) => { const o = { ...all, [a.key]: nx }; if (!nx.length) delete o[a.key]; set({ aspects: o }) }
          /* 自分で足す項目の候補：これまでの経験に付けた言葉（よく使った順）と、いま付けている言葉 */
          const count = new Map<string, number>()
          if (a.free) for (const x of items ?? []) for (const o of x.aspects?.[a.key] ?? []) count.set(o, (count.get(o) ?? 0) + 1)
          const options = a.free ? [...new Set([...cur, ...[...count.keys()].sort((p, q) => count.get(q)! - count.get(p)!)])] : a.options
          const add = () => { const t = word.trim().slice(0, 24); if (t && !full && !cur.includes(t)) put([...cur, t]); setWord(''); setAdding(null) }
          return (
            <Row key={a.key} name={a.label}>
              <div className="tags" role="group" aria-label={a.label}>
                {options.map(o => <button key={o} type="button" className="tag" aria-pressed={cur.includes(o)} disabled={full && !cur.includes(o)} onClick={() => put(cur.includes(o) ? cur.filter(c => c !== o) : a.multi ? [...cur, o] : [o])}>{o}</button>)}
                {a.free && adding !== a.key && !full ? <button type="button" className="tag plain" onClick={() => { setAdding(a.key); setWord('') }}>＋ 言葉を足す</button> : null}
                {a.free && adding === a.key ? (
                  <span className="addword">
                    <input id={'tag-' + a.key} className="line" autoFocus maxLength={24} placeholder="自分の言葉で短く" aria-label={a.label + 'を自分の言葉で足す'} value={word} onChange={e => setWord(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
                    <button type="button" className="tag" disabled={!word.trim()} onClick={add}>足す</button>
                  </span>
                ) : null}
              </div>
              {a.free ? <span className="hint">３つまで。一度書いた言葉は、次からタップで選べます。</span> : null}
            </Row>
          )
        })}
              {/* ★8つ：短い名前で2列に並べる。問いと両端の言葉は、触れている項目の分だけ下に出す */}
              <div className="starbox" id="stars" tabIndex={-1} onMouseLeave={() => setHover(null)}>
                <h2>★の評価<small>★が多いほど、よかった</small></h2>
                <div className="stargrid">
                  {SCALES.map(sc => {
                    const v = f.scales[sc.key], show = hover && hover[0] === sc.key ? hover[1] : v ?? 0
                    const put = (n: number) => { const s = { ...f.scales }; if (s[sc.key] === n) delete s[sc.key]; else s[sc.key] = n; set({ scales: s }) }
                    return (
                      <div key={sc.key} className="starcell" role="group" aria-label={sc.label} onMouseEnter={() => setHover([sc.key, 0])} onFocus={() => setTip(sc.key)}>
                        <b>{sc.label}</b>
                        <span className="five">
                          {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" className="st" data-on={show >= n ? '' : undefined} aria-pressed={v === n} aria-label={sc.label + ' ★' + n} onMouseEnter={() => { setHover([sc.key, n]); setTip(sc.key) }} onClick={() => { setHover([sc.key, 0]); put(n) }}><Star /></button>)}
                        </span>
                        <button type="button" className="na" aria-pressed={v === 0} aria-label="当てはまらない" title="当てはまらない" onClick={() => put(0)}>なし</button>
                      </div>
                    )
                  })}
                </div>
                {(() => { const sc = SCALES.find(x => x.key === tip) ?? SCALES[0]; return <p className="startip" aria-live="polite"><b>{sc.ask}</b>★1 {sc.low} 〜 ★5 {sc.high}</p> })()}
              </div>
            </section>
          </div>
          {/* 書く所：よかった所・しんどかった所を横に並べ、その下に何でも書けるメモ */}
          <div className="faces" id="faces">
            <label className="face good"><span>{WORDS.good}</span><textarea id="good" maxLength={1000} placeholder="任意。あとからでも足せます" value={f.good} onChange={e => set({ good: e.target.value })} /></label>
            <label className="face hard"><span>{WORDS.hard}</span><textarea id="hard" maxLength={1000} placeholder="任意。あとからでも足せます" value={f.hard} onChange={e => set({ hard: e.target.value })} /></label>
          </div>
          <div className="memosec">
            <p className="memohead"><span className="name">メモ</span><span className="hint">備考として、何でも自由に（任意）</span></p>
            <MemoInput value={f.memo ?? ''} onChange={memo => set({ memo })} />
          </div>
          <footer>
            <span className="auto">ここまでの内容は、自動で残ります。<button type="button" onClick={cancel}>{f.id ? '直さずに戻る' : '書きかけを消す'}</button></span>
            <span className="fbtns"><button type="button" className="go" data-wait={f.year ? undefined : ''} onClick={() => save()}>保存する</button></span>
          </footer>
        </div>
      </div>
    </div>
  )
}
