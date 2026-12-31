// Pixel Fall uses world coordinates in metres and projects onto the plane at the objects’ mid-height.
export type V3 = readonly [number, number, number]
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** 0 before a, 1 after b, smooth between. */
export const ramp = (x: number, a: number, b: number) => {
  const k = clamp01((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}

// ---------------------------------------------------------------- robot camera

export interface CameraData {
  pos_mm: number[]
  right: number[]
  up: number[]
  fovy: number
}
export interface Eye {
  pos: V3
  right: V3
  up: V3
  back: V3
  size: number // picture width in pixels
  f: number // focal length in pixels
}

export function robotCamera(c: CameraData, size: number): Eye {
  const right = c.right as unknown as V3
  const up = c.up as unknown as V3
  const pos: V3 = [c.pos_mm[0] / 1000, c.pos_mm[1] / 1000, c.pos_mm[2] / 1000]
  return { pos, right, up, back: cross(right, up), size, f: size / 2 / Math.tan((c.fovy * Math.PI) / 360) }
}

/** Direction of the ray through picture point (u, v) in pixels, v down; its length along the camera axis is 1. */
export const ray = (c: Eye, u: number, v: number): V3 =>
  add(add(add([0, 0, 0], c.back, -1), c.right, (u - c.size / 2) / c.f), c.up, (c.size / 2 - v) / c.f)

/** The picture hangs this far in front of the lens (m). */
export const PICTURE_AT = 0.2
export const onPicture = (c: Eye, u: number, v: number, lift = 0): V3 => add(add(c.pos, ray(c, u, v), PICTURE_AT), c.back, lift)
/** Where the ray through (u, v) meets the horizontal plane at height z (m). */
export function onTable(c: Eye, u: number, v: number, z: number): V3 {
  const d = ray(c, u, v)
  return add(c.pos, d, (z - c.pos[2]) / d[2])
}

// ---------------------------------------------------------------- steps

export const STEPS = ['picture', 'cells', 'scores', 'peaks', 'boxes', 'camera', 'fall', 'check'] as const
export type StepId = (typeof STEPS)[number]
export const LAST = STEPS.length - 1

/** Rest on step i, then the move from step i to i + 1 (ms). The last step is the end: it stays. */
export const HOLD_MS = [850, 1500, 2100, 1900, 2450, 2100, 1350]
export const MOVE_MS = [1900, 2400, 1650, 1750, 2500, 2600, 2400]
export const TOTAL_MS = [...HOLD_MS, ...MOVE_MS].reduce((a, b) => a + b, 0)

/** Playhead position (0 = first step, LAST = last step) after ms of playing from the start. */
export function positionAt(ms: number): number {
  let t = ms
  for (let i = 0; i < LAST; i++) {
    if (t < HOLD_MS[i]) return i
    t -= HOLD_MS[i]
    if (t < MOVE_MS[i]) return i + t / MOVE_MS[i]
    t -= MOVE_MS[i]
  }
  return LAST
}
/** Inverse of positionAt; a step at rest maps to the start of its rest. */
export function msAt(pos: number): number {
  let ms = 0
  for (let i = 0; i < LAST; i++) {
    if (pos <= i) return ms
    if (pos < i + 1) return ms + HOLD_MS[i] + (pos - i) * MOVE_MS[i]
    ms += HOLD_MS[i] + MOVE_MS[i]
  }
  return ms
}

/** The selected shot expands back to full width before the camera turns. */
export const comparisonAt = (pos: number) => ramp(pos, 1.34, 2) * (1 - ramp(pos, 4, 4.58))

/** The bottom row leaves first. All columns in a row have the same camera depth. */
export const fallAt = (pos: number, row: number) => {
  const delay = 0.38 * (1 - row)
  return ramp(pos, 5 + delay, 5.62 + delay)
}

/** Normalized score height. Only cells kept by the recorded decoder remain after the cut. */
export function towerHeight(score: number, kept: boolean, pos: number, u: number, v: number) {
  const delay = 0.45 * (0.65 * u + 0.35 * v)
  const growth = ramp(pos, 1 + delay, 1.55 + delay) * (1 - ramp(pos, 3.02, 3.95))
  return score * growth * (kept ? 1 : 1 - ramp(pos, 2.08, 2.96))
}
