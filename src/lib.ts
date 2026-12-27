import { addPhotos } from './photos'
import { FIELDS, decadeOf } from './config'
import { db, delKV, getKV, setKV, emptyDraft, draftOf, songsOf, DRAFT, type Draft, type Item, type Song } from './db'
import type { Route } from './nav'

export const ageOf = (birth: number | null | undefined, y: number) => (birth && y >= birth ? y - birth : null)
export const ageText = (birth: number | null | undefined, y: number) => (ageOf(birth, y) === null ? '' : ageOf(birth, y) + '歳ごろ')
export const metaOf = (x: Item, birth?: number | null) =>
  [x.year + '年', ageText(birth, x.year), x.field !== null && x.field !== undefined ? FIELDS[x.field] : ''].filter(Boolean).join(' ・ ')
export const inDecade = (items: Item[], dec: number) => items.filter(x => decadeOf(x.year) === dec)
export const decadesOf = (items: Item[]) => [...new Set(items.map(x => decadeOf(x.year)))].sort((a, b) => a - b)
/** 棚に並べる年代：1970年代から2020年代までの6つは、生まれ年に関わらずいつも並べる（真平 12/27 23:06）。それより前に生まれた人や、前の年代の記録がある時は、その年代から */
export function shelfDecades(items: Item[], birth: number | null | undefined) {
  const ds = decadesOf(items), out: number[] = []
  const from = Math.max(1900, Math.min(1970, birth ? decadeOf(birth) : 1970, ...ds))
  for (let d = from; d <= Math.max(2020, ...ds); d += 10) out.push(d)
  return out
}

type Go = (r: Route, opt?: { replace?: boolean }) => void
/** 書きかけに中身があるか。タイトルが空でも、年・★・気持ち・札・メモ・写真のどれかがあれば「ある」とみなす（曲だけの書きかけは数えない） */
const hasText = (d: Draft | null) => !!d && !!(d.title || d.good || d.hard || d.memo || d.year || d.field !== null || d.photoIds.length || d.feelings.length || Object.keys(d.scales).length || Object.keys(d.aspects ?? {}).length)
/** 書きかけがある時に聞く。OK で続きを開き、キャンセルで書きかけを消して進む（OK が消す側にならないようにする） */
const keepDraft = () => confirm('書きかけの記録があります。続きを開きますか？\n（キャンセルを押すと、書きかけを消して進みます）')
export async function newRecord(go: Go, entry: Draft['entry'], song?: Song, year?: number) {
  const cur = await getKV<Draft | null>('draft', null)
  if (hasText(cur) && keepDraft()) return go({ name: 'record' })
  await db.photos.where('itemId').equals(DRAFT).delete()
  await setKV('draft', emptyDraft(entry, song, year))
  go({ name: 'record' })
}
/** 写真を置くだけで新しい記録を始める（ホームの枠から） */
export async function newRecordWithPhotos(go: Go, files: File[]) {
  const imgs = files.filter(f => f.type.startsWith('image/'))
  if (!imgs.length) return
  const cur = await getKV<Draft | null>('draft', null)
  if (hasText(cur) && keepDraft()) return go({ name: 'record' })
  await db.photos.where('itemId').equals(DRAFT).delete()
  const photoIds = await addPhotos(imgs)
  await setKV('draft', { ...emptyDraft('exp'), photoIds })
  go({ name: 'record' })
}
export async function editRecord(go: Go, id: number, focus?: Draft['focus']) {
  const x = await db.items.get(id)
  if (!x) return
  /* 別の経験の書きかけが残っている時は、黙って置き換えない */
  const cur = await getKV<Draft | null>('draft', null)
  if (cur && cur.id !== id && hasText(cur) && keepDraft()) return go({ name: 'record' })
  await db.photos.where('itemId').equals(DRAFT).delete()
  const photoIds = (await db.photos.where('itemId').equals(id).primaryKeys()) as number[]
  await setKV('draft', draftOf(x, photoIds, focus))
  go({ name: 'record' })
}
export const dropDraft = async () => { await db.photos.where('itemId').equals(DRAFT).delete(); await delKV('draft') }
export const titleOf = (x: Item) => x.title || '無題の記録'

/** 曲ごとに、その曲を添えた経験をまとめる。1つの経験に曲がいくつあっても、それぞれの曲の所に入る。
    同じ曲かどうかは題名と歌手で見る（手で書いた曲と、探して選んだ曲を同じ行にまとめるため）。新しく添えた順 */
export interface SongGroup { k: string; song: Song; xs: Item[] }
export const songLabel = (s: Song) => [s.title, s.artist].filter(Boolean).join(' / ')
export function songGroups(items: Item[]): SongGroup[] {
  const m = new Map<string, SongGroup>()
  for (const x of items) for (const s of songsOf(x)) {
    const k = songLabel(s), g = m.get(k)
    if (!g) m.set(k, { k, song: s, xs: [x] })
    else { if (!g.xs.includes(x)) g.xs.push(x); if (!(g.song.tid && g.song.cid) && s.tid && s.cid) g.song = s }
  }
  return [...m.values()].map(g => ({ ...g, xs: [...g.xs].sort((a, b) => b.id - a.id) })).sort((a, b) => b.xs[0].id - a.xs[0].id)
}
