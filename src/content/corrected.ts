// The dated correction line of chapters 8 and 10. Before it, the code that picks LiDAR depth edges took the next point in
// angle on the laser above or below, not the nearest one, split the scan into laser rings at the wrong angle, sorted the
// lasers by an angle that close points can swap, and compared points of two lasers at a ring start
// (camera-lidar-perception docs/OBJECT_TOP_CORRECTION.md). `was` is the printed value before the correction, `now`
// is computed from the current files.
import { otherSeen } from './fusion'
import { RUNS, tally } from './search'

export const CORRECTED_ON = '2026-12-31'
const both = tally(RUNS.both)
export const WAS = { pitchSeen: 55, yawDrives: 4 }
const en = (change: string) =>
  `Corrected on ${CORRECTED_ON}: the code that picks the depth edges compared some points with the wrong neighbour, so part of the edge points were wrong. The edge numbers on this page come from a rerun with the fixed code. What changed: ${change}`
const ja = (change: string) =>
  `${CORRECTED_ON} に訂正: 距離のエッジを選ぶコードが、一部の点を間違った隣の点と比べていて、エッジ点の一部が誤っていました。このページのエッジの数値は、修正したコードで計算し直したものです。変わった点: ${change}`
export const CORRECTED = {
  fusion: {
    en: en(`on the other drives, −1° of pitch is seen in ${otherSeen('pitch -1')} % of the frames; it was ${WAS.pitchSeen} %.`),
    ja: ja(`他のドライブで、ピッチ −1° を検出できるフレームは ${otherSeen('pitch -1')} % です (訂正前は ${WAS.pitchSeen} %)。`),
  },
  search: {
    en: en(`with object tops added, yaw is inside the prediction on ${both.yaw} of ${both.n} drives; it was ${WAS.yawDrives}. The motion correction below no longer shows an effect in this search; before, it seemed to be worth about 0.1°.`),
    ja: ja(`物体の上端も加えたスコアで、ヨーが予測の範囲内なのは ${both.n} 本中 ${both.yaw} 本です (訂正前は ${WAS.yawDrives} 本)。下の動きの補正は、この探索では効果が見えなくなりました (訂正前は 0.1° ほどの効果があるように見えました)。`),
  },
}
