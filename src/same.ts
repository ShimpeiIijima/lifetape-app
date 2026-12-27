/* 並べて比べる時の「同じところ」と「違うところ」。本人が入力した★と札（分野・気持ち・きっかけ・人・効いたこと・曲）を
   突き合わせて分けるだけで、言葉の案や診断は出さない。どう読むか、共通点をどう書くかは本人。 */
import { ASPECTS, CUE, FIELDS, feelingOf } from './config'
import { songsOf, type Item } from './db'

/** 並べられる数の上限（PCの幅で、横に読める数） */
export const COMPARE_MAX = 4
export const zen = (n: number) => '０１２３４５６７８９'[n] ?? String(n)

/** ★以外の、選んで入れた事実の行 */
export interface TagRow { key: string; label: string; of: (x: Item) => string[] }
export const TAG_ROWS: TagRow[] = [
  { key: 'field', label: '分野', of: x => (x.field !== null && x.field !== undefined && FIELDS[x.field] ? [FIELDS[x.field]] : []) },
  { key: 'feelings', label: '気持ち', of: x => (x.feelings ?? []).map(k => feelingOf(k)?.label).filter(Boolean) as string[] },
  ...ASPECTS.map(a => ({ key: 'a:' + a.key, label: a.label, of: (x: Item) => x.aspects?.[a.key] ?? [] })),
  ...(CUE === 'music' ? [{ key: 'song', label: '曲', of: (x: Item) => [...new Set(songsOf(x).map(s => s.title))] }] : []),
]

/** 選ぶ画面のしぼり込み：２つ以上の経験に同じ札があるものだけ */
export interface Facet { id: string; row: string; label: string; ids: number[] }
export function facetsOf(items: Item[]): { row: TagRow; list: Facet[] }[] {
  return TAG_ROWS.map(row => {
    const m = new Map<string, number[]>()
    for (const x of items) for (const v of new Set(row.of(x))) m.set(v, [...(m.get(v) ?? []), x.id])
    return { row, list: [...m].filter(([, ids]) => ids.length >= 2).map(([label, ids]) => ({ id: row.key + '\n' + label, row: row.key, label, ids })) }
  }).filter(g => g.list.length)
}

/** 並べた全部に入っている札 */
export const sharedTags = (xs: Item[], row: TagRow) => (xs.length < 2 ? [] : row.of(xs[0]).filter(v => xs.every(x => row.of(x).includes(v))))
/** ★が全部でそろっている時の言い方（事実だけ）。そろっていなければ null */
export function sharedStars(xs: Item[], key: string): string | null {
  const vs = xs.map(x => x.scales?.[key])
  if (xs.length < 2 || vs.some(v => v === undefined || v === 0)) return null
  const lo = Math.min(...(vs as number[])), hi = Math.max(...(vs as number[]))
  return lo === hi ? 'どれも★' + lo : lo >= 4 ? 'どれも★4以上' : hi <= 2 ? 'どれも★2以下' : null
}
/** ★が違う時（全部に★が入っていて、差が2つ以上）。差が1つの所や、入れていない所は、同じにも違うにも入れない */
export function differStars(xs: Item[], key: string): boolean {
  const vs = xs.map(x => x.scales?.[key])
  if (xs.length < 2 || vs.some(v => v === undefined || v === 0) || sharedStars(xs, key)) return false
  return Math.max(...(vs as number[])) - Math.min(...(vs as number[])) >= 2
}
/** 札が違う時（全部に札が入っていて、そろっていない札がある）。そろっていない札を、経験ごとに返す */
export function differTags(xs: Item[], row: TagRow): string[][] | null {
  if (xs.length < 2 || xs.some(x => !row.of(x).length)) return null
  const same = sharedTags(xs, row), rest = xs.map(x => row.of(x).filter(v => !same.includes(v)))
  return rest.some(r => r.length) ? rest : null
}
