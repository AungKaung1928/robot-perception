import { DESKEW, DESKEW_DRIVE, DESKEW_SPEED, FAR_YAW, FIXES, NEAR_M, SPIN_DECIDING, SPIN_PAIRS, SPIN_PARKED, deskew, spin } from './content/deskew'
import { TOL, signed } from './content/search'
import { useLang } from './i18n'

const pm = ([m, s]: [number, number]) => `${signed(m)} ± ${s.toFixed(2)}`
const diff = (d: { mean: number; ci95: number[] }) => `${signed(d.mean, 1)} (${signed(d.ci95[0], 1)} … ${signed(d.ci95[1], 1)})`
const straight = SPIN_DECIDING.filter((d) => d !== '0046').map((d) => spin(d).none - spin(d).cw)
const N = {
  drive: DESKEW_DRIVE,
  speed: DESKEW_SPEED.toFixed(1),
  metres: (DESKEW_SPEED * 0.1).toFixed(1),
  near: NEAR_M,
  yaw0: signed(deskew('all', 'none').yaw[0]),
  yaw1: signed(deskew('all', 'cw').yaw[0]),
  yawWrong: signed(deskew('all', 'wrong').yaw[0]),
  spreadMin: Math.min(...FIXES.map((f) => deskew('all', f).yaw[1])).toFixed(2),
  spreadMax: Math.max(...FIXES.map((f) => deskew('all', f).yaw[1])).toFixed(2),
  farMin: signed(Math.max(...FAR_YAW), 1),
  farMax: signed(Math.min(...FAR_YAW), 1),
  nearPitch: signed(deskew('near', 'none').pitch[0]),
  nearPitchCw: signed(deskew('near', 'cw').pitch[0]),
  nearSpread: deskew('near', 'none').yaw[1].toFixed(2),
  nearSpreadCw: deskew('near', 'cw').yaw[1].toFixed(2),
  subsets: deskew('all', 'none').subsets,
  pairs: SPIN_PAIRS,
  parked: SPIN_PARKED,
  gainMin: Math.min(...straight).toFixed(1),
  gainMax: Math.max(...straight).toFixed(1),
  gainTurn: (spin('0046').none - spin('0046').cw).toFixed(1),
}

const T = {
  en: {
    title: 'Is it motion distortion?',
    cols: ['Points used', 'Motion correction', 'Yaw found', 'Pitch found'],
    ranges: { all: 'All ranges', near: `Under ${N.near} m` },
    fixes: { none: 'None', cw: 'Clockwise spin', wrong: 'Wrong spin (control)' },
    note: `A spinning LiDAR needs 0.1 s for one sweep, and at ${N.speed} m/s (drive ${N.drive}) the car moves ${N.metres} m in that time. KITTI raw scans are not corrected for it. Moving every point to the scan’s time stamp (the moment the scanner faces forward), from the logged speed and yaw rate, shifts the yaw found from ${N.yaw0}° to ${N.yaw1}°; the same correction with the wrong spin direction gives ${N.yawWrong}°. That is little against the spread between subsets, ${N.spreadMin}° to ${N.spreadMax}°, and most of the spread is one subset of the ${N.subsets} that lands at ${N.farMin}° to ${N.farMax}° in all three rows. So this search cannot tell whether the correction helps; the direct test below can. The correction does not explain the other failure on this drive either: with only the points under ${N.near} m the search lands at ${N.nearPitch}° of pitch, and with the correction at ${N.nearPitchCw}°, while the spread in yaw grows from ${N.nearSpread}° to ${N.nearSpreadCw}°. The cause of that is open.`,
    caveat: `Mean ± spread over ${N.subsets} subsets of the frames, both edge types, the offset from KITTI's calibration (0 is a perfect find; the test allowed ${TOL.yaw}° of yaw and ${TOL.pitch}° of pitch). Constant speed and yaw rate are assumed within one sweep. One drive.`,
    source: 'camera-lidar-perception runs/deskew_0002_both_*.json, score_optimum_both_near15.json',
    spinTitle: 'Which way does it spin?',
    spinCols: ['Drive', 'Speed (m/s)', 'Yaw rate (rad/s)', 'Clockwise (mm)', 'No correction (mm)', 'Counter-clockwise (mm)', 'Clockwise minus none, 95 % interval'],
    spinNote: `The KITTI readme says counter-clockwise, so the scans were asked directly, with the rule written down before scoring. Two scans about 5 m of driving apart get the same correction and are laid onto each other; the right correction leaves the smallest distance between them (${N.pairs} pairs per drive). Clockwise, seen from above, fits best on all four drives, and it beats no correction too, so the stored scans still contain the car's motion. On the three straight, fast drives the gain is only ${N.gainMin} to ${N.gainMax} mm; the turning drive 0046 shows it clearly, with ${N.gainTurn} mm. On the two parked drives (${N.parked.join(', ')}) all three give the same distance, as they must.`,
    spinSource: 'camera-lidar-perception runs/spin_check.json, docs/SPIN_PLAN.md',
  },
  ja: {
    title: '動きによる歪みが原因か',
    cols: ['使う点', '動きの補正', '見つかったヨー', '見つかったピッチ'],
    ranges: { all: 'すべての距離', near: `${N.near} m 未満` },
    fixes: { none: 'なし', cw: '時計回りとして補正', wrong: '逆回りとして補正 (対照)' },
    note: `回転式の LiDAR は 1 周に 0.1 秒かかり、${N.speed} m/s (ドライブ ${N.drive}) ではその間に車が ${N.metres} m 進みます。KITTI raw のスキャンはこれを補正していません。記録された速度とヨーレートを使って、すべての点をスキャンのタイムスタンプ (スキャナーが正面を向いた瞬間) に合わせると、見つかるヨーは ${N.yaw0}° から ${N.yaw1}° に動きます。回転方向を逆にして同じ補正をすると ${N.yawWrong}° です。この差は、サブセット間のばらつき (${N.spreadMin}°〜${N.spreadMax}°) に比べて小さく、ばらつきの大部分は、${N.subsets} 個のうち 1 個のサブセットが 3 つの行すべてで ${N.farMin}°〜${N.farMax}° に落ちることから来ています。つまり、補正が役に立つかどうかは、この探索では判断できません。判断できるのは、下の直接のテストです。このドライブのもう 1 つの失敗も、補正では説明できません。${N.near} m 未満の点だけを使うと、探索はピッチ ${N.nearPitch}° に落ち、補正しても ${N.nearPitchCw}° です。ヨーのばらつきは ${N.nearSpread}° から ${N.nearSpreadCw}° に増えます。この原因はまだ分かっていません。`,
    caveat: `フレームの ${N.subsets} 個のサブセットでの平均 ± ばらつき、エッジは両方の種類、値は KITTI のキャリブレーションからのずれです (0 なら完全に一致。テストの許容はヨー ${TOL.yaw}°、ピッチ ${TOL.pitch}°)。1 周の間、速度とヨーレートは一定と仮定しています。ドライブは 1 本です。`,
    source: 'camera-lidar-perception runs/deskew_0002_both_*.json、score_optimum_both_near15.json',
    spinTitle: 'どちら向きに回るのか',
    spinCols: ['ドライブ', '速度 (m/s)', 'ヨーレート (rad/s)', '時計回り (mm)', '補正なし (mm)', '反時計回り (mm)', '時計回り − 補正なし、95 % 区間'],
    spinNote: `KITTI の readme は反時計回りと説明しています。そこで、判定の規則を採点の前に書いておき、スキャンそのもので確かめました。約 5 m 走る間隔の 2 つのスキャンに同じ補正をかけて重ね合わせると、正しい補正のときに両者の距離が最も小さくなります (ドライブごとに ${N.pairs} 組)。4 本のドライブすべてで、上から見て時計回りが最もよく合いました。補正なしよりもよく合うので、保存されているスキャンには車の動きによる歪みが残っています。まっすぐ速く走る 3 本では差は ${N.gainMin}〜${N.gainMax} mm しかありませんが、曲がりの多いドライブ 0046 では ${N.gainTurn} mm とはっきり出ます。駐車中の 2 本 (${N.parked.join('、')}) では、当然ながら 3 つとも同じ距離になります。`,
    spinSource: 'camera-lidar-perception runs/spin_check.json、docs/SPIN_PLAN.md',
  },
}

/** Chapter 10: sweep motion compensation on the fast drive, with a wrong-spin control and a near-only variant, then the direct test of the spin direction. */
export function SearchDeskew() {
  const t = T[useLang()]
  return (
    <section className="panel" aria-labelledby="sr-deskew-h">
      <h2 id="sr-deskew-h">{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="sr-deskew">
          <thead>
            <tr>
              {t.cols.map((c, i) => (
                <th key={c} scope="col" className={i > 1 ? 'num' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DESKEW.map((r) => (
              <tr key={`${r.range}-${r.fix}`}>
                <th scope="row">{t.ranges[r.range]}</th>
                <td>{t.fixes[r.fix]}</td>
                <td className="num">{pm(r.yaw)}°</td>
                <td className="num">{pm(r.pitch)}°</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.note}</p>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
          {t.source}
        </a>
      </p>
      <h3 id="sr-spin-h">{t.spinTitle}</h3>
      <div className="table-scroll">
        <table className="fu-table" id="sr-spin" aria-labelledby="sr-spin-h">
          <thead>
            <tr>
              {t.spinCols.map((c, i) => (
                <th key={c} scope="col" className={i > 0 ? 'num' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPIN_DECIDING.map(spin).map((d) => (
              <tr key={d.drive}>
                <th scope="row">{d.drive}</th>
                <td className="num">{d.speed.toFixed(1)}</td>
                <td className="num">{d.yawRate.toFixed(2)}</td>
                <td className="num">{d.cw.toFixed(1)}</td>
                <td className="num">{d.none.toFixed(1)}</td>
                <td className="num">{d.ccw.toFixed(1)}</td>
                <td className="num">{diff(d.cwMinusNone)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.spinNote}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/camera-lidar-perception/blob/main/docs/SPIN_PLAN.md" lang="en">
          {t.spinSource}
        </a>
      </p>
    </section>
  )
}
