/* 曲を探す欄と候補の行。2文字以上で、打ち終えて0.5秒待ってから1回だけ Apple の検索を呼ぶ。 */
import { useEffect, useState, type ReactNode } from 'react'
import { searchSongs, type Hit } from './apple'

export function SongSearch({ onPick, picked, after, keep, autoFocus }: { onPick: (h: Hit) => void; picked?: number; after?: ReactNode; keep?: boolean; autoFocus?: boolean }) {
  const [q, setQ] = useState(''), [hits, setHits] = useState<Hit[] | 'wait' | 'fail' | null>(null)
  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setHits(null); return }
    let gone = false
    const t = setTimeout(() => { setHits('wait'); searchSongs(term).then(h => { if (!gone) setHits(h) }, () => { if (!gone) setHits('fail') }) }, 500)
    return () => { gone = true; clearTimeout(t) }
  }, [q])
  return (
    <div className="songfind">
      <input id="ssearch" className="line" type="search" maxLength={80} value={q} placeholder="曲名や歌手の名前で探す" aria-label="曲名や歌手の名前で探す" autoComplete="off" autoFocus={autoFocus} onChange={e => setQ(e.target.value)} />
      {hits === 'wait' ? <span className="hint">探しています…</span> : null}
      {hits === 'fail' ? <span className="hint">いまは探せませんでした。つながりを確かめるか、手で書いて足してください。</span> : null}
      {Array.isArray(hits) && !hits.length ? <span className="hint">見つかりませんでした。言葉を変えるか、手で書いて足してください。</span> : null}
      {Array.isArray(hits) && hits.length ? (
        <div className="hits" role="listbox" aria-label="曲の候補">
          {hits.map(h => <button key={h.tid} type="button" role="option" aria-selected={picked === h.tid} className="songhit" onClick={() => { onPick(h); if (!keep) { setQ(''); setHits(null) } }}><span><b>{h.title}</b><small>{h.artist}</small></span>{h.year ? <span className="y">{h.year}</span> : null}</button>)}
        </div>
      ) : null}
      <span className="hint">探す時は、打った言葉が Apple に送られます。{after}</span>
    </div>
  )
}
