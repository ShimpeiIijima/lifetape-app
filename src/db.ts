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
  song: Song
  feelings?: string[]
  /** 指標ごとの値。1〜5、0 は「当てはまらない」、無ければ未回答 */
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
export interface Axis { id: number; ids: number[]; versions: AxisVersion[]; next: string }
export interface Draft {
  id: number | null
  entry: 'cue' | 'exp'
  year: number | ''
  title: string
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
  focus?: 'good' | 'hard'
  /** 入力のどのページにいるか（0〜3）。途中から再開するために残す */
  step?: number
  memo?: string
}
/** asked: 使い始めに生まれ年を聞いたか（答えた・飛ばしたのどちらでも true） */
export interface Settings { started: boolean; birth: number | null; asked?: boolean }
interface KV { key: string; value: unknown }

export const db = new Dexie('lifetape') as Dexie & {
  items: EntityTable<Item, 'id'>
  axes: EntityTable<Axis, 'id'>
  kv: EntityTable<KV, 'key'>
  photos: EntityTable<Photo, 'id'>
}
db.version(1).stores({ items: '++id, year', axes: '++id', kv: 'key' })
db.version(2).stores({ photos: '++id, itemId' })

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
  id: null, entry, year: year ?? '', title: '', song: song ?? { title: '', artist: '', sid: '' },
  link: '', field: null, good: '', hard: '', feelings: [], scales: {}, photoIds: [], open: false,
})
export const draftOf = (x: Item, photoIds: number[], focus?: Draft['focus']): Draft => ({
  id: x.id, entry: x.entry, year: x.year, title: x.title, song: { ...x.song }, link: '',
  field: x.field, good: x.good, hard: x.hard, feelings: x.feelings ?? [], scales: { ...(x.scales ?? {}) }, aspects: { ...(x.aspects ?? {}) }, memo: x.memo ?? '', photoIds, open: true, focus,
})

/* ---- 控え（書き出しと読み込み）。写真も含める ---- */
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(b) })
export async function exportAll() {
  const photos = await Promise.all((await db.photos.toArray()).map(async p => ({ ...p, blob: await toDataUrl(p.blob) })))
  return JSON.stringify({
    app: 'lifetape', v: 2, exported: new Date().toISOString(),
    items: await db.items.toArray(), axes: await db.axes.toArray(), kv: await db.kv.toArray(), photos,
  })
}
export async function importAll(text: string) {
  const x = JSON.parse(text)
  if (!x || x.app !== 'lifetape' || !Array.isArray(x.items) || !Array.isArray(x.axes)) throw new Error('shape')
  const photos: Photo[] = await Promise.all((Array.isArray(x.photos) ? x.photos : []).map(async (p: Photo & { blob: string }) => ({ ...p, blob: await (await fetch(p.blob)).blob() })))
  await db.transaction('rw', db.items, db.axes, db.kv, db.photos, async () => {
    await Promise.all([db.items.clear(), db.axes.clear(), db.kv.clear(), db.photos.clear()])
    await db.items.bulkAdd(x.items); await db.axes.bulkAdd(x.axes); await db.photos.bulkAdd(photos)
    if (Array.isArray(x.kv)) await db.kv.bulkAdd(x.kv)
  })
}
export const wipeAll = () => db.transaction('rw', db.items, db.axes, db.kv, db.photos, () => Promise.all([db.items.clear(), db.axes.clear(), db.kv.clear(), db.photos.clear()]))
