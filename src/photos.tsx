/* 写真やスクショを足す・見る。画像は端末の中（IndexedDB）だけに保存し、どこにも送らない。
   足し方は３通り：ファイルを選ぶ、ドラッグして置く、コピーしたスクショを貼り付ける（Ctrl/⌘+V）。 */
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { db, DRAFT, today, type Photo } from './db'
import { useNav } from './nav'

const MAX = 1600 // 長い辺の上限（px）。スクショの文字が読める大きさを残しつつ、端末の容量を節約する
async function shrink(file: Blob): Promise<{ blob: Blob; w: number; h: number }> {
  try {
    const bmp = await createImageBitmap(file)
    const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k)
    if (k === 1 && file.size < 900_000) return { blob: file, w, h }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
    const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/jpeg', 0.86))
    return { blob: blob ?? file, w, h }
  } catch { return { blob: file, w: 0, h: 0 } }
}
/** 画像を書きかけの記録に足し、保存した番号を返す */
export async function addPhotos(files: Iterable<File>) {
  const ids: number[] = []
  for (const f of files) {
    if (!f.type.startsWith('image/')) continue
    const { blob, w, h } = await shrink(f)
    ids.push((await db.photos.add({ itemId: DRAFT, blob, w, h, created: today() } as never)) as number)
  }
  return ids
}
/** 引きずっているものが画像になりそうか（ファイル、またはほかのページの画像） */
export const dragHasImage = (e: DragEvent) => { const t = [...(e.dataTransfer?.types ?? [])]; return t.includes('Files') || t.includes('text/uri-list') }
/** 置かれたものから画像を取り出す。ファイルがなければ、ほかのページから引きずった画像の場所を読みにいく。
    相手のサイトが読み出しを許していない時は空を返す（その時はコピーして貼り付けてもらう） */
export async function imagesFromDrop(dt: DataTransfer | null): Promise<File[]> {
  if (!dt) return []
  const files = [...dt.files].filter(f => f.type.startsWith('image/'))
  if (files.length) return files
  const html = dt.getData('text/html'), src = html ? new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.src : ''
  const url = src || dt.getData('text/uri-list').split('\n').find(l => l && !l.startsWith('#'))?.trim() || ''
  if (!/^(https:|data:image\/)/.test(url)) return []
  try {
    const blob = await (await fetch(url, { referrerPolicy: 'no-referrer' })).blob()
    return blob.type.startsWith('image/') ? [new File([blob], 'image', { type: blob.type })] : []
  } catch { return [] }
}
/** コピーしてある画像を読む（ボタンから）。読めない端末では null、画像がなければ空を返す */
export async function imagesFromClipboard(): Promise<File[] | null> {
  if (!navigator.clipboard?.read) return null
  try {
    const out: File[] = []
    for (const it of await navigator.clipboard.read()) {
      const type = it.types.find(t => t.startsWith('image/'))
      if (type) out.push(new File([await it.getType(type)], 'image', { type }))
    }
    return out
  } catch { return null }
}
/** 番号の順に、表示用のURLを返す。画面を離れたらURLを片づける */
export function usePhotoUrls(ids: number[]) {
  const key = ids.join(',')
  const rows = useLiveQuery(() => db.photos.bulkGet(ids), [key])
  const urls = useMemo(() => (rows ?? []).map(r => (r ? { id: r.id, url: URL.createObjectURL(r.blob) } : null)).filter(Boolean) as { id: number; url: string }[], [rows])
  useEffect(() => () => urls.forEach(u => URL.revokeObjectURL(u.url)), [urls])
  return urls
}
/** すべての写真を、経験ごとにまとめる（一覧で小さな写真を出すため） */
export function usePhotoIndex() {
  const rows = useLiveQuery(() => db.photos.toArray(), [])
  const index = useMemo(() => {
    const m = new Map<number, Photo[]>()
    for (const r of rows ?? []) m.set(r.itemId, [...(m.get(r.itemId) ?? []), r])
    return m
  }, [rows])
  return rows ? index : undefined
}
export function Thumb({ photo, className = '' }: { photo: Photo; className?: string }) {
  const url = useMemo(() => URL.createObjectURL(photo.blob), [photo])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return <img src={url} alt="" className={'object-cover ' + className} loading="lazy" draggable={false} />
}

/** 記録の画面で使う、写真を足す部品（これだけで完結する。置き場所は .rec の中ならどこでもよい）。
    足し方は４通り：選ぶ／画面のどこにでも置く／貼り付ける（ボタンか ⌘V）／Google で探してコピーして貼り付ける。
    ids は書きかけの写真の番号、query は Google で探す時の言葉（タイトル）。 */
export function PhotoPicker({ ids, onChange, query = '' }: { ids: number[]; onChange: (ids: number[]) => void; query?: string }) {
  const { toast } = useNav()
  const urls = usePhotoUrls(ids)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [sought, setSought] = useState(false)
  const live = useRef({ ids, onChange, toast }); live.current = { ids, onChange, toast }
  const add = async (files: Iterable<File>) => { setBusy(true); try { const got = await addPhotos(files); if (got.length) live.current.onChange([...live.current.ids, ...got]) } finally { setBusy(false) } }
  const addRef = useRef(add); addRef.current = add
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter(f => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); addRef.current(files) }
    }
    /* 画面のどこに置いても受け取る。この画面の中から引きずったものは相手にしない */
    let depth = 0, own = false
    const start = () => { own = true }, end = () => { own = false }
    const enter = (e: DragEvent) => { if (!own && dragHasImage(e)) { depth++; setOver(true) } }
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setOver(false) }
    const dragover = (e: DragEvent) => { if (!own && dragHasImage(e)) e.preventDefault() }
    const drop = async (e: DragEvent) => {
      if (own || !dragHasImage(e)) return
      e.preventDefault(); depth = 0; setOver(false)
      const files = await imagesFromDrop(e.dataTransfer)
      if (files.length) addRef.current(files); else live.current.toast('この画像は置けませんでした。画像をコピーして「貼り付ける」を押してください')
    }
    document.addEventListener('paste', paste); addEventListener('dragstart', start); addEventListener('dragend', end); addEventListener('dragenter', enter); addEventListener('dragleave', leave); addEventListener('dragover', dragover); addEventListener('drop', drop)
    return () => { document.removeEventListener('paste', paste); removeEventListener('dragstart', start); removeEventListener('dragend', end); removeEventListener('dragenter', enter); removeEventListener('dragleave', leave); removeEventListener('dragover', dragover); removeEventListener('drop', drop) }
  }, [])
  const pasteNow = async () => {
    const files = await imagesFromClipboard()
    if (files === null) return toast('⌘V（Windows は Ctrl+V）で貼り付けてください')
    if (!files.length) return toast('コピーした画像が見つかりません。画像をコピーしてから押してください')
    add(files)
  }
  /* Google の画像検索を、となりに並ぶ小さな窓で開く。探した画像はコピーして、ここへ貼り付けてもらう */
  const seek = () => {
    const q = query.trim(), w = Math.min(640, screen.availWidth / 2)
    open(q ? 'https://www.google.com/search?udm=2&q=' + encodeURIComponent(q) : 'https://www.google.com/imghp', 'lifetape-image-search', `popup,width=${w},height=${screen.availHeight},left=${screen.availWidth - w},top=0`)
    setSought(true)
  }
  return (
    <div className="photos">
      {over ? <div className="dropveil" aria-hidden="true"><b>ここに置くと、この経験に写真が追加されます</b></div> : null}
      <AnimatePresence initial={false}>
        {urls.map(u => (
          <motion.div key={u.id} layout initial={{ opacity: 0, scale: 1.18 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="pthumb">
            <img src={u.url} alt="" draggable={false} />
            <button type="button" aria-label="この写真を外す" onClick={() => onChange(ids.filter(i => i !== u.id))}>×</button>
          </motion.div>
        ))}
      </AnimatePresence>
      <button type="button" className="addp" onClick={() => input.current?.click()} aria-label="写真・スクショを選ぶ"><b>{busy ? '…' : '＋'}</b><span>選ぶ</span></button>
      <div className="pways">
        <span className="pbtns">
          <button type="button" className="pway" onClick={pasteNow}>貼り付ける</button>
          <button type="button" className="pway" onClick={seek}>Googleで画像を探す<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5h11v11M19 5L6 18" /></svg></button>
        </span>
        <span className="hint">{sought ? '探した画像を右クリックして「画像をコピー」し、ここで「貼り付ける」を押してください。' : '写真はこの画面のどこに置いても追加できます。コピーした画像は「貼り付ける」か ⌘V で。（任意）'}</span>
      </div>
      <input ref={input} id="photofile" type="file" accept="image/*" multiple hidden onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) add(fs) }} />
    </div>
  )
}

/** 経験の詳細で使う：写真の並び。押すと大きく見られる */
export function Gallery({ itemId }: { itemId: number }) {
  const ids = useLiveQuery(() => db.photos.where('itemId').equals(itemId).primaryKeys(), [itemId]) as number[] | undefined
  const urls = usePhotoUrls(ids ?? [])
  const [open, setOpen] = useState<number | null>(null)
  useEffect(() => {
    if (open === null) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen(o => (o === null ? o : (o + 1) % urls.length))
      if (e.key === 'ArrowLeft') setOpen(o => (o === null ? o : (o - 1 + urls.length) % urls.length))
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, urls.length])
  if (!urls.length) return null
  return (
    <>
      <div className="gallery -mx-[22px] mt-4 flex snap-x gap-2.5 overflow-x-auto px-[22px] pb-1 [scrollbar-width:none] min-[900px]:mx-0 min-[900px]:flex-wrap min-[900px]:px-0">
        {urls.map((u, i) => (
          <motion.button key={u.id} type="button" layoutId={'ph-' + u.id} aria-label={'写真 ' + (i + 1) + ' を大きく見る'} onClick={() => setOpen(i)}
            className="h-44 flex-none snap-start overflow-hidden rounded-2xl bg-black/10 shadow-[0_14px_28px_-16px_rgb(0_0_0/.5)] min-[900px]:h-56 cursor-zoom-in">
            <img src={u.url} alt="" className="h-full w-auto max-w-none object-cover" />
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {open !== null && urls[open] ? (
          <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} role="dialog" aria-label="写真を大きく表示">
            <motion.img layoutId={'ph-' + urls[open].id} src={urls[open].url} alt="" />
            <button type="button" className="close" aria-label="閉じる">×</button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
