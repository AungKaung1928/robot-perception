import { RayLab } from './RayLab'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { views, PIXEL_FALL_SOURCE, STEP_CHAPTER, STEP_KIND, STEP_TEXT, TABLE, facts } from '../content/pixelFall'
import type { Paint, Walkthrough } from '../content/pixelFall'
import { KIND_LABEL } from '../content/pipeline'
import { useLang } from '../i18n'
import { MotionStage } from './MotionStage'
import { LAST, STEPS, msAt, positionAt, robotCamera } from '../lib/pixelFall'
import { CHAPTER_IDS } from '../lib/route'
import type { ChapterId } from '../lib/route'
import './pixel-fall.css'

const TEXT = {
  en: {
    sub: 'from pixels to pose', intro: 'A robot’s camera gives only colours. Follow one picture through the network, down to millimetres on the table.', start: 'Start chapter 1',
    fig: 'Pixel Fall compares plain and patterned objects, then follows the selected picture to positions on the table', loading: 'Loading the picture…',
    play: 'Play', pause: 'Pause', again: 'Play again', next: 'Next step', restart: 'Back to step 1', scrub: 'Position in the animation', step: (i: number) => `Step ${i} of ${STEPS.length}`,
    picture: 'Picture', pictureN: (i: number) => `Picture ${i}`, paint: 'Paint', plain: 'Plain', painted: 'Patterned',
    network: 'network', truth: 'true position', nothing: 'no match: nothing there, or wrong shape class', grid: 'grid: 50 mm',
    still: 'This browser is drawing slowly, so each step appears as a still picture.',
    all: `All ${TABLE.pictures.toLocaleString('en')} rendered test pictures: ${TABLE.found.toLocaleString('en')} of ${TABLE.objects.toLocaleString('en')} objects found, median error ${TABLE.median.toFixed(2)} mm, ${TABLE.open.toFixed(2)} mm for objects in full view and ${TABLE.hidden.toFixed(2)} mm for objects at least 30 % hidden. With perfect boxes it is still ${TABLE.perfect.toFixed(2)} mm: the limit is the step from box to table, not the network.`,
    source: 'Data and method',
  },
  ja: {
    sub: '画素から姿勢まで', intro: 'ロボットのカメラが出すのは色だけです。1 枚の画像がネットワークを通り、テーブル上の位置 (mm) になるまでを追います。', start: '第 1 章から始める',
    fig: 'ピクセル・フォール。無地と模様ありの物体を比較し、選んだ画像からテーブル上の位置を求めます。', loading: '画像を読み込み中…',
    play: '再生', pause: '一時停止', again: 'もう一度再生', next: '次のステップ', restart: 'ステップ 1 に戻る', scrub: 'アニメーションの位置', step: (i: number) => `ステップ ${i} / ${STEPS.length}`,
    picture: '画像', pictureN: (i: number) => `画像 ${i}`, paint: '塗装', plain: '無地', painted: '模様あり',
    network: 'ネットワーク', truth: '本当の位置', nothing: '一致なし（物体がない、または形の種類が違う）', grid: 'マス目: 50 mm',
    still: 'このブラウザでは描画が遅いため、各ステップを静止画で表示します。',
    all: `レンダリングしたテスト画像 ${TABLE.pictures.toLocaleString('en')} 枚全体: 物体 ${TABLE.objects.toLocaleString('en')} 個中 ${TABLE.found.toLocaleString('en')} 個を検出、誤差の中央値は ${TABLE.median.toFixed(2)} mm、全体が見える物体で ${TABLE.open.toFixed(2)} mm、30 % 以上隠れた物体で ${TABLE.hidden.toFixed(2)} mm です。完全なボックスを使っても ${TABLE.perfect.toFixed(2)} mm なので、限界はネットワークではなく、ボックスからテーブルへの変換にあります。`,
    source: 'データと方法',
  },
}

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function PixelFall({ labels }: { labels: Record<ChapterId, string> }) {
  const lang = useLang()
  const T = TEXT[lang]
  const [d, setD] = useState<Walkthrough | null>(null)
  useEffect(() => {
    let live = true
    void import('../data/walkthrough.json').then((m) => live && setD(m.default as Walkthrough))
    return () => {
      live = false
    }
  }, [])
  const cam = useMemo(() => (d ? robotCamera(d.camera, d.size) : null), [d])
  const [view, setView] = useState(() => new URLSearchParams(location.search).get('view') === 'steps' ? 3 : 0)
  const [scene, setScene] = useState(0)
  const [paint, setPaint] = useState<Paint>('plain')

  // Playhead: 0 = first step, LAST = last. Reduced motion opens on the answer and jumps between steps.
  const [still] = useState(reduced)
  const [pos, setPos] = useState(still ? LAST : 0)
  const [playing, setPlaying] = useState(!still)
  const [glide, setGlide] = useState<number | null>(null)
  const now = useRef(pos) // the playhead between renders; only put() writes it, so a late render cannot pull it back
  const put = useCallback((p: number) => {
    now.current = p
    setPos(p)
  }, [])
  const [flat, setFlat] = useState(false)
  const slow = useRef(0)
  const ready = !!d && view === 3
  useEffect(() => {
    if (!ready || (!playing && glide === null)) return
    let last = performance.now()
    let ms = msAt(now.current)
    let id = 0
    const frame = (t: number) => {
      // On slow devices draw only whole steps after six consecutive slow frames.
      slow.current = t - last > 250 ? slow.current + 1 : 0
      if (slow.current >= 6) setFlat(true)
      const dt = Math.max(0, Math.min(100, t - last)) // a tab that was asleep continues where it stopped
      last = t
      let p: number
      if (glide !== null) {
        const left = glide - now.current
        const move = (dt / 1100) * Math.max(1, Math.abs(left)) // one step takes about a second, far steps go by faster
        p = Math.abs(left) <= move ? glide : now.current + Math.sign(left) * move
        if (p === glide) setGlide((g) => (g === glide ? null : g))
      } else {
        ms += dt
        p = positionAt(ms)
        if (p >= LAST) setPlaying(false)
      }
      put(p)
      if (p !== (glide ?? LAST)) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [ready, playing, glide, put])

  const go = useCallback((to: number) => {
    setPlaying(false)
    if (still) put(to)
    else setGlide(to)
  }, [still, put])
  const seek = (p: number) => {
    setPlaying(false)
    setGlide(null)
    put(still ? Math.round(p) : p)
  }
  const toggle = () => {
    setGlide(null)
    if (still) return put(pos >= LAST ? 0 : Math.floor(pos) + 1)
    if (!playing && pos >= LAST) put(0)
    setPlaying(!playing)
  }
  const at = Math.round(glide ?? pos)
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return // Alt + left is the browser's Back
    const from = glide ?? pos // while moving, count from the step it is moving to, so quick presses add up
    const [next, back] = [Math.min(LAST, Math.floor(from + 1e-6) + 1), Math.max(0, Math.ceil(from - 1e-6) - 1)]
    const to = { ArrowRight: next, ArrowUp: next, ArrowLeft: back, ArrowDown: back, Home: 0, End: LAST }[e.key]
    if (to === undefined) return
    e.preventDefault()
    go(to)
  }

  const s = d?.scenes[scene]
  const f = d && s ? facts(d, s, paint) : null
  const step = STEPS[at]
  const words = STEP_TEXT[lang][step]
  const chapter = STEP_CHAPTER(step, paint)
  return (
    <section className="fall" id="pixel-fall" aria-labelledby="home-title">
      <div className="fall-head">
        <h1 id="home-title">Robot Perception <small>{T.sub}</small></h1>
        <p>{T.intro}</p>
        <a id="home-start" className="start" href={`#/${CHAPTER_IDS[0]}`}>{T.start} →</a>
      </div>
      <div className="view-switch" role="group" aria-label={T.fig}>
        {views[lang].map((label,i) => <button key={i} id={`view-${i}`} aria-pressed={view===i} onClick={()=>setView(i)}>{label}</button>)}
      </div>
      <div className="fall-room" role="group" aria-label={views[lang][view]}>
        {view !== 3 ? (d && s && <RayLab key={view+'-'+scene} data={d} scene={s} view={view}/>) : <>
        <div className="fall-stage" data-step={step} data-pos={pos.toFixed(2)}>
          {d && cam && s ? <MotionStage d={d} s={s} paint={paint} cam={cam} pos={flat ? Math.round(pos) : pos} /> : <p className="fall-loading">{T.loading}</p>}
        </div>
        <div className={`fall-text k-${STEP_KIND[step]}`}>
          <p className="fall-count">{T.step(at + 1)} · {KIND_LABEL[STEP_KIND[step]][lang]}</p>
          <h2>{words.name}</h2>
          {f && (
            <>
              <p className="fall-value"><b className="num">{words.value(f)}</b> <span>{words.unit}</span></p>
              <p className="fall-say">{words.text(f, paint)}</p>
              {step === 'check' && (
                <ul className="fall-key">
                  <li className="net">{T.network}</li>
                  <li className="true">{T.truth}</li>
                  {f.peaks > f.right && <li className="none">{T.nothing}</li>}
                  <li className="grid">{T.grid}</li>
                </ul>
              )}
              {chapter && <a className="fall-more" href={`#/${chapter}`}>{CHAPTER_IDS.indexOf(chapter) + 1} · {labels[chapter]}</a>}
              {at === LAST && <a id="fall-start" className="start" href={`#/${CHAPTER_IDS[0]}`}>{T.start} →</a>}
            </>
          )}
        </div>
        <div className="fall-bar">
          <button id="fall-play" type="button" className="fall-play" onClick={toggle}>{still ? (pos >= LAST ? T.restart : T.next) : playing ? T.pause : pos >= LAST ? T.again : T.play}</button>
          <input id="fall-scrub" type="range" min={0} max={LAST} step={0.01} value={pos} aria-label={T.scrub} aria-valuetext={`${T.step(at + 1)}: ${words.name}`}
            onKeyDown={onKey} onChange={(e) => seek(Number(e.target.value))} />
          <ol className="fall-steps">
            {STEPS.map((id, i) => (
              <li key={id} className={`k-${STEP_KIND[id]}`}>
                <button id={`fall-${id}`} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${i + 1} ${STEP_TEXT[lang][id].name}`} onClick={() => go(i)}>
                  <span className="num">{i + 1}</span> <span className="wide">{STEP_TEXT[lang][id].name}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        </>}
        <div className="fall-pick">
          <div role="group" aria-label={T.picture} className="fall-sheet">
            <span className="fall-label">{T.picture}</span>
            {d?.scenes.map((x, i) => (
              <button key={x.val_index} id={`fall-scene-${i + 1}`} type="button" aria-label={T.pictureN(i + 1)} aria-pressed={i === scene} onClick={() => setScene(i)}>
                <img src={x[paint].image} alt="" width={56} height={56} />
              </button>
            ))}
          </div>
          {view === 3 && <div role="group" aria-label={T.paint} className="fall-paint">
            <span className="fall-label">{T.paint}</span>
            <span className="seg">
              {(['plain', 'painted'] as const).map((p) => (
                <button key={p} id={`fall-${p}`} type="button" aria-pressed={p === paint} onClick={() => setPaint(p)}>{T[p]}</button>
              ))}
            </span>
          </div>}
        </div>
      </div>
      {view === 3 && flat && <p className="fall-note">{T.still}</p>}
      <p className="fall-note">
        {T.all} <a href={`https://github.com/${PIXEL_FALL_SOURCE.repo}/blob/${PIXEL_FALL_SOURCE.commit}/${PIXEL_FALL_SOURCE.path}#from-box-to-table-position-measured-2026-12-23`}>{T.source}</a>
      </p>
    </section>
  )
}
