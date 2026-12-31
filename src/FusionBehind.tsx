import { F_PX, MIRROR } from './content/fusion'
import { useLang } from './i18n'

const { side, z } = MIRROR
const PX = MIRROR.px.toFixed(0)
const DROP_M = 0.1 // clp/project.py: keep = (z > 0.1) & ...

const T = {
  en: {
    title: 'Remove what is behind the camera',
    text: `A LiDAR looks all around, so many of its points lie behind the camera. To get a pixel, the projection divides by z, the distance in front of the camera: pixels from the optical axis = f × sideways / z. Behind the camera z is negative, but the formula still gives a pixel. A point ${side} m to the left and ${z} m behind, at the height of the camera, comes out ${PX} px to the right, exactly where a point ${side} m to the right and ${z} m in front belongs. (At another height, up and down swap as well.) After the division the two look the same, and at z = 0 there is no answer at all. The pixel alone cannot show the mistake: check z, and keep only points in front. The safe order is to remove them before the division. The code behind this chapter divides all points, but keeps z next to each pixel and then drops every point with z of ${DROP_M} m or less, which gives the same result.`,
    plot: `Seen from above: a point ${side} m right and ${z} m in front of the camera, and a point ${side} m left and ${z} m behind it, lie on one straight line through the camera, so both get the same pixel.`,
    front: 'in front: real',
    behind: 'behind: must go',
    camera: 'camera',
    image: 'image',
    pixel: 'same pixel',
    scale: 'Seen from above, not to scale.',
  },
  ja: {
    title: 'カメラの後ろの点を取り除く',
    text: `LiDAR は全方向を測るので、カメラの後ろにも多くの点があります。画素を求める投影の式は、カメラから前方への距離 z で割ります。光軸からの画素数 = f × 横の位置 / z です。カメラの後ろでは z が負になりますが、それでも式は画素を返します。左に ${side} m、後ろに ${z} m、カメラと同じ高さの点は、右に ${PX} px の位置に出ます。これは、右に ${side} m、前に ${z} m の点とまったく同じ画素です (高さが違う点では、上下も逆になります)。割ったあとでは 2 つを区別できず、z = 0 では答えそのものがありません。画素だけを見ても間違いに気づけないので、z を調べて、前にある点だけを残します。割り算の前に取り除くのが安全です。この章のもとになるコードは、すべての点を割り算しますが、画素と一緒に z も残しておき、そのあとで z が ${DROP_M} m 以下の点をすべて捨てます。結果は同じです。`,
    plot: `上から見た図: カメラの右 ${side} m、前 ${z} m の点と、左 ${side} m、後ろ ${z} m の点は、カメラを通る 1 本の直線の上にあるので、同じ画素になります。`,
    front: '前: 本物',
    behind: '後ろ: 取り除く',
    camera: 'カメラ',
    image: '画像',
    pixel: '同じ画素',
    scale: '上から見た図。縮尺は実際と異なります。',
  },
}

// Top view, forward is up. 13 units per metre forward, 90 per metre sideways, camera in the middle.
const W = 640
const H = 300
const CX = W / 2
const CY = H / 2
const x = (m: number) => CX + m * 90
const y = (m: number) => CY - m * 13
const IMAGE_Z = 4 // m, where the image line is drawn

export function FusionBehind() {
  const t = T[useLang()]
  const hit = x((side * IMAGE_Z) / z)
  return (
    <section className="panel" aria-labelledby="fu-behind-h">
      <h2 id="fu-behind-h">{t.title}</h2>
      <div className="table-scroll">
        <svg className="fu-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot}>
          <line className="fu-curve" x1={x(-side)} y1={y(-z)} x2={x(side)} y2={y(z)} />
          <line className="kp-true" x1={x(-2.4)} x2={x(2.4)} y1={y(IMAGE_Z)} y2={y(IMAGE_Z)} />
          <circle className="fb-front" cx={x(side)} cy={y(z)} r={8} />
          <circle className="fb-front" cx={hit} cy={y(IMAGE_Z)} r={5} />
          <circle className="fb-behind" cx={x(-side)} cy={y(-z)} r={8} />
          <rect className="fb-camera" x={CX - 12} y={CY - 9} width={24} height={18} />
          <text className="kp-axis" x={x(side) - 18} y={y(z) + 6} textAnchor="end">
            {t.front}
          </text>
          <text className="kp-axis" x={x(-side) + 18} y={y(-z) + 6}>
            {t.behind}
          </text>
          <text className="kp-axis" x={CX + 22} y={CY + 7}>
            {t.camera}
          </text>
          <text className="kp-axis" x={x(-2.4)} y={y(IMAGE_Z) - 8}>
            {t.image}
          </text>
          <text className="kp-axis" x={hit + 14} y={y(IMAGE_Z) + 22}>
            {t.pixel}
          </text>
        </svg>
      </div>
      <p>{t.text}</p>
      <p className="muted">
        {t.scale} f = {F_PX} px.{' '}
        <a href="https://github.com/AungKaung1928/camera-lidar-perception/blob/main/clp/project.py" lang="en">
          camera-lidar-perception clp/project.py
        </a>
      </p>
    </section>
  )
}
