/* 言葉・分野・年代の色・きっかけを、ここだけで差し替えられるようにまとめてある。 */
export const VERSION = '試作 tape3 2026-12-27'

export const WORDS = {
  good: 'よかった所',
  hard: 'しんどかった所',
  axis: '基準の言葉',
}
export const FIELDS = ['仕事', 'プライベート', '家族', 'その他']
export const KINDS = ['見直し', '人に話した後']

/* 思い出すきっかけ。'music' は音楽の一覧と試聴を出す。'none' にすると音楽の画面と入力欄がすべて消える。
   別のきっかけに替える時は、src/cue/ に同じ形の部品を足して、ここで切り替える。 */
export const CUE: 'music' | 'none' = 'music'

/* 年代ごとの帯の色（表紙の写真に合わせたもの） */
export const DECADES: Record<number, { tone: string; ink: string }> = {
  1970: { tone: '#b4532a', ink: '#fff' },
  1980: { tone: '#e5407a', ink: '#fff' },
  1990: { tone: '#d92b2b', ink: '#fff' },
  2000: { tone: '#2d5f73', ink: '#fff' },
  2010: { tone: '#7d8f7a', ink: '#fff' },
  2020: { tone: '#c2410c', ink: '#fff' },
}
export const decadeOf = (y: number) => Math.floor(y / 10) * 10
export const toneOf = (dec: number) => (DECADES[Math.min(2020, Math.max(1970, dec))] ?? DECADES[1970]).tone
