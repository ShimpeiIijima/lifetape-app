/* 記録はこの端末の IndexedDB だけに保存し、外部へ送らない。 */
import Dexie, { type EntityTable } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'

/** 曲。tid・cid は Apple Music の曲とアルバムの番号（試聴の枠に使う）、year は発売年。sid は以前の版の名残で、いまは使わない */
export interface Song { title: string; artist: string; sid: string; tid?: number; cid?: number; year?: number }
export interface Item {
  id: number
  year: number
  title: string
  field: number | null
  good: string
  hard: string
  entry: 'cue' | 'exp'
  /** 添えた曲（いくつでも）。読む時は songsOf(x) を使う */
  songs?: Song[]
  /** 1曲目の写し。1曲だけ持っていた頃の形で、古い控えや古い版でも読めるように残している */
  song: Song
  feelings?: string[]
  /** 指標ごとの値。1〜5、0 は「未回答」を押した印（平均には入れない）、無ければ何も押していない */
  scales?: Record<string, number>
  /** 2ページ目の「種類」。指標の key ごとに、選んだ選択肢の言葉 */
  aspects?: Record<string, string[]>
  /** 自由に書いたメモ。決めた書式だけを残した HTML（Memo.tsx の sanitizeMemo を通したもの） */
  memo?: string
  created: string
  updated?: string
}
/** 写真やスクショ。端末の中だけに保存する。itemId が DRAFT のものは、書きかけの記録に足した写真 */
export interface Photo { id: number; itemId: number; blob: Blob; w: number; h: number; created: string }
export const DRAFT = -1
export interface AxisVersion { body: string; date: string; kind: string }
export type Side = 'keep' | 'care'
/** side: 言葉の置き場所。'care' は「気をつけたいこと」。無いもの（前の版で残した言葉）は「大事にしたいこと」として読む */
export interface Axis { id: number; ids: number[]; versions: AxisVersion[]; next: string; side?: Side }
export const sideOf = (a: { side?: Side }): Side => (a.side === 'care' ? 'care' : 'keep')
export interface Draft {
  id: number | null
  entry: 'cue' | 'exp'
  year: number | ''
  title: string
  /** 添えた曲。読む時は songsOf(d) を使う。song は1曲目の写し（以前の書きかけを開けるように残す） */
  songs?: Song[]
  song: Song
  link: string
  field: number | null
  good: string
  hard: string
  feelings: string[]
  scales: Record<string, number>
  aspects?: Record<string, string[]>
  photoIds: number[]
  open: boolean
  /** 開いた時に見せる場所（書き足す欄、★） */
  focus?: 'good' | 'hard' | 'stars'
  memo?: string
}
/** asked: 使い始めに生まれ年を聞いたか（答えた・飛ばしたのどちらでも true）。
    remind: もう一度10問に答える日（YYYY-MM-DD）。その日以降に開くと、ホームで知らせる。remindLater: 知らせを「あとで」にした日（その日は出さない） */
export interface Settings { started: boolean; birth: number | null; asked?: boolean; hand?: string; remind?: string | null; remindLater?: string }
/** もう一度答えた10問の1回分。最初の答え（kv の intro）は書き換えず、回ごとに足していく */
export interface IntroRound { date: string; answers: Record<string, number> }
interface KV { key: string; value: unknown }

export const db = new Dexie('lifetape') as Dexie & {
  items: EntityTable<Item, 'id'>
  axes: EntityTable<Axis, 'id'>
  kv: EntityTable<KV, 'key'>
  photos: EntityTable<Photo, 'id'>
}
db.version(1).stores({ items: '++id, year', axes: '++id', kv: 'key' })
db.version(2).stores({ photos: '++id, itemId' })
/* 3: 1つの経験に曲をいくつでも添えられるようにした（真平 12/27 22:58）。1曲だけ持っていた経験は、その曲を songs の1曲目に移す */
db.version(3).stores({}).upgrade(tx => tx.table('items').toCollection().modify((x: Item) => { Object.assign(x, withSongs(x)) }))

export const NO_SONG: Song = { title: '', artist: '', sid: '' }
/** 曲の見分け方：番号があれば番号、なければ題名と歌手 */
export const songKey = (s: Song) => (s.tid ? 't' + s.tid : (s.title + '\n' + s.artist).toLowerCase())
/** 添えた曲の並び。songs がまだ無い（以前の形の）経験や書きかけは、song の1曲を返す。題名のない曲と同じ曲の重なりは除く */
export function songsOf(x: { song?: Song; songs?: Song[] } | null | undefined): Song[] {
  const raw = !x ? [] : Array.isArray(x.songs) ? x.songs : x.song ? [x.song] : []
  const seen = new Set<string>()
  return raw.filter(s => { if (!s || !s.title) return false; const k = songKey(s); if (seen.has(k)) return false; seen.add(k); return true })
}
/** 保存する形にそろえる：songs と、1曲目の写しの song */
export function withSongs<T extends { song?: Song; songs?: Song[] }>(x: T): T & { songs: Song[]; song: Song } {
  const songs = songsOf(x)
  return { ...x, songs, song: songs[0] ?? NO_SONG }
}

export const today = () => {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export const getKV = async <T,>(key: string, fallback: T): Promise<T> => ((await db.kv.get(key))?.value as T) ?? fallback
export const setKV = (key: string, value: unknown) => db.kv.put({ key, value })
export const delKV = (key: string) => db.kv.delete(key)

const DEFAULT_SETTINGS: Settings = { started: false, birth: null }
/** 読み込み中は undefined を返す */
/** 使い始めの10問の答え。問いの key ごとに、選んだ選択肢の番号（-1 は「どちらとも言えない」） */
export const useIntro = () => useLiveQuery(() => getKV<Record<string, number>>('intro', {}), [])
/** もう一度答えた回（古い順）。答えている途中の分は introAgain に置き、10問そろったら回として足す */
export const useIntroRounds = () => useLiveQuery(() => getKV<IntroRound[]>('introRounds', []), [])
export const useIntroAgain = () => useLiveQuery(() => getKV<Record<string, number>>('introAgain', {}), [])
/** 最初の10問を答え終えた日。この仕組みを入れる前に答えた人には無い */
export const useIntroDate = () => useLiveQuery(() => getKV<string>('introDate', ''), [])
/** 2027-01-04 → 2027年1月4日 */
export const dateLabel = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? +m[1] + '年' + +m[2] + '月' + +m[3] + '日' : d }
export function useSettings() {
  return useLiveQuery(() => getKV<Settings>('settings', DEFAULT_SETTINGS), [])
}
export function useItems() {
  return useLiveQuery(async () => (await db.items.toArray()).sort((a, b) => a.year - b.year || a.id - b.id), [])
}
export function useAxes() {
  return useLiveQuery(() => db.axes.toArray(), [])
}
export function useDraft() {
  return useLiveQuery(async () => ({ draft: await getKV<Draft | null>('draft', null) }), [])
}
/* ---- お気に入り。個別（経験）と比較（並べた組）を、この端末の kv に残す。控えの書き出しにも入る ----
   組は並べた順のまま残す。書いた共通点は組ごとの下書き（cdraft）と「自分の基準」に残っているので、開くと同じ並びと言葉に戻る。
   経験は番号で持つだけなので、後から直した中身はそのまま映る。消された経験は、開く時に外して並べる。 */
export interface FavSet { ids: number[]; date: string }
export interface Favs { items: number[]; sets: FavSet[] }
const NO_FAVS: Favs = { items: [], sets: [] }
export const useFavs = () => useLiveQuery(() => getKV<Favs>('favs', NO_FAVS), [])
export const useCompareDrafts = () => useLiveQuery(() => getKV<Record<string, string>>('cdraft', {}), [])
export async function toggleFavItem(id: number) {
  const f = await getKV<Favs>('favs', NO_FAVS), on = f.items.includes(id)
  await setKV('favs', { ...f, items: on ? f.items.filter(i => i !== id) : [...f.items, id] })
  return !on
}
export async function toggleFavSet(ids: number[]) {
  const f = await getKV<Favs>('favs', NO_FAVS), k = pairKey(ids), on = f.sets.some(s => pairKey(s.ids) === k)
  await setKV('favs', { ...f, sets: on ? f.sets.filter(s => pairKey(s.ids) !== k) : [...f.sets, { ids: ids.slice(), date: today() }] })
  return !on
}
export const dropFavItem = async (id: number) => { const f = await getKV<Favs>('favs', NO_FAVS); if (f.items.includes(id)) await setKV('favs', { ...f, items: f.items.filter(i => i !== id) }) }
export const lastOf = (a: Axis) => a.versions[a.versions.length - 1]
export const pairKey = (ids: number[]) => ids.slice().sort((a, b) => a - b).join('-')

export const emptyDraft = (entry: Draft['entry'], song?: Song, year?: number): Draft => ({
  id: null, entry, year: year ?? '', title: '', songs: song?.title ? [song] : [], song: song ?? NO_SONG,
  link: '', field: null, good: '', hard: '', feelings: [], scales: {}, photoIds: [], open: false,
})
export const draftOf = (x: Item, photoIds: number[], focus?: Draft['focus']): Draft => ({
  id: x.id, entry: x.entry, year: x.year, title: x.title, songs: songsOf(x).map(s => ({ ...s })), song: { ...(x.song ?? NO_SONG) }, link: '',
  field: x.field, good: x.good, hard: x.hard, feelings: x.feelings ?? [], scales: { ...(x.scales ?? {}) }, aspects: { ...(x.aspects ?? {}) }, memo: x.memo ?? '', photoIds, open: true, focus,
})

/* ---- 控え（書き出しと読み込み）。写真も含める ---- */
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(b) })
export async function exportAll() {
  const photos = await Promise.all((await db.photos.toArray()).map(async p => ({ ...p, blob: await toDataUrl(p.blob) })))
  return JSON.stringify({
    app: 'lifetape', v: 3, exported: new Date().toISOString(),
    items: await db.items.toArray(), axes: await db.axes.toArray(), kv: await db.kv.toArray(), photos,
  })
}
export async function importAll(text: string) {
  const x = JSON.parse(text)
  if (!x || x.app !== 'lifetape' || !Array.isArray(x.items) || !Array.isArray(x.axes)) throw new Error('shape')
  const photos: Photo[] = await Promise.all((Array.isArray(x.photos) ? x.photos : []).map(async (p: Photo & { blob: string }) => ({ ...p, blob: await (await fetch(p.blob)).blob() })))
  await db.transaction('rw', db.items, db.axes, db.kv, db.photos, async () => {
    await Promise.all([db.items.clear(), db.axes.clear(), db.kv.clear(), db.photos.clear()])
    /* 以前の控え（1つの経験に1曲）も読めるように、曲の形をそろえてから入れる */
    await db.items.bulkAdd(x.items.map((i: Item) => withSongs(i))); await db.axes.bulkAdd(x.axes); await db.photos.bulkAdd(photos)
    if (Array.isArray(x.kv)) await db.kv.bulkAdd(x.kv)
  })
}
export const wipeAll = () => db.transaction('rw', db.items, db.axes, db.kv, db.photos, () => Promise.all([db.items.clear(), db.axes.clear(), db.kv.clear(), db.photos.clear()]))
