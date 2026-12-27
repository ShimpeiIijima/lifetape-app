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
/* 指標の2ページ目：★にしない「種類」。飛ばせて、後からでも付けられる（真平 12/27、言葉はまだ変わりうる）。
   「中身」「使った力」「大事にしていたこと」は、試すとほぼ全部に当てはまり抽象的になるため作らない（真平 12/27）。
   ここを書き換えるだけで、入力・詳細・比べる画面に反映される。multi: true にすると複数選べる。
   key は保存に使うので後から変えない。選択肢は言葉そのものを保存するので、言い回しを変えると過去の記録には古い言葉が残る。 */
export const ASPECTS: { key: string; label: string; options: string[]; multi?: boolean; free?: boolean; max?: number; hint?: string }[] = [
  { key: 'trigger', label: 'きっかけ', options: ['自分で選んだ', '頼まれた、任された', '自分の意思と関係なく起きた'], multi: true },
  { key: 'people', label: '人', options: ['一人で', '少人数で', '大勢で'] },
  /* free: 本人が自分の言葉で札を足す。書いた札は残り、次の経験からは候補に出てタップで選べる。アプリからは言葉を薦めない（真平 12/27 19:49） */
  { key: 'worked', label: '効いたこと', options: [], free: true, multi: true, max: 3, hint: 'この経験で効いた力ややり方を、自分の言葉で短く。３つまで。一度書いた言葉は、次からタップで選べます。' },
]

export const KINDS = ['見直し', '人に話した後']

/* 思い出すきっかけ。'music' は音楽の一覧と試聴を出す。'none' にすると音楽の画面と入力欄がすべて消える。
   別のきっかけに替える時は、src/cue/ に同じ形の部品を足して、ここで切り替える。 */
export const CUE: 'music' | 'none' = 'music'

/* 年代ごとの帯の色（表紙の写真に合わせたもの） */
export const DECADES: Record<number, { tone: string; ink: string }> = {
  1970: { tone: '#8B5A2B', ink: '#fff' },
  1980: { tone: '#C7306F', ink: '#fff' },
  1990: { tone: '#C9302C', ink: '#fff' },
  2000: { tone: '#16807F', ink: '#fff' },
  2010: { tone: '#2E8540', ink: '#fff' },
  2020: { tone: '#B85800', ink: '#fff' },
}
export const decadeOf = (y: number) => Math.floor(y / 10) * 10
export const toneOf = (dec: number) => (DECADES[Math.min(2020, Math.max(1970, dec))] ?? DECADES[1970]).tone
