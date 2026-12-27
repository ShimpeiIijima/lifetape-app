/* 言葉・分野・年代の色・きっかけを、ここだけで差し替えられるようにまとめてある。 */
export const VERSION = '試作 tape3 2026-12-27'

export const WORDS = {
  good: 'よかった所',
  hard: 'しんどかった所',
  axis: '基準の言葉',
}
export const FIELDS = ['仕事', 'プライベート', '家族', 'その他']
/* その時の気持ち。タップで選ぶ（複数可）。決まった選択肢として保存するので、あとで絞り込みや整理に使える。
   key は保存に使うので変えない。言葉は差し替えてよい（6つに絞った一覧。仮置き）。絵文字は使わない（真平 12/27）。 */
export const FEELINGS: { key: string; label: string }[] = [
  { key: 'joy', label: 'うれしい' },
  { key: 'absorbed', label: '夢中' },
  { key: 'relief', label: 'ほっとした' },
  { key: 'tough', label: 'しんどい' },
  { key: 'frustrated', label: 'くやしい' },
  { key: 'unsettled', label: 'もやもや' },
]
export const feelingOf = (key: string) => FEELINGS.find(f => f.key === key)
/* 経験を評価する指標。どれも★5つのタップで、★が多いほどポジティブな向きにそろえてある（真平 12/27）。
   「当てはまらない」も選べ、空でも保存できる。点数の合計や診断は出さない。key は保存に使うので変えない。
   項目と両端の言葉（low=★1、high=★5）は、ここを書き換えるだけで全画面に反映される。
   「人との関わり」は形を確認中。決まったらここに1行足す。 */
export const SCALES: { key: string; label: string; low: string; high: string }[] = [
  { key: 'body_ease', label: '体の楽さ', low: 'とてもきつかった', high: '楽だった' },
  { key: 'mind_ease', label: '心の楽さ', low: 'とても重かった', high: '気楽だった' },
  { key: 'speed', label: '早さ', low: '形になるまで長くかかった', high: 'すぐ形になった' },
  { key: 'cost_ease', label: 'コストの軽さ', low: '大きくかかった', high: 'ほとんどかからなかった' },
  { key: 'autonomy', label: '裁量', low: '決められた通りにやった', high: 'ほぼ自分で決めた' },
  { key: 'skill', label: '技能', low: '持っている技能は使わなかった', high: '存分に使えた' },
  { key: 'result', label: '成果', low: 'うまくいかなかった', high: 'うまくいった' },
  { key: 'overall', label: '総合（やってよかったか）', low: '二度とやりたくない', high: 'またやりたい' },
]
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
