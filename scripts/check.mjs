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
const p = await ctx.newPage(), errors = []
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
p.on('dialog', d => d.accept()); p.setDefaultTimeout(5000)
const shot = async n => { await settle(); await p.waitForTimeout(450); await p.screenshot({ path: out + '/' + n + '.png' }) }
const settle = () => p.waitForFunction(() => document.querySelectorAll('main.page').length === 1, null, { timeout: 4000 })
const tap = async t => { await settle(); await p.getByRole('button', { name: t }).last().tap(); await p.waitForTimeout(60); await settle() }
const items = () => p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('items').objectStore('items').getAll(); q.onsuccess = () => res(q.result) } }))
try {
  await p.goto(url); await p.waitForSelector('#birth'); await shot('01-start')
  await p.fill('#birth', '1968'); await tap('はじめる'); await p.waitForSelector('.lead'); await settle(); await p.waitForTimeout(2200); await shot('01a-lead'); for (let k = 0; k < 3; k++) { await p.locator('.lead').tap(); await p.waitForTimeout(500) }; await p.waitForSelector('.opt'); await p.waitForTimeout(700); await shot('01b-intro')
  await tap('得意でなくても、楽な方がいい'); await p.waitForSelector('text=2 / 10'); await p.waitForTimeout(500); await tap('どちらとも言えない'); await p.waitForSelector('text=3 / 10'); await p.waitForTimeout(500); await tap('あとで続ける'); await p.waitForSelector('.home'); await shot('02-home-empty')
  // 音楽から
  await p.waitForSelector('.today'); await shot('03b-home-empty'); await tap('年代を選ぶ'); await p.waitForSelector('.home', { state: 'detached' }); await shot('03c-cue'); await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap()
  await p.getByRole('navigation').getByRole('button', { name: '音楽' }).tap(); await tap('音楽から思い出す'); await p.waitForSelector('.track')
  assert.equal(await p.locator('.chip[aria-pressed=true]').innerText().then(t => t.includes('1985')), true)
  await p.locator('.track').nth(2).tap(); await shot('03-music')
  await tap('この音楽で思い出したことを書く'); await p.waitForSelector('.rec')
  assert.equal(await p.locator('.yearchip[aria-pressed=true]').getAttribute('aria-label'), '1987年')
  await tap('1987年'); await tap('保存して閉じる'); assert(await p.locator('#title').isVisible(), 'saved without year'); assert.equal((await items()).length, 0); await tap('1987年')
  await p.fill('#title', 'バンドを組んでコンテストに出た'); await shot('04-record'); await tap('次へ'); await tap('プライベート')
  assert.equal(await p.locator('.tag[aria-pressed=true]', { hasText: 'Get Wild' }).count(), 1)
  await tap('次へ'); await p.waitForSelector('.starrow'); await tap('★はあとでつける')
  await p.locator('summary').tap(); await p.fill('#good', '仲間と毎晩練習した時間が楽しかった。\n自分で曲を作れた。')
  await p.waitForTimeout(700); await p.reload(); await tap('続きを書く')
  assert.equal(await p.inputValue('#good'), '仲間と毎晩練習した時間が楽しかった。\n自分で曲を作れた。', 'draft lost on reload')
  await tap('保存する'); await p.waitForSelector('.recdone'); await shot('04c-saved'); await tap('この経験を見る'); await p.waitForSelector('text=1 曲目'); await p.waitForTimeout(1500); await shot('05-detail')
  let xs = await items()
  assert.equal(xs[0].song.sid, '5CwhBU7eqQgkOVMnRNuzzT'); assert.equal(xs[0].field, 1)
  await tap('を試聴する'); assert((await p.locator('iframe').getAttribute('src')).startsWith('https://open.spotify.com/embed/track/5CwhBU7eqQgkOVMnRNuzzT'))
  // 経験から
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await p.waitForSelector('.today'); await tap('聴いて思い出す'); await p.waitForSelector('.autoplayer iframe', { timeout: 8000 }); assert((await p.locator('.autoplayer iframe').getAttribute('src')).includes('5CwhBU7eqQgkOVMnRNuzzT')); await p.waitForSelector('text=音が出ない時は'); assert(await p.locator('text=この曲を添えた経験').isVisible()); await shot('05c-home-music')
  await tap('この曲で思い出した経験を足す'); await p.waitForSelector('.rec'); await tap('1980年代'); await tap('1988年'); await tap('次へ'); assert.equal(await p.locator('.tag[aria-pressed=true]', { hasText: 'Get Wild' }).count(), 1); await tap('書きかけを消す'); await p.waitForSelector('.today')
  await p.setInputFiles('#homefile', ['src/assets/cover-1980.jpg']); await p.waitForSelector('.rec'); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 1); await p.getByRole('button', { name: 'この写真を外す' }).first().tap(); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 0)
  await tap('1990年代'); await tap('1998年'); await p.fill('#title', '独立して店を開いた')
  // 写真を2枚足し、1枚外して、もう一度足す。気持ちをタップで選ぶ
  await p.setInputFiles('#photofile', ['src/assets/cover-1990.jpg', 'src/assets/cover-2000.jpg']); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 2)
  await p.getByRole('button', { name: 'この写真を外す' }).first().tap(); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 1)
  await p.setInputFiles('#photofile', ['src/assets/cover-1970.jpg']); await p.waitForFunction(() => document.querySelectorAll('.pthumb').length === 2)
  await shot('04a-record-1'); await tap('次へ'); await tap('仕事'); await tap('ほかの曲を書く'); await p.fill('#slink', 'https://example.com/x'); await tap('保存して閉じる'); assert(await p.locator('#slink').isVisible(), 'bad link accepted'); await p.fill('#slink', '')
  await p.getByRole('button', { name: 'うれしい' }).tap(); await p.getByRole('button', { name: 'しんどい' }).tap(); await tap('次へ'); await p.getByRole('button', { name: '体の楽さ ★5' }).tap(); await p.getByRole('button', { name: '自分で決める ★4' }).tap(); await p.getByRole('group', { name: 'お金' }).getByRole('button', { name: '当てはまらない' }).tap(); await shot('04b-record-stars'); await tap('次へ'); await p.getByRole('button', { name: '自分で選んだ' }).tap(); await p.getByRole('button', { name: '大勢で' }).tap(); await p.getByRole('button', { name: '少人数で' }).tap(); await tap('＋ 言葉を足す'); await p.fill('#tag-worked', '技術的な理解力'); await p.getByRole('button', { name: '足す', exact: true }).tap(); await shot('04b-record-photos')
  await p.locator('summary').tap()
  await p.fill('#good', '自分で決めて動けた。常連さんができた。'); await p.fill('#hard', '休みがなく、体がもたなかった。お金の不安が大きかった。')
  await tap('保存する'); await p.waitForSelector('.recdone'); await tap('続きを入れる'); await p.waitForSelector('.starrow'); await p.getByRole('button', { name: 'うまくいった ★3' }).tap(); await tap('保存して閉じる'); await p.waitForSelector('.recdone'); await tap('この経験を見る'); await p.waitForSelector('text=1 曲目')
  xs = await items(); assert.equal(xs.length, 2); assert.deepEqual(xs[1].feelings, ['joy', 'tough']); assert.deepEqual(xs[1].aspects, { trigger: ['自分で選んだ'], people: ['少人数で'], worked: ['技術的な理解力'] }); assert.deepEqual(xs[1].scales, { body_ease: 5, autonomy: 4, cost_ease: 0, result: 3 })
  const ph = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result.map(x => x.itemId)) } }))
  assert.deepEqual(ph, [2, 2], 'photos not tied to the saved item: ' + ph)
  await p.waitForSelector('.gallery'); await p.waitForTimeout(1500); await shot('05b-detail-photos')
  // 見返す
  await p.getByRole('navigation').getByRole('button', { name: '経験', exact: true }).tap(); await p.waitForSelector('.alb'); await shot('06-shelf')
  await p.locator('.alb', { hasText: '1990年代' }).tap(); await p.waitForSelector('.item'); await shot('07-disc')
  await p.locator('.alb', { hasText: '1980年代' }).tap(); await p.waitForSelector('.item'); await settle()
  assert.equal(await p.locator('.pickbar').count(), 0)
  await tap('２つを比べる'); await p.waitForSelector('.choice'); await p.locator('.choice .open').nth(0).tap(); await p.locator('.choice .open').nth(1).tap(); await p.waitForSelector('.pickbar'); await shot('08-picked')
  await tap('並べて比べる'); await p.waitForSelector('#common'); await p.waitForSelector('.scalecompare'); await shot('09-compare')
  await p.fill('#common', '自分で決めて、仲間や常連さんと一緒に作っている時に力が出る。'); await p.waitForTimeout(700)
  await tap('自分の基準として残す'); await p.waitForSelector('.words'); await shot('10-axis')
  await p.fill('#next', '一人で抱えず、手伝ってくれる人を先に見つける'); await tap('「次にやるなら」を残す')
  await p.locator('#revise summary').tap(); await p.fill('#body', '自分で決めて、人と一緒に作っている時に力が出る。'); await tap('前の言葉も残して直す')
  await p.waitForSelector('text=言葉の変化')
  await tap('人に話してみる'); await p.waitForSelector('#sheet'); await shot('11-share')
  await p.getByRole('navigation').getByRole('button', { name: '基準' }).tap(); await p.waitForSelector('.paper'); await shot('12-axes')
  await p.getByRole('navigation').getByRole('button', { name: '設定' }).tap(); await p.waitForSelector('text=控え'); await shot('13-settings')
  const [dl] = await Promise.all([p.waitForEvent('download'), tap('記録の控えを書き出す')])
  const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); assert.equal(data.items.length, 2); assert.equal(data.photos.length, 2); assert(data.photos[0].blob.startsWith('data:image/')); assert.equal(data.axes[0].versions.length, 2)
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await shot('14-home')
  // 再読み込みしても残る／オフラインでも開く
  await p.waitForTimeout(1500); await ctx.setOffline(true); await p.reload(); await p.waitForSelector('.home'); xs = await items(); assert.equal(xs.length, 2); await ctx.setOffline(false)
  // 最初の10問：途中から再開して、答えを記録と並べて見る
  await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await tap('最初の10問'); await p.waitForSelector('text=3 / 10'); await settle()
  for (const o of ['小さくても、早く形になる方がいい', 'お金をかけず、小さく始めたい', 'そこそこでも、気楽な方がいい', '体がきつい時', '自分で選んだこと', '少人数で', 'ある', '自分で決められた時']) { await tap(o); await p.waitForTimeout(700) }
  await p.waitForSelector('.answers'); await shot('14b-answers')
  assert.deepEqual(JSON.parse(await p.locator('.radar').getAttribute('data-self')), { body_ease: 5, mind_ease: 4, speed: 4, cost_ease: 4, autonomy: 5, skill: 2, result: 2, overall: 4 })
  const intro = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('lifetape'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('intro'); q.onsuccess = () => res(q.result.value) } }))
  assert.deepEqual(intro, { q1: 1, q2: -1, q3: 0, q4: 1, q5: 1, q6: 0, q7: 0, q8: 1, q9: 0, q10: 1 })
  // 音楽のタブ
  await p.getByRole('navigation').getByRole('button', { name: '音楽' }).tap(); await p.waitForSelector('.musicgroup'); assert.equal(await p.getByRole('tab').count(), 1); await shot('15-music-tab')
  // PCの幅
  await p.setViewportSize({ width: 1280, height: 800 })
  await shot('pc-0-music'); await p.getByRole('navigation').getByRole('button', { name: '経験', exact: true }).tap(); await shot('pc-1-shelf')
  await p.locator('.alb', { hasText: '1990年代' }).tap(); await p.waitForSelector('.item'); await p.waitForTimeout(1600); await shot('pc-2-disc')
  await p.locator('.item .open').first().tap(); await p.waitForSelector('.detail-deck'); await p.waitForTimeout(2600); await shot('pc-3a-detail-playing'); await p.waitForFunction(() => !document.querySelector('.detail-deck'), null, { timeout: 6000 }); await p.waitForTimeout(600); await shot('pc-3-detail')
  await tap('書き足す・直す'); await p.waitForSelector('.rec'); await shot('pc-4-record'); await tap('次へ'); await shot('pc-4b-record'); await tap('次へ'); await p.waitForSelector('.starrow'); await shot('pc-4c-record'); await tap('次へ'); await shot('pc-4d-record')
  await tap('直さずに戻る'); await p.getByRole('navigation').getByRole('button', { name: 'ホーム' }).tap(); await shot('pc-5-home'); await tap('聴いて思い出す'); await p.waitForSelector('text=音が出ない時は'); await shot('pc-5b-home-open'); await tap('閉じる')
  await p.getByRole('navigation').getByRole('button', { name: '分析' }).tap(); await p.waitForSelector('.radar'); await shot('pc-5b-radar'); assert((await p.locator('.countbox li').first().innerText()).includes('2 件')); await p.locator('.countbox').scrollIntoViewIfNeeded(); await shot('pc-5c-counts'); await tap('答え直す'); await p.waitForSelector('.intro'); await p.waitForTimeout(700); await shot('pc-6-intro'); await tap('得意でなくても、楽な方がいい'); await p.waitForTimeout(700); await tap('どちらとも言えない'); await p.waitForTimeout(700); for (const o of ['小さくても、早く形になる方がいい', 'お金をかけず、小さく始めたい', 'そこそこでも、気楽な方がいい', '体がきつい時', '自分で選んだこと']) { await tap(o); await p.waitForTimeout(700) }; await shot('pc-7-intro8'); await tap('あとで続ける')
  assert.deepEqual(errors.filter(e => !/spotify|ERR_INTERNET_DISCONNECTED|Failed to load resource/i.test(e)), [])
  console.log('ok: all checks passed')
} catch (e) {
  await p.screenshot({ path: out + '/_fail.png' }); console.error(e); console.error(errors); process.exitCode = 1
} finally { await b.close(); await server.close() }
