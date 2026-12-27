/* 自由に書けるメモ（真平 12/27 21:17「Gmailの文字入力をベースに」）。
   広い入力欄と、書式の操作の並び（元に戻す・やり直す／太字・斜体・下線／文字の大きさ・色／箇条書き・番号つき／リンク／書式を消す）。
   保存するのは、決めた書式だけを残した HTML。貼り付けは文字だけを受け取り、読み込んだ控えも表示の前に同じ掃除を通す。 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

const TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'DIV', 'P', 'UL', 'OL', 'LI', 'A', 'FONT', 'SPAN'])
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'HEAD', 'TITLE', 'META', 'LINK'])
const COLOR = /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i
/** 「標準」の色。保存の時に外し、明るい外観・暗い外観のどちらでも地の文字色に戻る */
const PLAIN = '#1d1d1f'
const link = (v: string | null) => (v && /^(https?:|mailto:)/i.test(v.trim()) ? v.trim() : '')
function clean(from: Node, to: Node, doc: Document) {
  for (const n of [...from.childNodes]) {
    if (n.nodeType === 3) { to.appendChild(doc.createTextNode(n.textContent ?? '')); continue }
    if (n.nodeType !== 1) continue
    const el = n as HTMLElement, tag = el.tagName.toUpperCase()
    if (DROP.has(tag)) continue
    if (!TAGS.has(tag)) { clean(el, to, doc); continue }
    const out = doc.createElement(tag.toLowerCase())
    if (tag === 'A') { const h = link(el.getAttribute('href')); if (!h) { clean(el, to, doc); continue } out.setAttribute('href', h); out.setAttribute('target', '_blank'); out.setAttribute('rel', 'noopener noreferrer') }
    if (tag === 'FONT') {
      const c = el.getAttribute('color'), s = el.getAttribute('size')
      if (c && COLOR.test(c) && c.toLowerCase() !== PLAIN) out.setAttribute('color', c)
      if (s && /^[1-7]$/.test(s)) out.setAttribute('size', s)
    }
    if (tag === 'SPAN') { const c = el.style?.color; if (c && COLOR.test(c)) out.style.color = c }
    clean(el, out, doc)
    to.appendChild(out)
  }
}
/** 決めた書式だけを残す。文字が1つもなければ空にする */
export function sanitizeMemo(html: string | undefined): string {
  if (!html) return ''
  const src = new DOMParser().parseFromString('<body>' + html, 'text/html'), doc = document.implementation.createHTMLDocument(''), box = doc.createElement('div')
  clean(src.body, box, doc)
  return (box.textContent ?? '').trim() ? box.innerHTML : ''
}
export function MemoView({ html }: { html?: string }) {
  const safe = sanitizeMemo(html)
  return safe ? <div className="memotext" dangerouslySetInnerHTML={{ __html: safe }} /> : null
}

const COLORS: [string, string][] = [['標準', PLAIN], ['赤', '#c9302c'], ['青', '#0071e3'], ['緑', '#2e8540'], ['灰', '#6e6e73']]
const SIZES: [string, string][] = [['小', '2'], ['標準', '3'], ['大', '5'], ['特大', '6']]
const Ic = ({ d, fill }: { d: string; fill?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

export function MemoInput({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<'size' | 'color' | null>(null), [empty, setEmpty] = useState(!value)
  /* 中身は最初に1度だけ入れる（打っている途中で入れ直すと、カーソルが飛ぶ） */
  useEffect(() => { if (box.current) { box.current.innerHTML = sanitizeMemo(value); try { document.execCommand('styleWithCSS', false, 'false') } catch { /* なくても動く */ } } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const sync = () => { const el = box.current; if (!el) return; setEmpty(!(el.textContent ?? '').trim()); onChange(sanitizeMemo(el.innerHTML)) }
  const run = (cmd: string, arg?: string) => { box.current?.focus(); document.execCommand(cmd, false, arg); setMenu(null); sync() }
  const addLink = () => {
    const url = link(prompt('リンク先のアドレス（https:// から）', 'https://'))
    if (url && url !== 'https://') run('createLink', url)
  }
  const T = ({ label, onClick, children, on }: { label: string; onClick: () => void; children: ReactNode; on?: boolean }) =>
    <button type="button" className="tool" aria-label={label} title={label} aria-pressed={on} onMouseDown={e => e.preventDefault()} onClick={onClick}>{children}</button>
  return (
    <div className="memobox">
      <div id="memo" ref={box} className="memotext edit" contentEditable role="textbox" aria-multiline="true" aria-label="メモ" data-empty={empty ? '' : undefined} data-placeholder="思い出したことを、自由に書いてください（任意）"
        onInput={sync} onBlur={sync}
        onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); sync() }} />
      <div className="tools" role="toolbar" aria-label="書式">
        <T label="元に戻す" onClick={() => run('undo')}><Ic d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></T>
        <T label="やり直す" onClick={() => run('redo')}><Ic d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></T>
        <i />
        <T label="太字" onClick={() => run('bold')}><b>B</b></T>
        <T label="斜体" onClick={() => run('italic')}><em>I</em></T>
        <T label="下線" onClick={() => run('underline')}><u>U</u></T>
        <i />
        <span className="pop">
          <T label="文字の大きさ" on={menu === 'size'} onClick={() => setMenu(menu === 'size' ? null : 'size')}><span className="tt">大<small>小</small></span></T>
          {menu === 'size' ? <span className="menu">{SIZES.map(([n, v]) => <button key={v} type="button" onMouseDown={e => e.preventDefault()} onClick={() => run('fontSize', v)} style={{ fontSize: ['', '', '13px', '17px', '', '24px', '30px'][+v] }}>{n}</button>)}</span> : null}
        </span>
        <span className="pop">
          <T label="文字の色" on={menu === 'color'} onClick={() => setMenu(menu === 'color' ? null : 'color')}><span className="tc">A</span></T>
          {menu === 'color' ? <span className="menu">{COLORS.map(([n, v]) => <button key={n} type="button" aria-label={n} title={n} onMouseDown={e => e.preventDefault()} onClick={() => run('foreColor', v)}><span className="sw" style={{ background: v === PLAIN ? 'var(--fg)' : v }} /></button>)}</span> : null}
        </span>
        <i />
        <T label="箇条書き" onClick={() => run('insertUnorderedList')}><Ic d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></T>
        <T label="番号つき" onClick={() => run('insertOrderedList')}><span className="tn">1.</span></T>
        <T label="リンク" onClick={addLink}><Ic d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" /></T>
        <i />
        <T label="書式を消す" onClick={() => { run('removeFormat'); run('unlink') }}><span className="tx">T<small>×</small></span></T>
      </div>
    </div>
  )
}
