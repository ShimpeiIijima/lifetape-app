/* 曲を探す：Apple の検索（鍵なし）。値は design/mockups/39-today-music/SPEC.md（真平 12/27 20:59「Apple Music にそろえる」）。
   送るのは、探すために打った言葉だけ。経験や写真は送らない。
   受け取るうち使うのは 番号・曲名・歌手・発売年 だけで、ジャケット画像と試聴音源のURLは保存も表示もしない。
   目安は1分に約20回まで。呼ぶ側で、2文字以上・打ち終えて0.5秒待ってから呼ぶ。 */
import type { Song } from '../db'

export type Hit = { tid: number; cid: number; title: string; artist: string; year: number | null }
type Raw = { trackId?: number; collectionId?: number; trackName?: string; artistName?: string; releaseDate?: string }
const BASE = 'https://itunes.apple.com/search?media=music&entity=song&country=JP&lang=ja_jp&limit=8&term='
const cache = new Map<string, Hit[]>()
let seq = 0
/** fetch が通らない時の予備：script の読み込みで受け取る */
const viaScript = (url: string) => new Promise<{ results?: Raw[] }>((done, fail) => {
  const name = '__lifetapeSongs' + ++seq, el = document.createElement('script'), w = window as unknown as Record<string, unknown>
  const end = () => { clearTimeout(timer); delete w[name]; el.remove() }
  const timer = setTimeout(() => { end(); fail(new Error('timeout')) }, 8000)
  w[name] = (data: { results?: Raw[] }) => { end(); done(data) }
  el.onerror = () => { end(); fail(new Error('load')) }
  el.src = url + '&callback=' + name
  document.head.append(el)
})
export async function searchSongs(term: string): Promise<Hit[]> {
  const key = term.trim()
  if (key.length < 2) return []
  const had = cache.get(key); if (had) return had
  const url = BASE + encodeURIComponent(key)
  const data = await fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() as Promise<{ results?: Raw[] }> }).catch(() => viaScript(url))
  const hits = (data.results ?? []).filter(r => r.trackId && r.collectionId && r.trackName).map(r => ({ tid: r.trackId!, cid: r.collectionId!, title: r.trackName!, artist: r.artistName ?? '', year: r.releaseDate ? Number(r.releaseDate.slice(0, 4)) || null : null }))
  cache.set(key, hits)
  return hits
}
export const songOf = (h: Hit): Song => ({ title: h.title, artist: h.artist, sid: '', tid: h.tid, cid: h.cid, ...(h.year ? { year: h.year } : {}) })
