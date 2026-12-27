/* 並べて比べる時の「重なり」。本人が入力した★と札（分野・気持ち・きっかけ・人・効いたこと・曲）が
   そろっている所を拾うだけで、言葉の案や診断は出さない。共通点を読み取って書くのは本人。 */
import { ASPECTS, CUE, FIELDS, SCALES, feelingOf } from './config'
import type { Item } from './db'

/** 並べられる数の上限（PCの幅で、横に読める数） */
export const COMPARE_MAX = 4
export const zen = (n: number) => '０１２３４５６７８９'[n] ?? String(n)

/** ★以外の、選んで入れた事実の行 */
export interface TagRow { key: string; label: string; of: (x: Item) => string[] }
export const TAG_ROWS: TagRow[] = [
  { key: 'field', label: '分野', of: x => (x.field !== null && x.field !== undefined && FIELDS[x.field] ? [FIELDS[x.field]] : []) },
  { key: 'feelings', label: '気持ち', of: x => (x.feelings ?? []).map(k => feelingOf(k)?.label).filter(Boolean) as string[] },
  ...ASPECTS.map(a => ({ key: 'a:' + a.key, label: a.label, of: (x: Item) => x.aspects?.[a.key] ?? [] })),
  ...(CUE === 'music' ? [{ key: 'song', label: '曲', of: (x: Item) => (x.song?.title ? [x.song.title] : []) }] : []),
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
/** そろっている所の一覧（「項目：中身」） */
export function overlaps(xs: Item[]): string[] {
  return [
    ...SCALES.map(sc => [sc.label, sharedStars(xs, sc.key)] as const).filter(([, s]) => s).map(([l, s]) => l + '：' + s),
    ...TAG_ROWS.flatMap(row => sharedTags(xs, row).map(v => row.label + '：' + v)),
  ]
}
