import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Found, Paint, SceneData, Walkthrough } from '../content/pixelFall'
import { comparisonAt, fallAt, towerHeight, PICTURE_AT, onPicture, onTable, ramp } from '../lib/pixelFall'
import type { Eye, V3 } from '../lib/pixelFall'
import { useLang } from '../i18n'

type Pt = [number, number]
type Props = { d: Walkthrough; s: SceneData; paint: Paint; cam: Eye; pos: number }
type Shot = { image: HTMLImageElement; scores: Uint8Array; found: Found[] }
type Context = CanvasRenderingContext2D
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const between = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const offset = ([x, y]: Pt, a: number, b: number): Pt => [x + a, y + b]
const layers = new WeakMap<HTMLImageElement, HTMLCanvasElement>()
const gold = '#ffcf7b'
const tau = Math.PI * 2
const ice = '#9ee9ff',
  cyan = '#5bf5d8',
  hot = '#ff8756',
  white = '#f6faff',
  dim = '#a5b7c6',
  ink = '#10161d'

export function MotionStage({ s, d, cam, pos, paint: selected }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const lang = useLang()
  const [shots, setShots] = useState<{ scene: SceneData; plain: Shot; painted: Shot }>()
  useEffect(() => {
    let live = true
    const load = async (p: Paint) => {
      const image = new Image()
      image.src = s[p].image
      await image.decode()
      return { image, scores: Uint8Array.from(atob(s[p].scores), (c) => c.charCodeAt(0)), found: s[p].found }
    }
    void Promise.all([load('plain'), load('painted')]).then(([plain, painted]) => {
      if (live) setShots({ scene: s, plain, painted })
    })
    return () => {
      live = false
    }
  }, [s])
  const [size, setSize] = useState<Pt>([0, 0])
  useLayoutEffect(() => {
    const el = ref.current!
    const update = () => setSize([el.clientWidth, el.clientHeight])
    update()
    const resize = new ResizeObserver(update)
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  useLayoutEffect(() => {
    const canvas = ref.current!,
      [w, h] = size,
      r = Math.min(2, window.devicePixelRatio || 1)
    if (!shots || shots.scene !== s || !w || !h) return
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r)
      canvas.height = Math.round(h * r)
    }
    const g = canvas.getContext('2d')
    if (!g) return
    g.setTransform(r, 0, 0, r, 0, 0)
    g.clearRect(0, 0, w, h)
    const bg = g.createRadialGradient(w * 0.48, h * 0.47, 1, w * 0.5, h * 0.5, Math.max(w, h) * 0.66)
    bg.addColorStop(0, '#203345')
    bg.addColorStop(1, '#131517')
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#b5daff20'
    for (let x = (w / 2) % 20; x < w; x += 20) for (let y = (h / 2) % 20; y < h; y += 20) g.fillRect(x, y, 1, 1)
    // Keep the chosen picture on screen while its counterpart enters from the other side.
    const split = comparisonAt(pos)
    const paints: Paint[] = split > 0 ? ['plain', 'painted'] : [selected]
    canvas.dataset.plainBoxes = canvas.dataset.paintedBoxes = '0'
    for (const paint of paints) {
      const active = paint === selected
      const width = active ? w * (1 - split / 2) : w / 2
      const x = active ? (paint === 'plain' ? 0 : w - width) : paint === 'plain' ? width * (split - 1) : w - width * split
      g.save()
      g.translate(x, 0)
      g.beginPath()
      g.rect(0, 0, width, h)
      g.clip()
      if (!active) g.globalAlpha = split
      const boxes = draw(g, width, h, { d, s, cam, pos, paint: selected }, shots[paint], paint, lang === 'ja', split)
      canvas.dataset[paint + 'Boxes'] = String(boxes)
      g.restore()
    }
  }, [d, s, cam, pos, selected, shots, size, lang])
  return (
    <div className="fall-view">
      <canvas className="fall-marks" aria-hidden="true" ref={ref} />
    </div>
  )
}

function draw(
  g: Context,
  w: number,
  h: number,
  { d, s, cam, pos: t, paint: selected }: Props,
  shot: Shot,
  paint: Paint,
  ja: boolean,
  split: number,
) {
  const { image, scores, found } = shot
  const pair = split > 0
  const active = paint === selected
  const twin = active ? split : 1
  const zoomIn = ramp(t, 0.27, 0.97) * (1 - ramp(t, 1, 1.46))
  const zoomOut = ramp(t, 6.06, 6.94)
  const focusAmount = active ? zoomIn + zoomOut : 0
  const trace = focusAmount > 0
  const n = d.size,
    stride = d.stride,
    grid = n / stride,
    z = d.plane_z_mm / 1000
  const worst = found.reduce((a, b) => ((a.error_mm ?? -1) > (b.error_mm ?? -1) ? a : b))
  const obj = s.objects[worst.object]
  const center = (f: Found): Pt => [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2]
  const cell = (f: Found): Pt => [(f.cell[0] + 0.5) * stride, (f.cell[1] + 0.5) * stride]
  const line = (points: Pt[], stroke: string, width = 1, fill?: string) => {
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    if (fill) {
      g.closePath()
      g.fillStyle = fill
      g.fill()
    }
    if (width) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke()
    }
  }
  const dot = ([x, y]: Pt, r: number, fill: string, stroke = '', width = 1) => {
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke()
    }
  }
  const alpha = (k: number, fn: () => void) => {
    if (k <= 0) return
    g.save()
    g.globalAlpha *= k
    fn()
    g.restore()
  }
  const label = (text: string, [x, y]: Pt, color = white, size = 12, align: CanvasTextAlign = 'center') => {
    g.font = '600 ' + size + 'px ui-monospace, "DejaVu Sans Mono", monospace'
    g.textAlign = align
    g.textBaseline = 'middle'
    g.lineWidth = 3
    g.lineJoin = 'round'
    g.strokeStyle = '#11191fd9'
    g.strokeText(text, x, y)
    g.fillStyle = color
    g.fillText(text, x, y)
  }
  const halo = (p: Pt, r: number, color: string) => {
    const grad = g.createRadialGradient(...p, 0, ...p, r)
    grad.addColorStop(0, color + '6a')
    grad.addColorStop(1, color + '00')
    g.fillStyle = grad
    g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2)
  }
  const brackets = (p: Pt, r: number, color: string, l = 9) => {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) line([offset(p, i * (r - l), j * r), offset(p, i * r, j * r), offset(p, i * r, j * (r - l))], color, 1.6)
  }

  const towers = ramp(t, 1, 1.94) * (1 - ramp(t, 3.02, 3.95))
  const peaks = ramp(t, 2.08, 2.96),
    boxes = ramp(t, 3.42, 4) * (1 - ramp(t, 4.85, 5.28))
  const side = ramp(t, 4.33, 5),
    above = ramp(t, 6, 7)
  const lift = 1 - ramp(t, 0, 1)
  const compact = w < 405,
    narrow = pair && w < 215
  const scale = Math.min(w * mix(0.87 + 0.01 * twin, 0.59, focusAmount), h * mix(0.81, 0.69, twin))
  const mid = w * mix(0.5, 0.34, focusAmount)
  const origin: Pt = [mid, h * 0.5 + scale * (0.1 * towers + 0.065 * lift)]
  const tilt = (0.44 + 0.075 * Math.cos(t * 3)) * towers + 0.34 * lift
  const turn = (0.55 - 0.14 * (t - 2)) * towers + 0.48 * lift
  const co = Math.cos(turn),
    si = Math.sin(turn)
  const unit = scale / n / (1 + (0.25 + 0.1 * focusAmount) * towers + 0.25 * lift)
  const source = (u: number, v: number, height = 0): Pt => {
    const x = (u - n / 2) * unit,
      y = (v - n / 2) * unit
    return offset(origin, co * x - si * y, (si * x + co * y) * (1 - tilt) - height * unit)
  }
  // Orthographic side view of the actual camera, image plane and horizontal plane.
  const reach = Math.min(w * mix(0.93, 0.62, focusAmount), h * mix(0.89, 0.71, twin))
  const sideSpan = Math.min(w * 0.92, h * 1.32)
  const world = ([x, y, a]: V3): Pt => {
    const k = sideSpan / 0.7
    const oblique: Pt = [mid + k * (0.63 * x + 0.7766 * (y + 0.1)), h * 0.5 + k * (0.475 * x - 0.385 * (y + 0.14) - 0.791 * (a - 0.155))]
    const overhead: Pt = [mid + (x * reach) / 0.405, h * 0.5 - (y * reach) / 0.405]
    return between(oblique, overhead, above)
  }
  const table = (xy: number[]) => world([xy[0] / 1000, xy[1] / 1000, z])
  const picture = (u: number, v: number): Pt => between(source(u, v), world(onPicture(cam, u, v)), side)
  const atRow = (u: number, v: number): Pt => between(picture(u, v), world(onTable(cam, u, v, z)), fallAt(t, v / n))
  const corners: Pt[] = [
    [0, 0],
    [n, 0],
    [n, n],
    [0, n],
  ]
  const plane = (height: number) => corners.map(([u, v]) => source(u, v, height))
  const paintImage = (a: Pt, b: Pt, c: Pt, y = 0, rows = n, target = g) => {
    target.save()
    target.transform((b[0] - a[0]) / n, (b[1] - a[1]) / n, (c[0] - a[0]) / rows, (c[1] - a[1]) / rows, ...a)
    target.drawImage(image, 0, y, n, rows, 0, 0, n, rows)
    target.restore()
  }
  const camera = world(cam.pos)
  const lens = ramp(t, 4.61, 5) * (1 - ramp(t, 6, 6.34))
  const xyGrid = () => {
    for (let i = -4; i <= 4; i++) {
      const v = i * 0.05,
        c = i === 0 ? '#c6e7ff80' : '#b4dafa44'
      line([world([v, -0.2, z]), world([v, 0.2, z])], c)
      line([world([-0.2, v, z]), world([0.2, v, z])], c)
    }
  }
  alpha(side, () => {
    const mat: Pt[] = [
      [-0.2, -0.2],
      [0.2, -0.2],
      [0.2, 0.2],
      [-0.2, 0.2],
    ]
    line(
      mat.map(([x, y]) => world([x, y, z])),
      '#8ccdd298',
      1,
      '#162e36',
    )
    xyGrid()
  })
  alpha(lens, () => {
    const pts = corners.map(([u, v]) => picture(u, v))
    pts.forEach((p, i) => line([camera, p, pts[(i + 1) % 4]], '#80dfff55', 1, '#5cb1ff16'))
  })

  // Image plate and the sampling lattice descend together.
  const lattice = ramp(t, 0, 0.95) * (1 - ramp(t, 3.12, 3.9))
  // The scan front leaves the sampled lattice behind it.
  const mesh = (height: number, color: string, step: number) => {
    for (let i = 0; i <= n; i += step) {
      line([source(i, 0, height), source(i, n, height)], color, i % 32 === 0 ? 1 : 0.55)
      line([source(0, i, height), source(n, i, height)], color, i % 32 === 0 ? 1 : 0.55)
    }
  }
  alpha(lift, () => {
    for (const dz of [-26, -13]) {
      line(plane(dz), ice, 1, '#33658388')
      mesh(dz, '#8fd4ff55', 16)
    }
    for (const [u, v] of corners) line([source(u, v, -26), source(u, v, 38)], '#9fe6fd88')
  })
  if (t <= 5) {
    alpha(1 - 0.62 * towers - 0.15 * side, () => paintImage(picture(0, 0), picture(n, 0), picture(0, n)))
    line(
      corners.map(([u, v]) => picture(u, v)),
      ice,
      1.1,
      '#67c8ff06',
    )
  } else {
    // A row is parallel to the camera's right axis. Project its endpoints independently.
    const layer = layers.get(image) ?? document.createElement('canvas')
    layers.set(image, layer)
    const ratio = g.getTransform().a
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (layer.width !== width || layer.height !== height) {
      layer.width = width
      layer.height = height
    }
    const surface = layer.getContext('2d')!
    surface.setTransform(ratio, 0, 0, ratio, 0, 0)
    surface.clearRect(0, 0, w, h)
    for (let v = 0; v < n; v++) {
      const a = atRow(0, v),
        b = atRow(n, v),
        next = atRow(0, v + 1)
      const c = between(a, next, 1.28)
      // Fade the far edge outside the working area. The flat plane extends past the table.
      const row = onTable(cam, n / 2, v, z)
      surface.globalAlpha = 1 - 0.94 * ramp(t, 5.35, 5.95) * ramp(row[1], 0.145, 0.32)
      paintImage(a, b, c, v, 1, surface)
    }
    alpha(0.85 - 0.48 * above, () => {
      const edges: Pt[] = [
        [-0.2, -0.2],
        [0.2, -0.2],
        [0.2, 0.2],
        [-0.2, 0.2],
      ]
      const boundary = edges.map(([x, y]) => world([x, y, z]))
      const clip = ramp(t, 5.68, 6.45)
      const box: Pt[] = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ]
      g.beginPath()
      boundary.forEach((v, i) => {
        const p = between(box[3 - i], v, clip)
        if (i) g.lineTo(...p)
        else g.moveTo(...p)
      })
      g.closePath()
      g.clip()
      g.drawImage(layer, 0, 0, w, h)
    })
    alpha(ramp(t, 5.5, 6), xyGrid)
  }
  alpha(lattice, () => mesh(0, towers > 0.6 ? '#98f1f855' : '#162c3ba8', stride))
  alpha(lift, () => {
    const height = lift * 38
    line(plane(height), '#9ae9ff', 1.1, '#6ceaff0d')
    mesh(height, '#cdffff44', stride * 2)
    for (const p of plane(height)) {
      halo(p, 11, ice)
      dot(p, 2.7, white)
    }
    const v = n * ramp(t, 0, 0.97)
    const a = source(0, v, height),
      b = source(n, v, height)
    const trail = Math.max(0, v - 30)
    const gradient = g.createLinearGradient(...source(n / 2, trail, height), ...source(n / 2, v, height))
    gradient.addColorStop(0, '#79f5ff00')
    gradient.addColorStop(1, '#7ff4ff55')
    g.beginPath()
    g.moveTo(...source(0, trail, height))
    g.lineTo(...source(n, trail, height))
    g.lineTo(...b)
    g.lineTo(...a)
    g.fillStyle = gradient
    g.fill()
    g.shadowBlur = 8
    g.shadowColor = ice
    line([a, b], '#caffff', 1.7)
  })
  // Scores and the threshold share one vertical scale.
  const height = 68
  const bars = (f: Found) => source(...cell(f), height * towerHeight(f.score, true, t, f.cell[0] / grid, f.cell[1] / grid))
  if (towers) {
    const keep = new Set(found.map((f) => f.cell[1] * grid + f.cell[0]))
    const sorted: number[] = []
    scores.forEach((v, i) => {
      if (v && (peaks < 1 || keep.has(i))) sorted.push(i)
    })
    sorted.sort((a, b) => si * ((a % grid) - (b % grid)) + co * (Math.floor(a / grid) - Math.floor(b / grid)))
    for (const i of sorted) {
      const x = (i % grid) * stride,
        y = Math.floor(i / grid) * stride
      const H = height * towerHeight(scores[i] / 255, keep.has(i), t, x / n, y / n)
      if (H < 0.1) continue
      const tracked = active && i === worst.cell[1] * grid + worst.cell[0]
      const col = tracked ? gold : peaks > 0.5 && keep.has(i) ? hot : cyan
      const poly = (z: number) => [source(x, y, z), source(x + stride, y, z), source(x + stride, y + stride, z), source(x, y + stride, z)]
      const a = poly(0),
        b = poly(H)
      g.save()
      g.globalAlpha *= Math.min(1, H / 12)
      if (H > height * 0.25) halo(b[2], unit * 9, col)
      for (const j of [1, 2]) {
        line([a[j], a[j + 1], b[j + 1], b[j]], col, 0.6, col + (j === 1 ? '8d' : 'd0'))
      }
      line(b, white, 0.65, col)
      g.restore()
    }
    alpha(ramp(t, 2, 2.6) * (1 - ramp(t, 3, 3.4)), () => {
      const points = plane(height * d.threshold * towers)
      g.setLineDash([4, 4])
      line(points, ice, 1, '#54bfff12')
      g.setLineDash([])
    })
    if (active)
      alpha(ramp(t, 1.38, 1.85) * (1 - ramp(t, 3.24, 3.7)), () => {
        const q = bars(worst)
        const dist = narrow ? 12 : 17
        const tip = offset(q, 0, -dist)
        line([q, tip], gold, 1.3)
        dot(q, 2.4, gold, ink)
        label(worst.score.toFixed(2), offset(tip, 0, -7), gold, narrow ? 10 : 12)
      })
  }
  let boxCount = 0
  alpha(boxes, () => {
    for (const f of found) {
      boxCount++
      const [x, y, r, b] = f.box
      const pts: Pt[] = [
        [x, y],
        [r, y],
        [r, b],
        [x, b],
      ]
      const c = picture(...center(f))
      const color = f.object < 0 ? hot : cyan
      if (f.object < 0) g.setLineDash([4, 3])
      line(
        pts.map(([u, v]) => between(c, picture(u, v), ramp(t, 3.42, 4))),
        color,
        1.5,
        color + '12',
      )
      g.setLineDash([])
      dot(c, 2.5, color, ink)
      if (f === worst && active && t < 4.97)
        alpha(1 - ramp(t, 4.72, 4.97), () => {
          const r0 = Math.hypot(...offset(picture(r, y), -c[0], -c[1]))
          brackets(c, Math.max(7, r0 * 0.87 + 3) * boxes, gold, 6)
          dot(c, 3, gold, ink)
        })
    }
  })
  alpha(lens, () => {
    const end = ramp(t, 4.64, 5)
    for (const f of found) {
      const q = world(onTable(cam, ...center(f), z)),
        p = between(camera, q, end)
      const primary = f === worst
      line([camera, p], primary ? '#ffe4a3' : '#ff976ea0', primary ? 2 : 1)
      dot(p, primary ? 3 : 2, hot)
      if (primary) {
        const pulse = between(camera, atRow(...center(f)), ramp(t, 4.65, 4.93))
        line([camera, pulse], gold, 2)
        dot(pulse, 6, '', gold, 1.3)
        halo(pulse, 16, hot)
        dot(pulse, 3, white)
      }
    }
    // Camera body aligned to the optical axis.
    const pt = (u: number, v: number, depth: number) => world(onPicture(cam, n / 2 + u, n / 2 + v, PICTURE_AT + depth))
    const square = (depth: number) => [pt(-39, -33, depth), pt(39, -33, depth), pt(39, 33, depth), pt(-39, 33, depth)]
    for (let j = 0; j < 12; j++) {
      const ring = Array.from({ length: 32 }, (_, k) => pt(25 * Math.cos((tau * k) / 32), 25 * Math.sin((tau * k) / 32), j * 0.002))
      line(ring, j % 4 === 0 ? ice : '#738b9e', 0.8, '#173343')
    }
    const a = square(0.023),
      b = square(0.077)
    for (const i of [0, 1]) line([a[i], a[i + 1], b[i + 1], b[i]], '#bce0fc', 1, i ? '#46637b' : '#8eaabd')
    line(b, '#c3d7e7', 1, '#253849')
    for (let j = -2; j <= 2; j++) line([pt(-23, j * 7, 0.077), pt(6, j * 7, 0.077)], '#8ba4b4')
    dot(pt(22, -12, 0.077), 2, cyan)
    const back = pt(0, 0, 0.077)
    const tag = offset(back, 0, -sideSpan * 0.09)
    line([offset(back, 0, -sideSpan * 0.045), tag], dim)
    label(ja ? 'カメラ' : 'CAMERA', offset(tag, 0, -10), ice, compact ? 10 : 12)
    const point = world([0, 0, z])
    const foot = offset(point, 0, sideSpan * 0.19)
    line([offset(point, 0, sideSpan * 0.12), foot], dim)
    label(ja ? '投影面' : 'PLANE', offset(foot, 0, 10), ice, compact ? 10 : 12)
  })
  const land = ramp(t, 5.64, 6)
  const truth = ramp(t, 6.39, 7)
  alpha(land, () => {
    const radius = narrow ? 2.5 : pair ? 3.4 : 4
    alpha(truth, () => {
      for (const f of found) if (f.object >= 0) line([table(f.xy_mm), table(s.objects[f.object].xy_mm)], white, 1.8)
    })
    for (const f of found) {
      const p = table(f.xy_mm)
      if (f.object < 0) {
        // A hollow arrow keeps off-grid false detections distinct from positions on the mat.
        const edge = Math.max(Math.abs(f.xy_mm[0]), Math.abs(f.xy_mm[1]))
        if (edge > 200 && truth > 0) {
          const q = table(f.xy_mm.map((a) => (a * 191) / edge))
          const angle = Math.atan2(p[1] - q[1], p[0] - q[0])
          const arm = (a: number) => offset(q, -6 * Math.cos(a), -6 * Math.sin(a))
          line([arm(angle - 0.6), q, arm(angle + 0.6)], hot, 1.7)
          continue
        }
        for (const i of [-1, 1]) line([offset(p, -3, i * 3), offset(p, 3, -i * 3)], hot, 1.7)
      } else dot(p, radius, hot, ink, 1.3)
    }
    alpha(truth, () => {
      for (const o of s.objects) dot(table(o.xy_mm), radius + 2, '', white, 1.6)
    })
  })
  if (pair)
    alpha(ramp(split, 0.3, 1), () => {
      const plain = paint === 'plain'
      const title = plain ? (ja ? '無地' : 'PLAIN') : ja ? '模様あり' : 'PATTERNED'
      const top = (h - Math.max(reach, scale)) / 2 - 24
      const y = Math.max(top, Math.min(34, h * 0.09))
      const matched = found.filter((f) => f.object >= 0).length
      const bottom = [
        n + ' × ' + n + ' px',
        grid + ' × ' + grid + (ja ? ' セル' : ' cells'),
        (ja ? '最高 ' : 'max ') + Math.max(...found.map((f) => f.score)).toFixed(2),
        found.length + (ja ? ' ピーク' : ' peaks'),
        matched + ' / ' + s.objects.length + (ja ? ' 検出' : ' found'),
        found.length + (ja ? ' 光線' : ' rays'),
        d.plane_z_mm + ' mm',
        (ja ? '最大 ' : 'max ') + worst.error_mm!.toFixed(1) + ' mm',
      ]
      const color = plain ? cyan : '#ffb982'
      const size = narrow ? 11 : 13
      label(title, [w * 0.5, y], color, size)
      if (active) dot([w * 0.5 - (ja ? 34 : plain ? 33 : 49), y], 3.3, color)
      label(bottom[Math.round(t)], [w * 0.5, h - y], active ? white : dim, size)
      alpha(ramp(t, 3.42, 3.96), () => {
        const missing = found.length - matched
        label(missing + (ja ? ' 一致なし' : ' unmatched'), [w * 0.5, h - y + 18], missing ? hot : dim, narrow ? 10 : 12)
      })
      if (plain)
        line(
          [
            [w - 1, y - 5],
            [w - 1, h - y + 5],
          ],
          '#9abadc38',
        )
    })
  if (trace)
    alpha(ramp(focusAmount, 0.12, 1), () => {
      // Follow one matched detection, from image crop to measured XY residual.
      const [u, v] = t < 2 ? cell(worst) : between(center(worst), cell(worst), towers)
      const p = between(atRow(u, v), bars(worst), towers)
      const q = table(obj.xy_mm)
      const focus = between(p, q, truth * 0.5)
      const R = Math.min(w * 0.15, h * 0.235) * (0.82 + 0.18 * focusAmount)
      const loupe: Pt = [w * 0.81, h * 0.48]
      const radius = mix(
        mix(Math.max(8, unit * stride * 0.7), 10, Math.max(towers, side)),
        Math.max(11, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.7 + 5),
        land,
      )
      const color = gold
      brackets(focus, radius, color, Math.min(10, radius * 0.6))
      const x0 = focus[0] + radius,
        x1 = loupe[0] - R
      line(
        [
          [x0, focus[1]],
          [(x0 + x1) * 0.5, focus[1]],
          [x1, loupe[1]],
        ],
        color,
        1.2,
      )
      dot([x0, focus[1]], 2.6, color)
      dot(loupe, R + 3, ink, color, 1.3)
      g.save()
      g.translate(...loupe)
      g.beginPath()
      g.arc(0, 0, R, 0, tau)
      g.clip()
      g.fillStyle = '#1a2932'
      g.fillRect(-R, -R, 2 * R, 2 * R)
      const zoom = R / (stride * 2.1)
      alpha(1 - land, () => {
        g.imageSmoothingEnabled = false
        g.drawImage(image, -u * zoom, -v * zoom, n * zoom, n * zoom)
        alpha(lattice, () => {
          for (let i = 0; i <= n; i += stride) {
            const x = (i - u) * zoom,
              y = (i - v) * zoom
            line(
              [
                [x, -R],
                [x, R],
              ],
              '#14273188',
            )
            line(
              [
                [-R, y],
                [R, y],
              ],
              '#14273188',
            )
          }
          const a = stride * zoom * 0.5
          for (let i = 1; i < stride; i++) {
            const p = i * zoom - a
            line(
              [
                [p, -a],
                [p, a],
              ],
              white + 'aa',
              0.8,
            )
            line(
              [
                [-a, p],
                [a, p],
              ],
              white + 'aa',
              0.8,
            )
          }
          g.fillStyle = '#59ebd931'
          g.fillRect(-a, -a, 2 * a, 2 * a)
          brackets([0, 0], a, white, a * 0.55)
        })
        alpha(boxes, () => {
          const b = worst.box
          g.strokeStyle = cyan
          g.lineWidth = 2
          g.strokeRect((b[0] - u) * zoom, (b[1] - v) * zoom, (b[2] - b[0]) * zoom, (b[3] - b[1]) * zoom)
        })
      })
      const mm = worst.error_mm! > 20 ? 10 : 2
      alpha(land, () => {
        const dx = obj.xy_mm[0] - worst.xy_mm[0],
          dy = worst.xy_mm[1] - obj.xy_mm[1]
        // Use the same magnification for x and y. The underlying marks use recorded millimetres.
        const k = (R * 0.61) / Math.max(5, Math.hypot(dx, dy))
        const a: Pt = [-dx * k * truth, -dy * k * truth],
          b: Pt = [-a[0], -a[1]]
        const spacing = k * mm
        for (let i = -Math.floor(R / spacing); i <= Math.floor(R / spacing); i++) {
          const x = i * spacing
          line(
            [
              [x, -R],
              [x, R],
            ],
            '#aec9df38',
          )
          line(
            [
              [-R, x],
              [R, x],
            ],
            '#aec9df38',
          )
        }
        alpha(truth, () => {
          line([a, b], white, 2)
          halo(a, 17, hot)
          dot(b, 8, ink)
          dot(b, 8, '', white, 2)
        })
        dot(a, 5, hot, ink)
      })
      alpha(1 - land, () => {
        for (const i of [-1, 1]) {
          line(
            [
              [i * R, 0],
              [i * R * 0.72, 0],
            ],
            white,
            1.4,
          )
          line(
            [
              [0, i * R],
              [0, i * R * 0.72],
            ],
            white,
            1.4,
          )
        }
        dot([0, 0], 2.6, color, ink)
      })
      g.restore()
      for (let i = 0; i < 48; i++) {
        const a = (i * tau) / 48
        const mark = (r: number): Pt => offset(loupe, r * Math.cos(a), r * Math.sin(a))
        line([mark(R + 6), mark(R + (i % 6 ? 8 : 12))], i % 6 ? '#80969a' : color)
      }
      const check = t > 6
      const top = check ? (ja ? 'スコア ' : 'SCORE ') + worst.score.toFixed(2) : (ja ? 'セル ' : 'CELL ') + worst.cell.join(', ')
      const bottom = check ? worst.error_mm!.toFixed(1) + ' mm' : stride + ' × ' + stride + ' px'
      label(top, offset(loupe, 0, -R - 29), color, compact ? 10 : 12)
      label(bottom, offset(loupe, 0, R + 30), white, compact ? 14 : 18)
      if (check) {
        label(ja ? mm + ' mm / 目盛り' : mm + ' mm / div', offset(loupe, 0, R + 50), dim, compact ? 10 : 11)
      }
    })
  if (active)
    alpha(1 - ramp(Math.max(split, focusAmount), 0, 0.55), () => {
      const meta = [
        'RGB',
        ja ? 'セル' : 'GRID',
        ja ? 'スコア' : 'SCORE',
        ja ? 'しきい値' : 'CUT',
        ja ? '検出' : 'BOX',
        ja ? '画角' : 'FOV',
        ja ? '高さ' : 'Z',
        'XY',
      ]
      const val = [
        n + ' × ' + n,
        grid + ' × ' + grid,
        '0 – 1',
        d.threshold.toFixed(2),
        String(found.length),
        d.camera.fovy + '°',
        d.plane_z_mm + ' mm',
        '50 mm',
      ]
      const idx = Math.round(t)
      if (idx !== 7 || w > reach + 160) label(meta[idx] + '  ' + val[idx], [18, 20], ice, compact ? 10 : 12, 'left')
    })
  return boxCount
}
