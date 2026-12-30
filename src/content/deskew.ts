// Chapter 10, "is it motion distortion?". src/data/search/deskew_*.json and score_optimum_both_near15.json are byte
// copies of camera-lidar-perception runs/ (scripts/sources.json pins the commit): the search of the chapter on the
// fast drive, with every LiDAR point moved to the camera trigger time (spin 1: Velodyne turning clockwise), with the
// same correction for the wrong spin direction as a control, and with points under 15 m only. spin_check.json is the
// direct test of the direction: scan pairs registered onto each other under each correction (docs/SPIN_PLAN.md there).
import all from '../data/search/score_optimum_both.json'
import near from '../data/search/score_optimum_both_near15.json'
import allCw from '../data/search/deskew_0002_both_spin1.json'
import allWrong from '../data/search/deskew_0002_both_spin-1.json'
import nearCw from '../data/search/deskew_0002_both_near15_spin1.json'
import nearWrong from '../data/search/deskew_0002_both_near15_spin-1.json'
import spinCheck from '../data/search/spin_check.json'
import { RUNS } from './search'

export const DESKEW_DRIVE = '0002'
export const NEAR_M = near.max_range_m
export const DESKEW_SPEED = RUNS.both.find((r) => r.drive === DESKEW_DRIVE)!.speed
type File = { drives: { drive: string; yaw_mean: number; yaw_std: number; pitch_mean: number; pitch_std: number; subsets: { yaw_deg: number }[] }[] }
const of = (f: File) => f.drives.find((d) => d.drive.split('_')[4] === DESKEW_DRIVE)!
export const RANGES = ['all', 'near'] as const
export const FIXES = ['none', 'cw', 'wrong'] as const
const FILES: Record<(typeof RANGES)[number], Record<(typeof FIXES)[number], File>> = { all: { none: all, cw: allCw, wrong: allWrong }, near: { none: near, cw: nearCw, wrong: nearWrong } }
export const DESKEW = RANGES.flatMap((range) =>
  FIXES.map((fix) => {
    const d = of(FILES[range][fix])
    return { range, fix, yaw: [d.yaw_mean, d.yaw_std] as [number, number], pitch: [d.pitch_mean, d.pitch_std] as [number, number], subsets: d.subsets.length, yaws: d.subsets.map((s) => s.yaw_deg) }
  }),
)
/** The one subset of all-range points that lands far from the other nine, in all three rows. */
export const FAR_YAW = FIXES.map((fix) => Math.min(...DESKEW.find((r) => r.range === 'all' && r.fix === fix)!.yaws))
export const deskew = (range: (typeof RANGES)[number], fix: (typeof FIXES)[number]) => DESKEW.find((r) => r.range === range && r.fix === fix)!

/** The four drives the rule of docs/SPIN_PLAN.md decides on; 0005 was the trial drive, the last two are parked. */
export const SPIN_DECIDING = ['0002', '0001', '0013', '0046']
export const SPIN_PARKED = ['0060', '0017']
export const SPIN_PAIRS = spinCheck.pairs
export const SPIN = spinCheck.drives.map((d) => ({
  drive: d.drive.split('_')[4],
  speed: Math.abs(d.speed_mean_mps),
  yawRate: d.yaw_rate_mean_abs_radps,
  cw: d.residual_mm['+1.0'],
  none: d.residual_mm['+0.0'],
  ccw: d.residual_mm['-1.0'],
  best: d.best_factor,
  cwMinusNone: d.cw_minus_none_mm,
  cwMinusCcw: d.cw_minus_ccw_mm,
}))
export const spin = (drive: string) => SPIN.find((d) => d.drive === drive)!
