// Chapter: taking the ground out of a LiDAR scan. Both files in src/data/ground are byte copies of run files of
// go2-perception-pipeline (scripts/sources.json pins the commit): the node's height cut and a RANSAC plane fit on six
// real KITTI scans, and a ray-cast model of the node's test world with the body pitched.
import raw from '../data/ground/kitti6_r1.json'
import claims from '../data/ground/claims_2026-12-24.json'

export const BAND_M = raw.margin_m // the cut's band above the nominal ground, and RANSAC's inlier distance
export const MOUNT_M = raw.sensor_height_m
export const CUT_Z = raw.passthrough.z_min // everything below this height (sensor frame) is called ground by the cut
export const TIMING = raw.timing

export interface Scan {
  id: string
  points: number
  cut: { share: number; ms: number } // share of points called ground, time of the call
  plane: { share: number; ms: number }
  agree: number // points both call ground / points either calls ground
  tiltDeg: number // angle between the fitted plane and the sensor's horizontal
  heightM: number // distance from the sensor to the fitted plane
  sideways: boolean // the plane rises faster to the side than ahead
}
const deg = (rad: number) => (rad * 180) / Math.PI
export const SCANS: Scan[] = raw.scans.map((s) => {
  const [a, b, c, d] = s.ransac.plane_abcd
  const either = s.passthrough.ground + s.ransac.ground - s.ground_both
  return {
    id: s.scan,
    points: s.points,
    cut: { share: s.passthrough.ground / s.points, ms: s.passthrough.ms },
    plane: { share: s.ransac.ground / s.points, ms: s.ransac.ms },
    agree: s.ground_both / either,
    tiltDeg: deg(Math.atan2(Math.hypot(a, b), Math.abs(c))),
    heightM: Math.abs(d) / Math.hypot(a, b, c),
    sideways: Math.abs(b) > Math.abs(a),
  }
})
export const scan = (id: string) => SCANS.find((s) => s.id === id)!
export const range = (f: (s: Scan) => number): [number, number] => [Math.min(...SCANS.map(f)), Math.max(...SCANS.map(f))]

/** Height the ground gains over `distM` metres in the direction a plane tilted by `tiltDeg` rises fastest. */
export const riseM = (tiltDeg: number, distM: number) => distM * Math.tan((tiltDeg * Math.PI) / 180)
/** Distance (whole metres) at which a tilt of 1° and of 2° has used up the band, on a road at the nominal height. */
export const BAND_USED_M = [1, 2].map((t) => Math.round(BAND_M / riseM(t, 1)))
/** Distance at which that ground reaches the cut height, so the cut starts to keep it as an obstacle. */
export const crossM = (s: Scan) => (s.heightM + CUT_Z) / Math.tan((s.tiltDeg * Math.PI) / 180)

// Neighbouring scans: how far the car moved between them (ICP), and how many iterations RANSAC ran before it stopped.
export const STEPS_M = claims.scan_motion_m.steps
export const ITERATIONS = claims.ransac_iterations.per_scan

// Ray-cast model of the node's Gazebo world, body pitched: floor points that pass the height cut, and the same with
// the cloud turned level first. A model; its point counts were checked against Gazebo's own sensor plugin (GAZEBO below).
const f = claims.floor_after_cut
export const PITCH = f.pitch_deg.map((p, i) => ({ pitch: p, floor: f.floor[i], kept: f.floor_kept[i], levelKept: f.level_floor_kept[i] }))
// The same poses with Gazebo's sensor, no robot: same number of points? how far apart are the points the cut keeps?
// Which points are floor comes from the model only.
const g = claims.gazebo_check
export const GAZEBO = {
  sameCount: g.raw.every((n, i) => n === f.raw[i]),
  maxApart: Math.max(...f.kept.map((n, i) => Math.abs(n - g.kept[i])), ...f.level_kept.map((n, i) => Math.abs(n - g.level_kept[i]))),
}

// The overview card: how much of the ground the two methods agree on.
export const CARD = range((s) => s.agree).map((v) => v.toFixed(2)) as [string, string]
