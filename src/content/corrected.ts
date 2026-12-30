// The dated correction lines. Chapters 8 and 10: before it, the code that picks LiDAR depth edges took the next point in
// angle on the laser above or below, not the nearest one, split the scan into laser rings at the wrong angle, sorted the
// lasers by an angle that close points can swap, and compared points of two lasers at a ring start
// (camera-lidar-perception docs/OBJECT_TOP_CORRECTION.md). `was` is the printed value before the correction, `now`
// is computed from the current files. Chapter 11: two objects in the ray-cast model had the wrong size
// (go2-perception-pipeline README, Corrections).
import { otherSeen } from './fusion'
import { GAZEBO, PITCH } from './ground'
import { RUNS, tally } from './search'

export const CORRECTED_ON = '2026-12-31'
const both = tally(RUNS.both)
export const WAS = { pitchSeen: 55, yawDrives: 4, floorKept: [0, 219, 866, 1211] }
const [, one, , three] = PITCH.map((p) => p.kept.toLocaleString('en'))
const [, was1, , was3] = WAS.floorKept.map((n) => n.toLocaleString('en'))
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
  ground: {
    en: `Corrected on ${CORRECTED_ON}: two objects in the model of the test world had the wrong size. The floor points kept are now ${one} at 1° and ${three} at 3°; they were ${was1} and ${was3}. The conclusion is the same. The model was then checked against Gazebo’s own sensor in the same world, without the robot: both return the same number of points, and the points the cut keeps differ by at most ${GAZEBO.maxApart}. Which points are floor comes from the model only.`,
    ja: `${CORRECTED_ON} に訂正: テスト用ワールドのモデルで、2 つの物体の大きさが誤っていました。残る床の点は 1° で ${one} 個、3° で ${three} 個です (訂正前は ${was1} 個と ${was3} 個)。結論は変わりません。そのあと、同じワールドで、ロボットなしで、モデルを Gazebo のセンサーと比べました。点の総数は同じで、しきい値のあとに残る点の差は最大 ${GAZEBO.maxApart} 個です。どの点が床かは、モデルだけで決めています。`,
  },
}
