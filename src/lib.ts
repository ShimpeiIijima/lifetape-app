import { addPhotos } from './photos'
import { FIELDS, decadeOf } from './config'
import { db, delKV, getKV, setKV, emptyDraft, draftOf, DRAFT, type Draft, type Item, type Song } from './db'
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
const hasText = (d: Draft | null) => !!d && !!(d.title || d.good || d.hard)
export async function newRecord(go: Go, entry: Draft['entry'], song?: Song, year?: number) {
  const cur = await getKV<Draft | null>('draft', null)
  if (hasText(cur) && !confirm('書きかけの記録があります。消して新しく書きますか？\n（キャンセルで書きかけの続きを開きます）')) return go({ name: 'record' })
  await db.photos.where('itemId').equals(DRAFT).delete()
  await setKV('draft', emptyDraft(entry, song, year))
  go({ name: 'record' })
}
/** 写真を置くだけで新しい記録を始める（ホームの枠から） */
export async function newRecordWithPhotos(go: Go, files: File[]) {
  const imgs = files.filter(f => f.type.startsWith('image/'))
  if (!imgs.length) return
  const cur = await getKV<Draft | null>('draft', null)
  if (hasText(cur) && !confirm('書きかけの記録があります。消して新しく書きますか？\n（キャンセルで書きかけの続きを開きます）')) return go({ name: 'record' })
  await db.photos.where('itemId').equals(DRAFT).delete()
  const photoIds = await addPhotos(imgs)
  await setKV('draft', { ...emptyDraft('exp'), photoIds })
  go({ name: 'record' })
}
export async function editRecord(go: Go, id: number, focus?: Draft['focus'], step?: number) {
  const x = await db.items.get(id)
  if (!x) return
  await db.photos.where('itemId').equals(DRAFT).delete()
  const photoIds = (await db.photos.where('itemId').equals(id).primaryKeys()) as number[]
  await setKV('draft', { ...draftOf(x, photoIds, focus), step: step ?? (focus ? 4 : 0) })
  go({ name: 'record' })
}
export const dropDraft = async () => { await db.photos.where('itemId').equals(DRAFT).delete(); await delKV('draft') }
export const titleOf = (x: Item) => x.title || '無題の記録'
