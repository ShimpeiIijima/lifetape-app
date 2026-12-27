/* 言葉・分野・年代の色・きっかけを、ここだけで差し替えられるようにまとめてある。 */
export const VERSION = '試作 tape3 2026-12-27'

export const WORDS = {
  good: 'よかった所',
  hard: 'しんどかった所',
  axis: '自分の基準',
}
/* 「自分の基準」に残す言葉の2つの置き場所（真平 12/27 23:31「気をつけたいこと」も基準として残したい）。
   どちらに置くかは本人が押して決める。アプリは振り分けない。key は保存に使うので変えない。 */
export const SIDES: { key: 'keep' | 'care'; label: string }[] = [
  { key: 'keep', label: '大事にしたいこと' },
  { key: 'care', label: '気をつけたいこと' },
]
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
export const SCALES: { key: string; label: string; ask: string; low: string; high: string }[] = [
  { key: 'body_ease', label: '体の楽さ', ask: '体は楽でしたか', low: 'とてもきつかった', high: '楽だった' },
  { key: 'mind_ease', label: '気持ちの楽さ', ask: '気持ちは楽でしたか', low: 'とても重かった', high: '気楽だった' },
  { key: 'speed', label: '早さ', ask: '早く形になりましたか', low: '長くかかった', high: 'すぐ形になった' },
  { key: 'cost_ease', label: 'お金', ask: 'お金はかからずに済みましたか', low: '大きくかかった', high: 'ほとんどかからなかった' },
  { key: 'autonomy', label: '自分で決める', ask: '自分で決められましたか', low: '決められた通りにやった', high: 'ほぼ自分で決めた' },
  { key: 'skill', label: '得意を活かす', ask: '得意なことを活かせましたか', low: '活かせなかった', high: '存分に活かせた' },
  { key: 'result', label: 'うまくいった', ask: 'うまくいきましたか', low: 'うまくいかなかった', high: 'うまくいった' },
  { key: 'overall', label: 'やってよかった', ask: 'やってよかったですか', low: '二度とやりたくない', high: 'またやりたい' },
]

/* 使い始めの10問（真平 12/27 19:52「この形式で」「わかりやすい言葉で」）。1画面に1問、すべてタップ。
   全問に NEUTRAL を置く。答えは保存して、後で★の記録と並べて本人が見比べる。診断や採点は出さない。
   言葉は確認中。ここを書き換えるだけで直せる。key は保存に使うので変えない（答えは選択肢の番号で保存する）。 */
export const NEUTRAL = 'どちらとも言えない'
/* ask は見出し。\n は改行位置（真平 12/27 20:28 承認の言葉） */
export const QUESTIONS: { key: string; ask: string; options: string[] }[] = [
  { key: 'q1', ask: 'あなたが続けたいのは、\nどんなことですか。', options: ['大変でも、得意なことを活かせる方がいい', '得意でなくても、楽な方がいい'] },
  { key: 'q2', ask: 'あなたは、物事を\nどう決めたいですか。', options: ['結果が見えにくくても、自分で決めたい', '決めてもらっても、結果が出る方がいい'] },
  { key: 'q3', ask: 'あなたは、どんなペースで\n進めたいですか。', options: ['小さくても、早く形になる方がいい', '時間がかかっても、大きなことがしたい'] },
  { key: 'q4', ask: 'あなたは、お金をどう使って\n始めたいですか。', options: ['お金をかけてでも、しっかりやりたい', 'お金をかけず、小さく始めたい'] },
  { key: 'q5', ask: 'あなたは、成果と気持ちの楽さ、\nどちらを大事にしますか。', options: ['気が重くても、うまくいく方がいい', 'そこそこでも、気楽な方がいい'] },
  { key: 'q6', ask: 'あなたが続かなくなるのは、\nどんな時ですか。', options: ['体がきつい時', '気持ちが重い時'] },
  { key: 'q7', ask: 'あなたの力が出るのは、\nどんなことですか。', options: ['自分で選んだこと', '人に任されたこと'] },
  { key: 'q8', ask: 'あなたは、何人くらいでやるのが\nやりやすいですか。', options: ['一人で', '少人数で', '大勢で'] },
  { key: 'q9', ask: 'あなたには、うまくいかなかったけれど、\nやってよかったことがありますか。', options: ['ある', 'ない'] },
  { key: 'q10', ask: 'あなたが「またやりたい」と思うのは、\nどんな時ですか。', options: ['得意を活かせた時', '自分で決められた時', 'うまくいった時', 'いい人と一緒だった時'] },
]
/* 10問の前に一度だけ出す案内。3画面を順に出す。1行目は黒、2行目は色つき */
export const INTRO_LEAD: [string, string][] = [
  ['これから何かを始めるとき、', 'あなたは何を大切にしますか。'],
  ['10の問いで、', 'いまの自分を確かめます。'],
  ['正解はありません。', '近い方を選んでください。'],
]
/* もう一度10問に答える時の案内（言葉は仮置き）。前の答えは画面に出さない */
export const INTRO_AGAIN_LEAD: [string, string][] = [
  ['もう一度、', '10の問いに答えます。'],
  ['前の答えは、思い出さなくて大丈夫です。', 'いまの自分に近い方を選んでください。'],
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
  /* 「こたえたこと」：効いたことと対になる札。同じく自分の言葉で追加（真平 12/27、利用開始前の直しの計画で承認） */
  { key: 'hurt', label: 'こたえたこと', options: [], free: true, multi: true, max: 3, hint: 'この経験でこたえたことを、自分の言葉で短く。３つまで。一度書いた言葉は、次からタップで選べます。' },
]

export const KINDS = ['見直し', '人に話した後']

/* 思い出すきっかけ。'music' は音楽の一覧と試聴を出す。'none' にすると音楽の画面と入力欄がすべて消える。
   別のきっかけに替える時は、src/cue/ に同じ形の部品を足して、ここで切り替える。 */
export const CUE: 'music' | 'none' = 'music'

/* 年代ごとの帯の色（表紙の写真に合わせたもの） */
/* 年代の色はカセットの本体の色にそろえる（ベージュ・黒・青緑・銀・コーラル・白）。
   文字の地色や文字色にも使うので、白地・白文字で読める濃さに寄せてある（銀と白は灰色寄り）。仮の値で、真平さんの確認はまだ。 */
export const DECADES: Record<number, { tone: string; ink: string }> = {
  1970: { tone: '#8C7F5E', ink: '#fff' },
  1980: { tone: '#1E1F23', ink: '#fff' },
  1990: { tone: '#0A7B9B', ink: '#fff' },
  2000: { tone: '#5F6368', ink: '#fff' },
  2010: { tone: '#C85F4C', ink: '#fff' },
  2020: { tone: '#8A9099', ink: '#fff' },
}
export const decadeOf = (y: number) => Math.floor(y / 10) * 10
export const toneOf = (dec: number) => (DECADES[Math.min(2020, Math.max(1970, dec))] ?? DECADES[1970]).tone

/* 10問の答えを、★と同じ8項目の「見立て」に読み替える表（真平 12/27 20:08「今の10問から換算する」）。
   どの項目も 3 から始め、選んだ選択肢の数だけ上げ下げして 1〜5 に収める。「どちらとも言えない」は動かさない。
   10問は「どちらを選びたいか」という好みを聞いているので、見立ては目安。ここを書き換えれば換算が変わる。
   並びは QUESTIONS の options と同じ順。8問目（人数）は★の項目に当たるものがないので使わない。 */
export const INTRO_BASE = 3
export const INTRO_EFFECTS: Record<string, Record<string, number>[]> = {
  q1: [{ skill: 1, body_ease: -1 }, { body_ease: 1, skill: -1 }],
  q2: [{ autonomy: 1, result: -1 }, { result: 1, autonomy: -1 }],
  q3: [{ speed: 1 }, { speed: -1 }],
  q4: [{ cost_ease: -1 }, { cost_ease: 1 }],
  q5: [{ result: 1, mind_ease: -1 }, { mind_ease: 1, result: -1 }],
  q6: [{ body_ease: 1 }, { mind_ease: 1 }],
  q7: [{ autonomy: 1 }, { autonomy: -1 }],
  q9: [{ overall: 1 }, { overall: -1 }],
  q10: [{ skill: 1 }, { autonomy: 1 }, { result: 1 }, {}],
}

/* ---- カセット（真平 12/27 21:34「レコードじゃなくて、カセットに」）。写真は src/assets/cassette/（README.md）。
   値は本体の写真に対する割合（%）。ratio=本体の横÷縦、reels=左右のリールの中心、reelSize=リールの輪の直径（横幅に対して）。 ---- */
export const CASSETTE = {
  ratio: 1.56, reels: [{ x: 29.15, y: 45.73 }, { x: 70.74, y: 45.72 }], reelSize: 11.6,
  /* 紙テープのメモ（design/mockups/41-cassette-all/SPEC.md、なぐり書きの強さ「2 ふつう」）。
     left/top/width=カセットに対する位置（%）、tilt=テープの傾き、rot/scale/dy/gap=1文字ごとのばらつきの幅（度、割合、em、em）、
     line/skew=行全体の傾きと斜体（度）、wobble=線のゆれ（px。小さいカセットは wobbleSmall） */
  /* 12/27 23:53 真平「傾きなどはもう少し軽微で。少し読みづらい」→ 軽いばらつきに（design/mockups/41-cassette-all/SPEC.md「確定」の値） */
  memo: { left: 5, top: 9.5, width: 72, tilt: -2, rot: 2.5, scale: 0.05, dy: 0.03, gap: 0.02, line: -1.5, skew: -1.5, wobble: 1.2, wobbleSmall: 0.6 },
  /* ラベルに書く年代の数字（真平 12/27 23:53）。「- 1970 -」の形で、年代ごとにその年代らしい書体。手書きではなく、傾きもつけない。
     text=書く言葉、side=左右の余白、top/height=位置（%）、size=文字の大きさ（カセットの幅に対する%。書体ごとの係数 k を掛ける）。
     fonts=年代ごとの書体（family、太さ、係数 k、字間 em）。1970年代より前は1970年代の書体。書体は main.tsx で読み込む（数字のある latin の分だけ） */
  decade: {
    text: (dec: number) => '- ' + dec + ' -', side: 20, top: 60.5, height: 11.5, size: 7,
    fonts: {
      1970: { family: 'Dela Gothic One', weight: 400, k: 1, gap: 0 },
      1980: { family: 'DotGothic16', weight: 400, k: 1.15, gap: 0.04 },
      1990: { family: 'Mochiy Pop One', weight: 400, k: 0.98, gap: 0 },
      2000: { family: 'M PLUS Rounded 1c', weight: 700, k: 1.08, gap: 0.02 },
      2010: { family: 'Oswald', weight: 500, k: 1.15, gap: 0.03 },
      2020: { family: 'Space Grotesk', weight: 700, k: 1.08, gap: 0.01 },
    } as Record<number, { family: string; weight: number; k: number; gap: number }>,
  },
}
/* 紙テープの手書きの書体（設定で選べる。最初は Zen Kurenaido。真平 12/27 23:53）。
   stroke=細い書体を太らせる縁の太さ（px）、scale=大きさの係数。値は design/mockups/41-cassette-all/scribble.py の HANDS */
export type HandKey = 'kurenaido' | 'yomogi' | 'yujiboku' | 'yusei'
export const HANDS: { key: HandKey; label: string; note: string; family: string; stroke: number; scale: number }[] = [
  { key: 'kurenaido', label: 'Zen Kurenaido', note: '細いペンの走り書き', family: 'Zen Kurenaido', stroke: 0.5, scale: 1.1 },
  { key: 'yomogi', label: 'Yomogi', note: 'ペンで書いた丸い字', family: 'Yomogi', stroke: 0.5, scale: 1.08 },
  { key: 'yujiboku', label: 'Yuji Boku', note: '筆ペンの字', family: 'Yuji Boku', stroke: 0.3, scale: 1.08 },
  { key: 'yusei', label: 'Yusei Magic', note: '油性マジックの太い字', family: 'Yusei Magic', stroke: 0, scale: 1 },
]
export const HAND_DEFAULT: HandKey = 'kurenaido'
/* 再生する装置の写真の中の位置（design/assets/deck/README.md。装置の幅・高さに対する%）。
   spindles=軸の画像の左端、cassette=くぼみに収まるカセット（リールの中心が軸の中心に重なる大きさ）。
   first/again=開いた時の動きの長さ（ミリ秒。はじめて／2回目から） */
export const DECK = { spindles: [19.98, 42.191], cassette: { left: 7.571, top: 13.796, width: 53.527 }, first: 3600, again: 1700 }
