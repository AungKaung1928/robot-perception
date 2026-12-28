import { chapterKind } from '../content/pipeline'
import { useLang } from '../i18n'
import { CHAPTER_IDS, neighbours } from '../lib/route'
import type { ChapterId } from '../lib/route'
import { Thumb } from './Thumb'

const TEXT = {
  en: { label: 'Chapter navigation', back: 'Back', next: 'Next', overview: 'Overview' },
  ja: { label: '章の移動', back: '前へ', next: '次へ', overview: '一覧' },
}

const hrefOf = (id: ChapterId | null) => (id ? `#/${id}` : '#/')

export function ChapterNav({ open, labels }: { open: ChapterId; labels: Record<ChapterId, string> }) {
  const t = TEXT[useLang()]
  const [prev, next] = neighbours(open)
  const name = (id: ChapterId | null) => (id ? `${CHAPTER_IDS.indexOf(id) + 1} ${labels[id]}` : t.overview)
  return (
    <nav className="ch-nav" aria-label={t.label}>
      <a id="ch-back" href={hrefOf(prev)} rel="prev" aria-keyshortcuts="ArrowLeft" className={prev ? `k-${chapterKind(prev)}` : undefined}>
        {prev && <Thumb id={prev} />}
        <span className="ch-nav-dir">← {t.back}</span>
        <span className="ch-nav-name">{name(prev)}</span>
      </a>
      <a id="ch-next" href={hrefOf(next)} rel="next" aria-keyshortcuts="ArrowRight" className={next ? `k-${chapterKind(next)}` : undefined}>
        {next && <Thumb id={next} />}
        <span className="ch-nav-dir">{t.next} →</span>
        <span className="ch-nav-name">{name(next)}</span>
      </a>
    </nav>
  )
}
