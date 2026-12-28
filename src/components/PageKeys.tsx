import { useEffect } from 'react'
import { useLang } from '../i18n'
import { pageKey } from '../lib/route'
import type { ChapterId } from '../lib/route'

const TEXT = {
  en: 'Keyboard: ← / → chapter · H overview · L language · Esc leaves a slider, so ← / → change the chapter again',
  ja: 'キーボード: ← / → 章の移動 · H 一覧 · L 言語 · Esc スライダーの操作を終える（← / → は章の移動に戻る）',
}

// The page-wide keys and the line that names them. A form control with the focus (a slider) keeps its own keys;
// Escape takes the focus away from it.
export function PageKeys({ open, switchLang }: { open: ChapterId | null; switchLang: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const el = e.target instanceof HTMLElement ? e.target : null
      if (el?.closest('input, select, textarea, [contenteditable="true"]')) {
        if (e.key === 'Escape') el.blur()
        return
      }
      const to = pageKey(e.key, open)
      if (to === 'lang') switchLang()
      else if (to) window.location.hash = to
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return <p className="page-keys">{TEXT[useLang()]}</p>
}
