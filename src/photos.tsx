/* 写真やスクショを足す・見る。画像は端末の中（IndexedDB）だけに保存し、どこにも送らない。
   足し方は３通り：ファイルを選ぶ、ドラッグして置く、コピーしたスクショを貼り付ける（Ctrl/⌘+V）。 */
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { db, DRAFT, today, type Photo } from './db'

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

/** 記録の画面で使う：写真を足す枠と、足した写真の並び */
export function PhotoPicker({ ids, onChange }: { ids: number[]; onChange: (ids: number[]) => void }) {
  const urls = usePhotoUrls(ids)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false)
  const live = useRef(ids); live.current = ids
  const add = async (files: Iterable<File>) => { setBusy(true); try { const got = await addPhotos(files); if (got.length) onChange([...live.current, ...got]) } finally { setBusy(false) } }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter(f => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); add(files) }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="field">写真・スクショ（任意）
      <small>その頃の写真、スクショ、紙の写真を撮ったものなど。何枚でも足せます。</small>
      <div className={'dropzone mt-2' + (over ? ' over' : '')}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]) }}>
        {urls.length ? (
          <div className="grid grid-cols-3 gap-2 min-[900px]:grid-cols-5">
            <AnimatePresence initial={false}>
              {urls.map(u => (
                <motion.div key={u.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="pthumb relative aspect-square overflow-hidden rounded-xl bg-black/10">
                  <img src={u.url} alt="" className="h-full w-full object-cover" />
                  <button type="button" aria-label="この写真を外す" className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/65 text-white" onClick={() => onChange(ids.filter(i => i !== u.id))}>×</button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : null}
        <button type="button" className="addphoto mt-2 flex min-h-[64px] w-full flex-col items-center justify-center gap-0.5 rounded-xl font-semibold" onClick={() => input.current?.click()}>
          <span>{busy ? '読み込んでいます…' : '＋ 写真・スクショを足す'}</span>
          <span className="t-cap font-normal">選ぶ ・ ここに置く ・ 貼り付ける（⌘V / Ctrl+V）</span>
        </button>
        <input ref={input} id="photofile" type="file" accept="image/*" multiple hidden onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) add(fs) }} />
      </div>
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
