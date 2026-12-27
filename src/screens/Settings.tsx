import { useEffect, useRef, useState } from 'react'
import { CUE, VERSION, WORDS } from '../config'
import { exportAll, importAll, setKV, today, useAxes, useItems, useSettings, wipeAll } from '../db'
import { useNav } from '../nav'
import { Btn, Head, Sub, Title } from '../ui'

const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** ホーム画面に追加していない時だけ出す案内。iPhoneのSafariは、7日使わないサイトの記録を消すことがあるため */
export function InstallHint() {
  if (standalone()) return null
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  /* PC（幅の広い画面）には、ホーム画面への追加ではなく、記録を残すための3つの約束を出す */
  if (!ios && matchMedia('(min-width: 900px)').matches) return (
    <div className="hint glass mt-5 p-4" role="note">
      <b className="block">記録を残すために</b>
      <p className="t-sub mt-1">毎回、同じブラウザで開いてください。シークレット（プライベート）の窓では記録が残りません。ときどき、設定の「記録の控えを書き出す」で控えを取っておくと安心です。</p>
    </div>
  )
  return (
    <div className="hint glass mt-5 p-4" role="note">
      <b className="block">最初に、ホーム画面に追加してください</b>
      <p className="t-sub mt-1">
        {ios ? '画面下の共有ボタン（□に↑）を押し、「ホーム画面に追加」を選びます。' : 'ブラウザのメニュー（︙）から「ホーム画面に追加」または「アプリをインストール」を選びます。'}
        追加したアイコンから開くと、記録が端末に残り続けます。記録は、追加した後に始めてください。
      </p>
    </div>
  )
}

export default function Settings() {
  const { toast } = useNav()
  const st = useSettings(), items = useItems(), axes = useAxes()
  const [birth, setBirth] = useState<string | null>(null)
  const [kept, setKept] = useState<boolean | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const [last, setLast] = useState<string | null>(() => { try { return localStorage.getItem('lifetape-backup-day') } catch { return null } })
  useEffect(() => { navigator.storage?.persisted?.().then(setKept).catch(() => {}) }, [])
  if (!st || !items || !axes) return null
  const saveBirth = async () => {
    const v = birth ?? String(st.birth ?? ''), b = +v
    if (v && !(b >= 1920 && b <= 2020)) return toast('西暦４けたで入れてください')
    await setKV('settings', { ...st, birth: b || null }); toast('保存しました')
  }
  const backup = async () => {
    const blob = new Blob([await exportAll()], { type: 'application/json' })
    /* いつもファイルとして保存する（共有の窓は出さない。PCでは保存先が見つけにくいため）。名前に日付を入れ、最後に書き出した日を覚えておく */
    const url = URL.createObjectURL(blob), el = document.createElement('a')
    el.href = url; el.download = 'lifetape-backup-' + today() + '.json'; document.body.appendChild(el); el.click(); el.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    try { localStorage.setItem('lifetape-backup-day', today()) } catch { /* 覚えられなくても書き出しは済んでいる */ }
    setLast(today()); toast('控えを保存しました。ダウンロードのフォルダに入っています')
  }
  const restore = async (f?: File) => {
    if (!f) return
    if (!confirm('今の記録を、控えの内容に置き換えますか？今の記録は消えます。')) return
    try { await importAll(await f.text()); toast('控えから戻しました') } catch { toast('この控えは読み込めませんでした') }
  }
  return (
    <>
      <Title>設定</Title>
      <label className="field">生まれた年（任意）
        <input id="birth" className="input" type="number" inputMode="numeric" min={1920} max={2020} value={birth ?? st.birth ?? ''} onChange={e => setBirth(e.target.value)} />
      </label>
      <Btn kind="line" onClick={saveBirth}>生まれた年を保存する</Btn>
      <InstallHint />
      <Head>記録の扱い</Head>
      <Sub>記録（経験 {items.length} 件、{WORDS.axis} {axes.length} 件）は、この端末だけに保存されます。評価や分析のための送信はありません。</Sub>
      {CUE === 'music' ? <Sub>曲を探す時は、探すために打った言葉が Apple に送られます。試聴する時は、Apple Music の枠を読み込むため Apple に接続します。経験に書いた内容や写真は送られません。</Sub> : null}
      <Sub>家族などと共用の端末では、ほかの人が記録を読める場合があります。</Sub>
      {kept !== null ? <Sub>{kept ? '端末が記録を保ち続ける設定になっています。' : '端末の判断で記録が消えることがあります。' + (matchMedia('(min-width: 900px)').matches ? '控えを書き出しておくと安心です。' : 'ホーム画面に追加して開くと、消えにくくなります。')}</Sub> : null}
      <Head>控え</Head>
      <Sub>記録をファイルに書き出して、自分で保管できます。機種を変える時や、万一に備える時に使います。</Sub>
      <Sub>{last ? '最後に書き出した日：' + last : 'まだ一度も書き出していません。'}</Sub>
      <Btn kind="line" onClick={backup}>記録の控えを書き出す</Btn>
      <Btn kind="line" onClick={() => file.current?.click()}>控えから戻す</Btn>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { restore(e.target.files?.[0]); e.target.value = '' }} />
      <div className="dangerzone">
        <Btn kind="danger" onClick={async () => {
          if (!confirm('この端末にある記録をすべて消しますか？元に戻せません。')) return
          await wipeAll(); location.reload()
        }}>すべての記録を消す</Btn>
      </div>
      <p className="t-cap mt-8">{VERSION}</p>
    </>
  )
}
