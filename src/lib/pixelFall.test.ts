import { describe, expect, it } from 'vitest'
import table from '../data/table_position.json'
import raw from '../data/walkthrough.json'
import { peaks } from './maxpool'
import { HOLD_MS, LAST, MOVE_MS, STEPS, TOTAL_MS, comparisonAt, fallAt, msAt, onPicture, onTable, positionAt, robotCamera, towerHeight } from './pixelFall'

const cam = robotCamera(raw.camera, raw.size)
const Z = raw.plane_z_mm / 1000
const bytes = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
const SHOTS = raw.scenes.flatMap((s) => [s.plain, s.painted].map((shot) => ({ s, shot })))

describe('geometry against the recorded run', () => {
  it('every box centre, followed along its ray, lands where the experiment says', () => {
    for (const { shot } of SHOTS)
      for (const f of shot.found) {
        const p = onTable(cam, (f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2, Z)
        expect(Math.abs(p[0] * 1000 - f.xy_mm[0])).toBeLessThan(0.15)
        expect(Math.abs(p[1] * 1000 - f.xy_mm[1])).toBeLessThan(0.15)
        expect(p[2]).toBeCloseTo(Z, 9)
      }
  })
  it('recorded errors are the distance between the landing point and the true position', () => {
    for (const { s, shot } of SHOTS)
      for (const f of shot.found) {
        if (f.object < 0) expect(f.error_mm).toBeNull()
        else {
          const o = s.objects[f.object]
          expect(Math.abs(Math.hypot(f.xy_mm[0] - o.xy_mm[0], f.xy_mm[1] - o.xy_mm[1]) - f.error_mm!)).toBeLessThan(0.15)
        }
      }
  })
  it('the app’s own 3 x 3 max-pool picks the cells the network’s decoder picked', () => {
    const n = raw.size / raw.stride
    for (const { shot } of SHOTS) {
      const h = bytes(shot.scores)
      const rows = Array.from({ length: n }, (_, y) => Array.from(h.slice(y * n, y * n + n), (v) => v / 255))
      const got = peaks(rows, raw.threshold).map(String).sort()
      expect(got).toEqual(shot.found.map((f) => String(f.cell)).sort())
    }
  })
  it('a hidden object’s error points away from the camera: the box centre sits too high', () => {
    for (const s of raw.scenes) {
      const worst = s.plain.found.reduce((a, b) => (b.error_mm! > a.error_mm! ? b : a))
      const o = s.objects[worst.object]
      if (o.visible < 0.9) expect(worst.xy_mm[1] - o.xy_mm[1]).toBeGreaterThan(0.9 * worst.error_mm!)
    }
  })
  it('the plane height and threshold are the ones the 2,000-picture run used', () => {
    expect(raw.plane_z_mm).toBeCloseTo(table.plane_z_m * 1000, 6)
    expect(raw.threshold).toBe(table.score_threshold)
  })
})

describe('motion between steps', () => {
  it('shows both paints for scores, peaks and boxes, then follows just the selected picture', () => {
    expect(STEPS.map((_, i) => comparisonAt(i))).toEqual([0, 0, 1, 1, 1, 0, 0, 0])
    for (const p of [1.7, 4.3]) {
      expect(comparisonAt(p)).toBeGreaterThan(0)
      expect(comparisonAt(p)).toBeLessThan(1)
    }
  })
  it('shows each score at full height, then keeps exactly the decoded peaks until boxes appear', () => {
    const grid = raw.size / raw.stride
    for (const { shot } of SHOTS) {
      const kept = new Set(shot.found.map(({ cell: [x, y] }) => y * grid + x))
      const scores = bytes(shot.scores)
      const heights = (step: number) => Array.from(scores, (v, i) =>
        towerHeight(v / 255, kept.has(i), step, (i % grid) / grid, Math.floor(i / grid) / grid))
      expect(heights(2)).toEqual(Array.from(scores, (v) => v / 255))
      expect(heights(3)).toEqual(Array.from(scores, (v, i) => kept.has(i) ? v / 255 : 0))
      expect(heights(4).every((v) => v === 0)).toBe(true)
    }
  })
  it('projects each image row along camera rays at a constant depth across the row', () => {
    for (const v of [0, 60, 150, raw.size]) {
      const left = onTable(cam, 0, v, Z)
      for (const u of [0, 64, raw.size]) {
        const p = onPicture(cam, u, v)
        const q = onTable(cam, u, v, Z)
        expect(q[1]).toBeCloseTo(left[1], 9)
        const scale = (Z - cam.pos[2]) / (p[2] - cam.pos[2])
        for (const i of [0, 1]) expect(q[i]).toBeCloseTo(cam.pos[i] + (p[i] - cam.pos[i]) * scale, 9)
      }
    }
  })
  it('drops the bottom row first and lands the entire picture by the fall step', () => {
    expect(fallAt(5.3, 1)).toBeGreaterThan(0)
    expect(fallAt(5.3, 0)).toBe(0)
    for (const row of [0, 0.5, 1]) {
      expect(fallAt(5, row)).toBe(0)
      expect(fallAt(6, row)).toBe(1)
    }
  })
})

describe('timing', () => {
  it('one rest and one move per step but the last; the first move starts within 1.2 s', () => {
    expect([HOLD_MS.length, MOVE_MS.length]).toEqual([LAST, LAST])
    expect(HOLD_MS[0]).toBeLessThanOrEqual(1200)
    expect(positionAt(TOTAL_MS)).toBe(LAST)
  })
  it('msAt undoes positionAt', () => {
    for (let p = 0; p <= LAST; p += 0.13) expect(positionAt(msAt(p) + 1e-6)).toBeCloseTo(p, 3)
    STEPS.forEach((_, i) => expect(positionAt(msAt(i))).toBe(i))
  })
  it('never runs backwards', () => {
    let last = -1
    for (let ms = 0; ms <= TOTAL_MS; ms += 50) {
      expect(positionAt(ms)).toBeGreaterThanOrEqual(last)
      last = positionAt(ms)
    }
  })
})
