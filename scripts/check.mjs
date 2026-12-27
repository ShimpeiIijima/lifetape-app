// 通しの動作確認。使い方： npm run build && npm run check [画面写真の出力先]
// vite preview を自分で立ち上げ、スマホ幅の Chrome で記録 → 見返す → 比べる → 基準 → 控え までを操作する。
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const out = process.argv[2] || 'shots'
fs.mkdirSync(out, { recursive: true })
const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' })
const url = 'http://localhost:4179/'
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, acceptDownloads: true, colorScheme: process.env.SCHEME || 'light', reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' })
// Apple の曲の検索は、この確認の中では決まった答えを返す（外へは出ない）
const SONGS = [{ trackId: 111, collectionId: 222, trackName: 'Get Wild', artistName: 'TM NETWORK', releaseDate: '1987-04-08T12:00:00Z', artworkUrl100: 'x', previewUrl: 'x' }, { trackId: 333, collectionId: 444, trackName: 'First Love', artistName: '宇多田ヒカル', releaseDate: '1999-03-10T12:00:00Z' }]
let searches = 0
await ctx.route('https://itunes.apple.com/**', r => { searches++; const t = (new URL(r.request().url()).searchParams.get('term') || '').toLowerCase(); r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ results: SONGS.filter(x => t.includes(x.trackName.toLowerCase().slice(0, 5))) }) }) })
await ctx.route(/embed\.music\.apple\.com/, r => r.fulfill({ contentType: 'text/html', body: '<p>Apple Music</p>' }))
const p = await ctx.newPage(), errors = []
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
p.on('dialog', d => d.accept()); p.setDefaultTimeout(5000)
const shot = async n => { await settle(); await p.waitForTimeout(450); await p.screenshot({ path: out + '/' + n + '.png' }) }
const settle = () => p.waitForFunction(() => document.querySelectorAll('main.page').length === 1, null, { timeout: 4000 })
const tap = async t => { await settle(); await p.getByRole('button', { name: t }).last().tap(); await p.waitForTimeout(60); await settle() }
const items = () => p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('items').objectStore('items').getAll(); q.onsuccess = () => res(q.result) } }))
try {
  await p.goto(url)
  // 開いた時のカセットと装置の動き：動きを減らす設定では出ない。出た時は、途中の絵を撮ってから、押して幕を引けることを確かめる
  if (process.env.MOTION) { await p.waitForSelector('.splash.first.play'); await p.waitForTimeout(2300); await p.screenshot({ path: out + '/00-splash.png' }); assert.equal(await p.locator('.splash .cdeck[data-play]').count(), 1); assert(+(await p.locator('#bootbar').getAttribute('aria-valuenow')) > 30, 'no progress bar'); await p.mouse.click(200, 200); await p.waitForSelector('.splash', { state: 'detached', timeout: 1000 }) } else assert.equal(await p.locator('.splash').count(), 0)
  // 進み具合のバーと白い幕は、開き終わったら残らない
  await p.waitForSelector('#boot, #bootbar', { state: 'detached', timeout: 1000 })
  await p.waitForSelector('text=はじめる'); await shot('01-start')
  await tap('はじめる'); await p.waitForSelector('.who'); await p.fill('#birth', '1968'); await shot('01b-who'); await tap('次へ'); await p.waitForSelector('.lead'); await settle(); await p.waitForTimeout(2200); await shot('01a-lead'); for (let k = 0; k < 3; k++) { await p.locator('.lead').tap(); await p.waitForTimeout(500) }; await p.waitForSelector('.opt'); await p.waitForTimeout(700); await shot('01b-intro')
  await tap('得意でなくても、楽な方がいい'); await p.waitForSelector('text=2 / 10'); await p.waitForTimeout(500); await tap('どちらとも言えない'); await p.waitForSelector('text=3 / 10'); await p.waitForTimeout(500); await tap('あとで続ける'); await p.waitForSelector('.home'); await shot('02-home-empty')
  // 音楽から
  await p.waitForSelector('.today'); await shot('03b-home-empty'); await tap('曲を探す'); await p.waitForSelector('#ssearch'); await shot('03c-cue'); await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap()
  await p.getByRole('navigation').getByRole('button', { name: '音楽' }).tap(); await p.waitForSelector('#ssearch'); await p.waitForSelector('.nosong')
  await p.fill('#ssearch', 'Get Wi'); await p.locator('.songhit').first().tap(); await p.waitForSelector('.musicplayer iframe'); await shot('03-music')
  await tap('この曲で思い出した経験を足す'); await p.waitForSelector('.rec')
  // 経験の年は、曲の発売年から決めない（真平 12/27 21:03）
  assert.equal(await p.locator('.yearchip[aria-pressed=true]').count(), 0)
  await tap('保存する'); assert(await p.locator('#title').isVisible(), 'saved without year'); assert.equal((await items()).length, 0); await tap('年から選ぶ'); await tap('1980年代'); await tap('1987年')
  await p.fill('#title', 'バンドを組んでコンテストに出た'); await shot('04-record'); await tap('プライベート')
  assert.equal(await p.locator('.tag[aria-pressed=true]', { hasText: 'Get Wild' }).count(), 1)
  // 1ページにまとまっている：★もメモも同じ画面にあり、メモは閉じて始まる
  assert(await p.locator('.starline').first().isVisible()); assert(await p.locator('#memo').isVisible())
  await p.fill('#good', '仲間と毎晩練習した時間が楽しかった。\n自分で曲を作れた。')
  await p.waitForTimeout(700); await p.reload(); await tap('続きを書く')
  assert.equal(await p.inputValue('#good'), '仲間と毎晩練習した時間が楽しかった。\n自分で曲を作れた。', 'draft lost on reload')
  await tap('保存する'); await p.waitForSelector('.recdone'); await shot('04c-saved'); await tap('この経験を見る'); await p.waitForSelector('text=1 曲目'); await p.waitForTimeout(1500); await shot('05-detail')
  let xs = await items()
  assert.deepEqual(xs[0].song, { title: 'Get Wild', artist: 'TM NETWORK', sid: '', tid: 111, cid: 222, year: 1987 }); assert.deepEqual(xs[0].songs, [xs[0].song], 'songs not saved'); assert.equal(xs[0].field, 1)
  await tap('を試聴する'); assert.equal(await p.locator('iframe').getAttribute('src'), 'https://embed.music.apple.com/jp/album/222?i=111')
  // 経験から
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await p.waitForSelector('.today'); await tap('聴いて思い出す'); await p.waitForSelector('.musicplayer iframe'); assert((await p.locator('.musicplayer iframe').getAttribute('src')).endsWith('/222?i=111')); await p.waitForSelector('text=枠の中の再生ボタン'); assert(await p.locator('text=この曲を添えた経験').isVisible()); await shot('05c-home-music')
  await tap('この曲で思い出した経験を足す'); await p.waitForSelector('.rec'); await tap('年から選ぶ'); await tap('1980年代'); await tap('1988年'); assert.equal(await p.locator('.tag[aria-pressed=true]', { hasText: 'Get Wild' }).count(), 1); await tap('書きかけを消す'); await p.waitForSelector('.today')
  await p.setInputFiles('#homefile', ['scripts/fixtures/photo-1980.jpg']); await p.waitForSelector('.rec'); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 1); await p.getByRole('button', { name: 'この写真を外す' }).first().tap(); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 0)
  await p.fill('#age', '30'); await p.fill('#age', '70'); assert(await p.locator('.hint.over').isVisible(), 'no notice for a future age'); assert.equal(await p.locator('.yearnote').count(), 0, 'year kept for a future age'); await p.fill('#age', '30'); await tap('年から選ぶ'); assert.equal(await p.locator('.yearchip[aria-pressed=true]').getAttribute('aria-label'), '1998年'); await tap('1997年'); assert.equal(await p.inputValue('#age'), '29'); await tap('1998年'); assert.equal(await p.inputValue('#age'), '30'); await p.fill('#title', '独立して店を開いた')
  // 写真を2枚足し、1枚外して、もう一度足す。気持ちをタップで選ぶ
  await p.setInputFiles('#photofile', ['scripts/fixtures/photo-1990.jpg', 'scripts/fixtures/photo-2000.jpg']); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 2)
  await p.getByRole('button', { name: 'この写真を外す' }).first().tap(); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 1)
  await p.setInputFiles('#photofile', ['scripts/fixtures/photo-1970.jpg']); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 2)
  await shot('04a-record-1'); await tap('仕事'); { const n = searches; await p.fill('#ssearch', 'F'); await p.waitForTimeout(700); assert.equal(searches, n, 'searched on one letter'); await p.fill('#ssearch', 'First L'); await p.locator('.songhit').first().tap(); assert.equal(searches, n + 1); assert.equal(await p.locator('.tag[aria-pressed=true]', { hasText: 'First Love' }).count(), 1) }
  // 曲はいくつでも足せる：2曲目を探して足す、同じ曲は重ならない、手で書いて足す、札を押すと外れる
  await p.fill('#ssearch', 'Get Wi'); await p.locator('.songhit').first().tap(); assert.equal(await p.locator('.songpicker .tag[aria-pressed=true]').count(), 2)
  await p.fill('#ssearch', 'Get Wi'); await p.locator('.songhit').first().tap(); assert.equal(await p.locator('.songpicker .tag[aria-pressed=true]').count(), 2, 'same song added twice')
  await tap('見つからない時は、手で書く'); assert.equal(await p.inputValue('#stitle'), ''); await p.fill('#stitle', '卒業写真'); await p.fill('#sartist', '荒井由実'); await tap('この曲を足す'); assert.equal(await p.locator('.songpicker .tag[aria-pressed=true]').count(), 3); await shot('04a2-record-song')
  await tap('卒業写真を外す'); assert.equal(await p.locator('.songpicker .tag[aria-pressed=true]').count(), 2); await tap('探して選ぶ'); await p.waitForSelector('#ssearch')
  await p.getByRole('button', { name: 'うれしい' }).tap(); await p.getByRole('button', { name: 'しんどい' }).tap(); await p.getByRole('button', { name: '体の楽さ ★5' }).tap(); await p.getByRole('button', { name: '自分で決める ★4' }).tap(); await p.getByRole('group', { name: 'お金' }).getByRole('button', { name: '当てはまらない' }).tap(); await shot('04b-record-stars'); await p.getByRole('button', { name: '自分で選んだ' }).tap(); await p.getByRole('button', { name: '大勢で' }).tap(); await p.getByRole('button', { name: '少人数で' }).tap(); await p.getByRole('group', { name: '効いたこと' }).getByRole('button', { name: '＋ 言葉を足す' }).tap(); await p.fill('#tag-worked', '技術的な理解力'); await p.getByRole('button', { name: '足す', exact: true }).tap(); await shot('04b-record-photos')
  await p.waitForSelector('#memo')
  // メモ：書式つきで書ける。貼り付けは文字だけ。危ない中身は保存されない
  await p.locator('#memo').click(); await p.keyboard.type('開店の日のこと'); await p.keyboard.press('Enter'); await p.getByRole('button', { name: '太字' }).click(); await p.keyboard.type('母が来てくれた')
  await p.evaluate(() => { const el = document.querySelector('#memo'); const dt = new DataTransfer(); dt.setData('text/html', '<img src=x onerror=alert(1)><script>alert(2)</script>'); dt.setData('text/plain', ' はりつけ'); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
  await shot('04d-record-memo')
  await p.fill('#good', '自分で決めて動けた。常連さんができた。'); await p.fill('#hard', '休みがなく、体がもたなかった。お金の不安が大きかった。')
  /* 二度押ししても1件だけ増える */ await p.getByRole('button', { name: '保存する' }).last().dblclick(); await p.waitForSelector('.recdone'); assert.equal((await items()).length, 2, 'double save made two items'); await tap('続きを入れる'); await p.waitForSelector('.starline'); await p.getByRole('button', { name: 'うまくいった ★3' }).tap(); await tap('保存する'); await p.waitForSelector('.recdone'); await tap('この経験を見る'); await p.waitForSelector('text=1 曲目')
  xs = await items(); assert.equal(xs.length, 2); assert.deepEqual(xs[1].songs.map(x => x.title), ['First Love', 'Get Wild']); assert.equal(xs[1].song.title, 'First Love'); assert.equal(await p.locator('.songrows .songline').count(), 2); assert.deepEqual(xs[1].feelings, ['joy', 'tough']); assert(xs[1].memo.includes('開店の日のこと') && xs[1].memo.includes('<b>母が来てくれた') && xs[1].memo.includes('はりつけ') && !/img|script|onerror/.test(xs[1].memo), 'memo: ' + xs[1].memo); assert(await p.locator('.memocard b', { hasText: '母が来てくれた' }).count() >= 1); assert.deepEqual(xs[1].aspects, { trigger: ['自分で選んだ'], people: ['少人数で'], worked: ['技術的な理解力'] }); assert.deepEqual(xs[1].scales, { body_ease: 5, autonomy: 4, cost_ease: 0, result: 3 })
  const ph = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result.map(x => x.itemId)) } }))
  assert.deepEqual(ph, [2, 2], 'photos not tied to the saved item: ' + ph)
  await p.waitForSelector('.gallery'); await p.waitForTimeout(1500); await shot('05b-detail-photos')
  // 見返す
  await p.getByRole('navigation').getByRole('button', { name: '経験', exact: true }).tap(); await p.waitForSelector('.alb'); await shot('06-shelf')
  await p.locator('.alb', { hasText: '1990年代' }).tap(); await p.waitForSelector('.item'); await shot('07-disc')
  await p.locator('.alb', { hasText: '1980年代' }).tap(); await p.waitForSelector('.item'); await settle()
  assert.equal(await p.locator('.pickbar').count(), 0)
  await tap('並べて比べる'); await p.waitForSelector('.choice'); await p.locator('.choice .open').nth(0).tap(); await p.locator('.choice .open').nth(1).tap(); await p.waitForSelector('.pickbar'); await shot('08-picked')
  await tap('並べて比べる'); await p.waitForSelector('#common'); await p.waitForSelector('.cmp .fact'); assert(await p.locator('.cmp', { hasText: 'Get Wild' }).count() >= 1, 'shared song not shown'); await shot('09-compare')
  await p.fill('#common', '自分で決めて、仲間や常連さんと一緒に作っている時に力が出る。'); await p.waitForTimeout(700)
  await p.getByRole('button', { name: '自分の基準として残す' }).evaluate(el => { el.click(); el.click() }); await p.waitForSelector('.words'); await shot('10-axis')
  assert.equal(await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('axes').objectStore('axes').count(); q.onsuccess = () => res(q.result) } })), 1, 'double tap made two axes')
  await p.fill('#next', '一人で抱えず、手伝ってくれる人を先に見つける'); await tap('「次にやるなら」を残す')
  await p.locator('#revise summary').tap(); await p.fill('#body', '自分で決めて、人と一緒に作っている時に力が出る。'); await tap('前の言葉も残して直す')
  await p.waitForSelector('text=言葉の変化')
  await tap('人に話してみる'); await p.waitForSelector('#sheet'); await shot('11-share')
  // 気をつけたいこと：1つの経験から残す。置き場所は本人が押して選び、後から移せる
  await p.getByRole('navigation').getByRole('button', { name: '経験' }).tap(); await p.locator('.item .open').first().tap(); await tap('この経験から、自分の基準を残す'); await p.waitForSelector('#word')
  await p.fill('#word', '一人で抱えこむと続かない。'); await p.getByRole('radio', { name: '気をつけたいこと' }).tap(); await shot('11b-axisnew'); await tap('自分の基準として残す'); await p.waitForSelector('.words')
  assert.equal(await p.getByRole('radio', { name: '気をつけたいこと' }).getAttribute('aria-checked'), 'true'); await shot('11c-axis-care')
  await p.getByRole('radio', { name: '大事にしたいこと' }).tap(); await p.waitForTimeout(200); await p.getByRole('radio', { name: '気をつけたいこと' }).tap(); await p.waitForTimeout(200)
  await p.getByRole('navigation').getByRole('button', { name: '基準' }).tap(); await p.waitForSelector('.paper'); await shot('12-axes')
  assert.equal(await p.locator('section[data-side=keep] .paper').count(), 1); assert.equal(await p.locator('section[data-side=care] .paper').count(), 1)
  await p.getByRole('navigation').getByRole('button', { name: '設定' }).tap(); await p.waitForSelector('text=控え'); await shot('13-settings')
  const [dl] = await Promise.all([p.waitForEvent('download'), tap('記録の控えを書き出す')])
  const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); assert.equal(data.items.length, 2); assert.equal(data.photos.length, 2); assert(data.photos[0].blob.startsWith('data:image/')); assert.equal(data.axes[0].versions.length, 2)
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await shot('14-home')
  // 再読み込みしても残る／オフラインでも開く
  await p.waitForTimeout(1500); await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.home'); xs = await items(); assert.equal(xs.length, 2); await ctx.setOffline(false)
  // 最初の10問：途中から再開して、答えを記録と並べて見る
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await tap('最初の10問'); await p.waitForSelector('text=3 / 10'); await settle()
  for (const o of ['小さくても、早く形になる方がいい', 'お金をかけず、小さく始めたい', 'そこそこでも、気楽な方がいい', '体がきつい時', '自分で選んだこと', '少人数で', 'ある', '自分で決められた時']) { await tap(o); await p.waitForTimeout(700) }
  // 答え終えたら「経験を1つ足す」の画面。答えを見る道もある
  await p.waitForSelector('.intro .after'); await shot('14a-after-intro'); await tap('先に、10問の答えを見る')
  await p.waitForSelector('.answers'); await shot('14b-answers')
  assert.deepEqual(JSON.parse(await p.locator('.radar').getAttribute('data-self')), { body_ease: 5, mind_ease: 4, speed: 4, cost_ease: 4, autonomy: 5, skill: 2, result: 2, overall: 4 })
  const intro = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('intro'); q.onsuccess = () => res(q.result.value) } }))
  assert.deepEqual(intro, { q1: 1, q2: -1, q3: 0, q4: 1, q5: 1, q6: 0, q7: 0, q8: 1, q9: 0, q10: 1 })
  // 音楽のタブ
  await p.getByRole('navigation').getByRole('button', { name: '音楽' }).tap(); await p.waitForSelector('.songrow'); assert.equal(await p.locator('.songrow').count(), 2); assert.equal((await p.locator('.songrow', { hasText: 'Get Wild' }).innerText()).replace(/\s+/g, ' ').trim(), '1 Get Wild 1987年・1998年 ' + new Date().toLocaleDateString('sv').replace(/-/g, '/'), 'row: number, title, years of the experiences, date added'); await p.locator('.songrow', { hasText: 'Get Wild' }).tap(); await p.waitForSelector('text=この曲を添えた経験'); assert((await p.locator('.songitem .shelfhead').innerText()).includes('2件')); await p.waitForSelector('.songitem .musicplayer iframe'); assert(await p.locator('text=この曲を添えた経験').isVisible()); await shot('15-music-tab')
  // PCの幅
  await p.setViewportSize({ width: 1280, height: 800 })
  await p.locator('.songrow', { hasText: 'First Love' }).click(); await p.waitForSelector('.songitem .musicplayer iframe'); await shot('pc-0-music'); await p.getByRole('navigation').getByRole('button', { name: '経験', exact: true }).tap(); await shot('pc-1-shelf')
  await p.locator('.alb', { hasText: '1990年代' }).tap(); await p.waitForSelector('.item'); await p.waitForTimeout(1600); await shot('pc-2-disc')
  await p.locator('.item .open').first().tap(); await p.waitForSelector('.detail .cdeck'); assert.equal(await p.locator('.detail .papertape').count(), 1); assert.equal(await p.locator('.detail .decink').innerText(), '- 1990 -'); if (process.env.MOTION) { await p.waitForSelector('.detail .cdeck[data-play]'); await p.waitForTimeout(900); await shot('pc-3a-detail-playing'); await p.waitForSelector('.detail .cdeck:not([data-play])', { timeout: 6000 }) } await shot('pc-3-detail')
  await tap('書き足す・直す'); await p.waitForSelector('.rec'); await shot('pc-4-record'); await p.locator('#memo').scrollIntoViewIfNeeded(); await shot('pc-4e-record-memo')
  await tap('直さずに戻る'); await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await shot('pc-5-home'); await tap('聴いて思い出す'); await p.waitForSelector('text=枠の中の再生ボタン'); await shot('pc-5b-home-open'); await tap('閉じる')
  await p.getByRole('navigation').getByRole('button', { name: '分析' }).tap(); await p.waitForSelector('.radar'); await shot('pc-5b-radar'); assert((await p.locator('.countbox li').first().innerText()).includes('2 件')); await p.locator('.countbox').scrollIntoViewIfNeeded(); await shot('pc-5c-counts'); await p.locator('.radar').scrollIntoViewIfNeeded()
  // もう一度10問に答える：最初の答えは残り、別の回として保存され、変わった答えと同じ答えが並ぶ
  const kv = k => p.evaluate(k => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result?.value) } }), k)
  assert.equal(await p.locator('.tens').count(), 0); await tap('もう一度10問に答える'); await p.waitForSelector('.lead'); await p.waitForTimeout(600); await shot('pc-6-again-lead'); for (let k = 0; k < 2; k++) { await p.locator('.lead').click(); await p.waitForTimeout(500) }; await p.waitForSelector('.opt'); await p.waitForTimeout(700)
  assert.equal(await p.locator('.opt[aria-pressed=true]').count(), 0, 'earlier answer shown while answering again'); await shot('pc-6-intro')
  await tap('大変でも、得意なことを活かせる方がいい'); await p.waitForTimeout(700); await tap('どちらとも言えない'); await p.waitForTimeout(700); await tap('小さくても、早く形になる方がいい'); await p.waitForTimeout(700)
  // 途中でやめても、最初の答えは変わらず、続きから再開できる
  await tap('あとで続ける'); await p.waitForSelector('.answers'); assert.deepEqual(await kv('intro'), intro); assert.deepEqual(await kv('introAgain'), { q1: 0, q2: -1, q3: 0 }); assert.equal(await p.locator('.tens').count(), 0)
  await tap('もう一度の10問を続ける（あと 7 問）'); await p.waitForSelector('text=4 / 10'); await p.waitForTimeout(700)
  for (const o of ['お金をかけてでも、しっかりやりたい', 'そこそこでも、気楽な方がいい', '体がきつい時', '自分で選んだこと', '大勢で', 'ある', '自分で決められた時']) { await tap(o); await p.waitForTimeout(700) }
  await p.waitForSelector('.tens'); assert.equal(await p.locator('.tens').getAttribute('data-moved'), '3'); assert.equal(await p.locator('.tensrow[data-moved]').count(), 3); assert.equal(await p.locator('.tensrow').count(), 10)
  assert.deepEqual(await kv('intro'), intro, 'first answers changed'); const rounds = await kv('introRounds'); assert.equal(rounds.length, 1); assert.deepEqual(rounds[0].answers, { q1: 0, q2: -1, q3: 0, q4: 0, q5: 1, q6: 0, q7: 0, q8: 2, q9: 0, q10: 1 }); assert.equal(await kv('introAgain'), undefined)
  // グラフの見立ては、最初の答えのまま
  assert.deepEqual(JSON.parse(await p.locator('.radar').getAttribute('data-self')), { body_ease: 5, mind_ease: 4, speed: 4, cost_ease: 4, autonomy: 5, skill: 2, result: 2, overall: 4 })
  await p.locator('.tens').scrollIntoViewIfNeeded(); await shot('pc-7-tens'); await tap('変わった答え（3）'); assert.equal(await p.locator('.tensrow').count(), 3); await shot('pc-7b-tens-moved')
  // 知らせる日：設定で決めると、その日以降に開いたホームで知らせる。「あとで」でその日は引っ込む。答え終えると日が消える
  const ymd = new Date().toLocaleDateString('sv')
  await tap('日を決める'); await p.waitForSelector('#remind'); await p.fill('#remind', '2020-01-01'); await tap('知らせる日を保存する'); assert.equal((await kv('settings')).remind ?? null, null, 'past day accepted')
  await p.fill('#remind', ymd); await tap('知らせる日を保存する'); assert.equal((await kv('settings')).remind, ymd); await p.locator('#remind').scrollIntoViewIfNeeded(); await shot('pc-8-settings-remind')
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await p.waitForSelector('.remind'); await shot('pc-8b-home-remind'); await tap('あとで'); await p.waitForSelector('.remind', { state: 'detached' }); assert.equal((await kv('settings')).remindLater, ymd)
  await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const s = r.result.transaction('kv', 'readwrite').objectStore('kv'); const g = s.get('settings'); g.onsuccess = () => { s.put({ key: 'settings', value: { ...g.result.value, remindLater: '2020-01-01' } }).onsuccess = () => res() } } }))
  await p.reload(); await p.waitForSelector('.remind'); await tap('もう一度10問に答える'); await p.waitForSelector('.lead'); for (let k = 0; k < 2; k++) { await p.locator('.lead').click(); await p.waitForTimeout(500) }; await p.waitForSelector('.opt'); await p.waitForTimeout(700)
  for (let k = 0; k < 10; k++) { await tap('どちらとも言えない'); await p.waitForTimeout(700) }
  await p.waitForSelector('.tens'); assert.equal((await kv('introRounds')).length, 2); assert.equal((await kv('settings')).remind, null); assert.equal(await p.getByRole('group', { name: 'もう一度答えた回を選ぶ' }).getByRole('button').count(), 2)
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await p.waitForSelector('.today'); assert.equal(await p.locator('.remind').count(), 0)
  assert.deepEqual(errors.filter(e => !/spotify|ERR_INTERNET_DISCONNECTED|Failed to load resource/i.test(e)), [])
  // ---- 1曲だけ持っていた頃のデータ：前の版のまま開いても、曲が消えずに並びへ移る。前の版の控えも読める ----
  const old = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  await old.route('https://itunes.apple.com/**', r => r.fulfill({ contentType: 'application/json', body: '{"results":[]}' })); await old.route(/embed\.music\.apple\.com/, r => r.fulfill({ contentType: 'text/html', body: '<p>Apple Music</p>' }))
  const LEGACY = [{ id: 1, year: 1987, title: '前の版で足した経験', field: 1, good: '', hard: '', entry: 'cue', song: { title: 'Get Wild', artist: 'TM NETWORK', sid: '', tid: 111, cid: 222, year: 1987 }, created: '2026-12-27' }, { id: 2, year: 1999, title: '曲のない経験', field: null, good: '', hard: '', entry: 'exp', song: { title: '', artist: '', sid: '' }, created: '2026-12-27' }]
  // アプリより先に、前の版（Dexie の版2＝IndexedDB の版20）の形でデータを作っておく
  await old.addInitScript(items => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); const r = indexedDB.open('lifetape', 20); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('items', { keyPath: 'id', autoIncrement: true }).createIndex('year', 'year'); d.createObjectStore('axes', { keyPath: 'id', autoIncrement: true }); d.createObjectStore('kv', { keyPath: 'key' }); d.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }).createIndex('itemId', 'itemId'); const t = r.transaction; for (const x of items) t.objectStore('items').add(x); t.objectStore('kv').add({ key: 'settings', value: { started: true, birth: 1968, asked: true } }); t.objectStore('kv').add({ key: 'intro', value: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, q6: 0, q7: 0, q8: 0, q9: 0, q10: 0 } }) }; r.onsuccess = () => r.result.close() }, LEGACY)
  const q = await old.newPage(), qerr = []; q.on('pageerror', e => qerr.push(e.message)); q.on('dialog', d => d.accept()); q.setDefaultTimeout(5000)
  const qsettle = () => q.waitForFunction(() => document.querySelectorAll('main.page').length === 1, null, { timeout: 4000 })
  const qitems = () => q.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const g = r.result.transaction('items').objectStore('items').getAll(); g.onsuccess = () => { r.result.close(); res(g.result) } } }))
  await q.goto(url); await q.waitForSelector('.today'); assert((await q.locator('.today').innerText()).includes('Get Wild'), 'legacy song lost on home')
  let old1 = await qitems(); assert.equal(old1.length, 2); assert.deepEqual(old1[0].songs, [LEGACY[0].song], 'legacy song not moved to songs'); assert.deepEqual(old1[0].song, LEGACY[0].song); assert.deepEqual(old1[1].songs, []); assert.equal(old1[0].title, '前の版で足した経験')
  await q.getByRole('navigation').getByRole('button', { name: '音楽' }).click(); await q.waitForSelector('.songrow'); await qsettle(); assert.equal(await q.locator('.songrow').count(), 1); assert((await q.locator('.songrow').innerText()).includes('Get Wild'))
  // 前の版の控え（曲は song だけ）を読み込む
  const backup = JSON.stringify({ app: 'lifetape', v: 2, exported: 'x', items: [{ ...LEGACY[0], title: '控えから戻した経験', song: { title: 'First Love', artist: '宇多田ヒカル', sid: '', tid: 333, cid: 444 } }], axes: [], kv: [{ key: 'settings', value: { started: true, birth: 1968, asked: true } }, { key: 'intro', value: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, q6: 0, q7: 0, q8: 0, q9: 0, q10: 0 } }], photos: [] })
  await q.getByRole('navigation').getByRole('button', { name: '設定' }).click(); await q.waitForSelector('text=控え'); await q.locator('input[type=file][accept*=json]').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(backup) }); await q.waitForSelector('text=控えから戻しました')
  old1 = await qitems(); assert.equal(old1.length, 1); assert.deepEqual(old1[0].songs.map(x => x.title), ['First Love'], 'old backup: song not moved to songs'); assert.equal(old1[0].song.title, 'First Love')
  await q.getByRole('navigation').getByRole('button', { name: '音楽' }).click(); await q.waitForSelector('.songrow'); await qsettle(); assert((await q.locator('.songrow').innerText()).includes('First Love'))
  assert.deepEqual(qerr, []); await old.close()
  console.log('ok: all checks passed')
} catch (e) {
  await p.screenshot({ path: out + '/_fail.png' }); console.error(e); console.error(errors); process.exitCode = 1
} finally { await b.close(); await server.close() }
