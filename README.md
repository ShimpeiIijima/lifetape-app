# LIFETAPE

過去の経験を、写真やスクショ、その時の気持ち、音楽と一緒に書き留めて見返し、２つを並べて「自分が大事にしていること」を自分の言葉にするWebアプリです。大学の演習（学際デザイン演習II）の試作です。

- 記録と写真は、使っている端末のブラウザの中（IndexedDB）だけに保存します。サーバーはなく、どこにも送りません。
- 音楽を試聴する時だけ、Spotify公式の埋め込みプレーヤーに接続します。
- PCでの利用を基本に、スマホの幅でも使えます。

## 使っている技術

| 役割 | 採用 |
|---|---|
| 言語 | TypeScript |
| 画面 | React 19 |
| ビルド | Vite 8 |
| 見た目の定義 | Tailwind CSS 4（`src/styles.css` の `@theme`） |
| 動き | Motion |
| 保存 | IndexedDB（Dexie） |
| アプリ化・オフライン | vite-plugin-pwa |
| 画像 | vite-imagetools（AVIF / WebP を自動で出力） |
| 公開 | GitHub Pages（`.github/workflows/deploy.yml`） |

## 動かし方

```
npm install
npm run dev      # 開発用に開く
npm run build    # dist/ に書き出す
npm run check    # 通しの動作確認（Chrome が必要。先に build する）
```

## 差し替える場所

| 変えたいもの | 場所 |
|---|---|
| 言葉、分野、気持ちの選択肢、年代の色 | `src/config.ts` |
| 思い出すきっかけ（音楽）を出す・出さない | `src/config.ts` の `CUE` |
| 音楽の一覧 | `src/cue/songs.ts` |
| 色・文字の大きさ・角丸 | `src/styles.css` の先頭 |
| 年代の表紙、プレーヤーの写真 | `src/assets/`（読み込みは `src/pic.tsx`） |

## 画面

はじめに、ホーム、経験を足す、見返す（年代のアルバム）、アルバム、経験の詳細、音楽（曲名のタブ）、音楽から思い出す、２つを選ぶ、比べる、基準の言葉、言葉を直す、人に話してみる、設定。

## 未確認・仮置き

- 実機（Mac / Windows / iPhone / Android）での確認はこれから。自動確認は Chrome のスマホ幅とPC幅のみ。
- Spotifyの試聴が実際に鳴るかは、公開したページで確かめる。
- 気持ちの6つの選択肢、画面の文言、音楽の一覧は仮置き。
- 2010年代の表紙は未着で、2000年代の絵を拡大して代用している。
- 写真素材は1024pxで、大きな画面では2048px以上に作り直すと鮮明になる。
