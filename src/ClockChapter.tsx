import { useState } from 'react'
import { ALL, DRIVES, STAMP_MS, SWEEP_MS, TAUS, atEdge, drive, during, lowest } from './content/clock'
import type { Drive } from './content/clock'
import { Words } from './components/Words'
import { useLang } from './i18n'

const W = 640
const H = 300
const M = { l: 52, r: 16, t: 30, b: 50 }
const T_LO = TAUS[0]
const T_HI = 160
const TOP = 1.2 // px above the lowest score: one scale for all drives, so a flat curve looks flat
const x = (ms: number) => M.l + ((ms - T_LO) / (T_HI - T_LO)) * (W - M.l - M.r)
const y = (px: number) => M.t + (1 - px / TOP) * (H - M.t - M.b)
const path = (c: Drive['same']) => c.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.score - lowest(c)).toFixed(1)}`).join(' ')
const minus = (v: number) => (v < 0 ? `−${-v}` : String(v))
const plus = (v: number) => `+${v.toFixed(2)}`

const turning = DRIVES.filter((d) => d.turning)
const fastest = turning.reduce((a, d) => (d.yawRate > a.yawRate ? d : a))
const N = {
  stamp: STAMP_MS,
  sweep: SWEEP_MS,
  usable: turning.length,
  w0: turning[0].worse.toFixed(2),
  w1: turning[1].worse.toFixed(2),
  drives: ALL.drives,
  frames: ALL.frames,
  t0: turning[0],
  t1: turning[1],
  straight: DRIVES.length - turning.length,
  edge: drive('0002').bestNext,
  rate: fastest.yawRate.toFixed(2),
  deg: during(fastest, STAMP_MS).deg.toFixed(2),
  px: during(fastest, STAMP_MS).px.toFixed(1),
}

const TEXT = {
  en: {
    eyebrow: 'Camera and LiDAR together',
    title: 'Which moment is this?',
    intro: `A robot moves while its sensors measure. To lay LiDAR points onto a picture, the points must be where they were, seen from the robot, when the picture was taken. Every scan and every picture carries a time stamp, so this looks solved. In this data set the scanner triggers the camera when it faces forward, yet the picture’s stamp is ${N.stamp} ms later than the scan’s. Which of the two is the moment in the picture?`,
    tau: 'Move the points on in time by',
    drive: 'Drive',
    plot: (id: string) => `Drive ${id}: how far the LiDAR edges lie from the picture’s edges when the points are moved on in time, for the picture of the same frame and for the next picture.`,
    xAxis: 'points moved on by (ms)',
    yAxis: 'mismatch above the lowest (px)',
    same: 'this picture',
    next: 'next picture',
    legend: 'Lower is a better match. Teal line: the scan against its own picture. Black line: the same scan against the next picture. Upright line: the scan’s stamp (0 ms). Dashed line: the picture’s stamp. Dot: the time you picked.',
    drives: 'The car drives',
    turns: 'and turns',
    turnPx: 'That turn moves a point by',
    score: 'Mismatch, against 0 ms',
    table: 'Five drives',
    cols: ['Drive', 'Speed', 'Turn rate', 'Best time, this picture', 'Best time, next picture', 'Mismatch at the picture’s stamp, against the scan’s (95 % interval)'],
    end: 'end of range',
    none: 'no answer',
    note: `Only ${N.usable} of the ${N.drives} drives can answer, the two on which the car turns. On both, the lowest point is at ${N.t0.best} ms (tried in steps of 5 ms): the picture shows the moment of the scan’s stamp. Moving the points on by ${N.stamp} ms, to the picture’s own stamp, makes the match worse by ${N.w0} px on drive ${N.t0.id} and ${N.w1} px on drive ${N.t1.id}, and neither interval contains zero.`,
    controlH: 'Can this test see time at all?',
    control: `A test that always answers “0 ms” would be useless. So the same points were also compared with the next picture, taken one sweep later: its best time should come about ${N.sweep} ms later. On the turning drives it does, at ${N.t0.bestNext} ms (${N.t0.id}) and ${N.t1.bestNext} ms (${N.t1.id}). On the ${N.straight} straight drives it does not: the best time with the next picture is ${N.edge} ms, the first one tried, so the test does not find the right time there and their rows give no answer.`,
    whyH: 'Turn the robot to test its clocks',
    why: `The likely reason is chapter 8: a rotation moves every point by almost the same number of pixels, near or far. At ${N.rate} rad/s (drive ${fastest.id}), ${N.stamp} ms is a turn of ${N.deg}°, or ${N.px} px. Driving straight ahead hardly moves the far points in the picture. So if you want to check the clocks of your own camera and LiDAR, record while the robot turns.`,
    data: `Real data: KITTI raw, ${N.drives} moving drives of 2011-09-26, ${N.frames} frames. The points of each sweep are first moved to the scan’s stamp, then on by the time shown, with the car’s logged speed and turn rate, taken as constant. Only points that stay inside the picture at every time tried count. Speed and turn rate in the table are means over the drive. One car and one camera: the result says which stamp fits this data, not when the shutter opened. The ${N.sweep} ms are from the source repo’s plan, not from the run file.`,
    source: 'camera-lidar-perception runs/time_check.json, runs/spin_check.json, docs/DESKEW_INPUTS_PLAN.md',
  },
  ja: {
    eyebrow: 'カメラと LiDAR を合わせる',
    title: 'それはいつの瞬間か',
    intro: `ロボットは、センサーが測っている間も動きます。LiDAR の点を画像に重ねるには、画像を撮った瞬間にロボットから見えていた位置に点を置く必要があります。スキャンにも画像にもタイムスタンプが付いているので、解決済みに見えます。このデータセットでは、スキャナーが正面を向いたときにカメラのシャッターを切ります。ところが、画像のスタンプはスキャンより ${N.stamp} ms 遅い時刻です。画像に写っているのは、どちらの瞬間でしょうか。`,
    tau: '点を進める時間',
    drive: 'ドライブ',
    plot: (id: string) => `ドライブ ${id}: 点を時間で進めたとき、LiDAR のエッジが画像のエッジからどれだけ離れるか。同じフレームの画像と、次の画像の場合。`,
    xAxis: '点を進めた時間 (ms)',
    yAxis: '最小値からのずれの増加 (px)',
    same: 'この画像',
    next: '次の画像',
    legend: '低いほどよく合っています。青緑の線: スキャンと、同じフレームの画像。黒い線: 同じスキャンと、次の画像。縦の実線: スキャンのスタンプ (0 ms)。破線: 画像のスタンプ。点: 選んだ時間。',
    drives: '車が進む距離',
    turns: '車が曲がる角度',
    turnPx: 'その回転で点が動く量',
    score: 'ずれの変化 (0 ms との差)',
    table: '5 本のドライブ',
    cols: ['ドライブ', '速度', '曲がる速さ', '最良の時間 (この画像)', '最良の時間 (次の画像)', '画像のスタンプでのずれ、スキャンのスタンプとの差 (95 % 区間)'],
    end: '範囲の端',
    none: '答えなし',
    note: `答えられるのは ${N.drives} 本中 ${N.usable} 本、車が曲がっているドライブだけです。どちらも最小点は ${N.t0.best} ms にあります (5 ms 刻みで試した結果)。つまり、画像に写っているのはスキャンのスタンプの瞬間です。点を ${N.stamp} ms 進めて画像自身のスタンプに合わせると、ずれはドライブ ${N.t0.id} で ${N.w0} px、ドライブ ${N.t1.id} で ${N.w1} px 増えます。どちらの区間も 0 を含みません。`,
    controlH: 'このテストは時間の違いを見分けられるか',
    control: `いつも「0 ms」と答えるテストでは役に立ちません。そこで、同じ点を次の画像とも比べました。次の画像は 1 スイープ後に撮ったものなので、最良の時間は約 ${N.sweep} ms 遅くなるはずです。曲がっているドライブではそのとおり、${N.t0.bestNext} ms (${N.t0.id}) と ${N.t1.bestNext} ms (${N.t1.id}) でした。まっすぐ走る ${N.straight} 本では違います。次の画像での最良の時間が、試した範囲の最初の ${N.edge} ms になりました。正しい時間を見つけられないので、この ${N.straight} 本の行からは答えが出ません。`,
    whyH: '時刻を確かめるなら、ロボットを回す',
    why: `理由として考えられるのは、第 8 章で見た性質です。回転は、近い点も遠い点もほぼ同じ画素数だけ動かします。${N.rate} rad/s (ドライブ ${fastest.id}) では、${N.stamp} ms の間に ${N.deg}° 曲がり、これは ${N.px} px にあたります。まっすぐ進むだけでは、遠い点は画像の中でほとんど動きません。自分のカメラと LiDAR の時刻を確かめたいときは、ロボットが曲がっている間に記録してください。`,
    data: `実データ: KITTI raw、2011-09-26 の走行ドライブ ${N.drives} 本、${N.frames} フレーム。各スイープの点をまずスキャンのスタンプに合わせ、そこから表示の時間だけ進めます。車の速度と曲がる速さは記録された値を使い、その間は一定とみなします。数えるのは、試したすべての時間で画像の中に残る点だけです。表の速度と曲がる速さはドライブ全体の平均です。車もカメラも 1 台なので、分かるのはこのデータにどちらのスタンプが合うかであり、シャッターが開いた時刻ではありません。${N.sweep} ms は元のリポジトリの計画の文書にある値で、実行結果のファイルにはありません。`,
    source: 'camera-lidar-perception runs/time_check.json、runs/spin_check.json、docs/DESKEW_INPUTS_PLAN.md',
  },
}

export function ClockChapter() {
  const t = TEXT[useLang()]
  const [id, setId] = useState(fastest.id)
  const [tau, setTau] = useState(10)
  const d = drive(id)
  const at = (ms: number) => d.same.find((p) => p.t === ms)!.score
  const diff = at(tau) - at(0)
  const car = during(d, tau)
  const time = (ms: number, c: Drive['same']) => `${minus(ms)} ms${atEdge(ms, c) ? ` (${t.end})` : ''}`
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <Words id="clock" />
      <section className="panel" aria-label={t.title}>
        <div className="controls">
          <label htmlFor="ck-tau">
            {t.tau} <b className="num">{minus(tau)} ms</b>
            <input id="ck-tau" type="range" min={T_LO} max={TAUS[TAUS.length - 1]} step={5} value={tau} onChange={(e) => setTau(Number(e.target.value))} />
          </label>
          <div className="seg" role="group" aria-label={t.drive}>
            {DRIVES.map((r) => (
              <button key={r.id} id={`ck-drive-${r.id}`} type="button" aria-label={`${t.drive} ${r.id}`} aria-pressed={id === r.id} onClick={() => setId(r.id)}>
                <span className="num">{r.id}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <svg className="fu-plot" id="ck-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot(id)}>
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line className="fu-grid" x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} />
                <text className="kp-axis" x={M.l - 6} y={y(v) + 4} textAnchor="end">
                  {v}
                </text>
              </g>
            ))}
            {[-40, 0, 50, 100, 150].map((ms) => (
              <text key={ms} className="kp-axis" x={x(ms)} y={H - M.b + 20} textAnchor="middle">
                {minus(ms)}
              </text>
            ))}
            <text className="kp-axis" x={W - M.r} y={H - 6} textAnchor="end">
              {t.xAxis}
            </text>
            <text className="kp-axis" x={M.l} y={16}>
              {t.yAxis}
            </text>
            <line className="sr-zero" x1={x(0)} x2={x(0)} y1={M.t} y2={H - M.b} />
            <line className="gr-cut" x1={x(STAMP_MS)} x2={x(STAMP_MS)} y1={M.t} y2={H - M.b} />
            <path className="ck-next" d={path(d.next)} />
            <path className="fu-curve" d={path(d.same)} />
            <text className="kp-axis sr-name" x={x(-36)} y={y(0.78)}>
              {t.same}
            </text>
            <text className="kp-axis sr-name" x={x(156)} y={y(1.02)} textAnchor="end">
              {t.next}
            </text>
            <circle className="sr-dot" cx={x(tau)} cy={y(at(tau) - lowest(d.same))} r={6} />
          </svg>
        </div>
        <p className="muted">{t.legend}</p>
        <dl className="readout">
          <div>
            <dt>{t.score}</dt>
            <dd className="num">{diff < 0 ? '−' : '+'}{Math.abs(diff).toFixed(2)} px</dd>
          </div>
          <div>
            <dt>{t.drives}</dt>
            <dd className="num">{minus(Math.round(car.cm))} cm</dd>
          </div>
          <div>
            <dt>{t.turns}</dt>
            <dd className="num">{Math.abs(car.deg).toFixed(1)}°</dd>
          </div>
          <div>
            <dt>{t.turnPx}</dt>
            <dd className="num">{Math.abs(car.px).toFixed(1)} px</dd>
          </div>
        </dl>
        <h2>{t.table}</h2>
        <div className="table-scroll">
          <table className="fu-table" id="ck-table">
            <thead>
              <tr>
                {t.cols.map((c, i) => (
                  <th key={c} scope="col" className={i ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DRIVES.map((r) => (
                <tr key={r.id} className={r.id === id ? 'best' : undefined}>
                  <th scope="row" className="num">
                    {r.id}
                  </th>
                  <td className="num">{r.speed.toFixed(1)} m/s</td>
                  <td className="num">{r.yawRate.toFixed(2)} rad/s</td>
                  <td className="num">{time(r.best, r.same)}</td>
                  <td className="num">{time(r.bestNext, r.next)}</td>
                  <td className="num">
                    {r.turning ? `${plus(r.worse)} px (${r.ci95.map((v) => v.toFixed(2)).join(' … ')})` : t.none}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>{t.note}</p>
        <h2>{t.controlH}</h2>
        <p>{t.control}</p>
        <h2>{t.whyH}</h2>
        <p>{t.why}</p>
        <p className="muted">{t.data}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
