// Chapter: which moment does a picture show? src/data/search/time_check.json is a byte copy of camera-lidar-perception
// runs/time_check.json (scripts/sources.json pins the commit). LiDAR edge points, all moved to the scan stamp, are
// moved on by a time shift with the car's speed and turn rate; the score is their mean distance to the edges in the
// picture. Plan: docs/DESKEW_INPUTS_PLAN.md there. Speeds and turn rates: spin_check.json.
import raw from '../data/search/time_check.json'
import { F_PX } from './fusion'
import { spin } from './deskew'

/** The picture's time stamp minus the scan's (ms): the one shift tried that is not a multiple of 5. */
export const STAMP_MS = raw.tau_ms.find((t) => t % 5 !== 0)!
/** From the plan, not in the run file: one sweep from its first to its last time stamp. */
export const SWEEP_MS = 103

export interface Drive {
  id: string
  frames: number
  speed: number // m/s, mean of the drive
  yawRate: number // rad/s, mean size
  turning: boolean
  same: { t: number; score: number }[] // against the picture of the same frame
  next: { t: number; score: number }[] // against the picture of the next frame
  best: number
  bestNext: number
  worse: number // px, score at the picture's stamp minus score at the scan stamp
  ci95: number[]
}
export const DRIVES: Drive[] = raw.drives.map((d) => {
  const id = d.drive.split('_')[4]
  return {
    id,
    frames: d.frames,
    speed: spin(id).speed,
    yawRate: spin(id).yawRate,
    turning: spin(id).yawRate > 0.1,
    same: raw.tau_ms.map((t, i) => ({ t, score: d.curve_px[i] })),
    next: raw.tau_next_ms.map((t, i) => ({ t, score: d.curve_next_px[i] })),
    best: d.best_ms,
    bestNext: d.best_next_image_ms,
    worse: d.stamp_minus_scan_px,
    ci95: d.ci95,
  }
})
export const drive = (id: string) => DRIVES.find((d) => d.id === id)!
/** A best value on the first or last shift tried: the true one may lie further out. */
export const atEdge = (t: number, of: { t: number }[]) => t === of[0].t || t === of[of.length - 1].t
export const lowest = (c: { score: number }[]) => Math.min(...c.map((p) => p.score))

/** What the car does during a time shift: metres driven, degrees turned, and the pixels that turn moves a point near the image centre. */
export const during = (d: Drive, ms: number) => {
  const turn = d.yawRate * (ms / 1000)
  return { cm: d.speed * ms * 0.1, deg: (turn * 180) / Math.PI, px: F_PX * Math.tan(turn) }
}

// The run file also stores a mean over all five drives. It is not used: on the straight drives the control fails (the
// best time with the next picture is the first one tried), so only the turning drives can answer.
export const ALL = { drives: DRIVES.length, frames: DRIVES.reduce((a, d) => a + d.frames, 0), usable: DRIVES.filter((d) => d.turning).length }
export const TAUS = raw.tau_ms.filter((t) => t % 5 === 0)
export const CARD = `${ALL.usable} / ${ALL.drives}`
