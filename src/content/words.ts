import type { ChapterId } from '../lib/route'

// Plain explanations of the terms the chapters use, for a reader who meets them for the first time.
// One dictionary, so a term reads the same in every chapter; WORDS_OF lists the terms each chapter shows.
type Entry = { en: [term: string, meaning: string]; ja: [term: string, meaning: string] }

export const WORDS = {
  ap: {
    en: ['AP (average precision)', 'one score per class, from 0 to 1. Go through the detections from the most to the least confident; at each point precision is the share that is right so far, recall the share of all objects found so far. AP is the area under precision drawn against recall.'],
    ja: ['AP (平均適合率)', 'クラスごとに 0 から 1 で表す点数。検出を自信の高い順に見ていき、その時点までに正しかった割合 (適合率) と、全物体のうち見つけた割合 (再現率) を求めます。再現率に対して適合率を描いた曲線の下の面積が AP です。'],
  },
  argmax: { en: ['Argmax', 'the position of the largest value.'], ja: ['Argmax', '最も大きい値がある位置。'] },
  augmentation: {
    en: ['Data augmentation', 'changing training images at random (brightness, flips, small shifts), so the network sees more variety than was rendered.'],
    ja: ['データ拡張', '学習画像をランダムに変えること (明るさ、反転、小さな移動)。レンダリングした画像より多くの変化をネットワークに見せます。'],
  },
  box: {
    en: ['Box', 'the rectangle a detector draws around an object in the image.'],
    ja: ['ボックス', '検出器が画像の中で物体を囲む長方形。'],
  },
  calibImages: {
    en: ['Calibration images', 'a few images run through the network to see how large its internal values get. Nothing is trained on them.'],
    ja: ['キャリブレーション画像', '内部の値の大きさを調べるためにネットワークに通す少数の画像。これで学習はしません。'],
  },
  classical: {
    en: ['Classical pipeline', 'hand-written image rules (colour thresholds, outlines, shapes) without a trained network.'],
    ja: ['古典的パイプライン', '学習したネットワークを使わず、人が書いた画像処理のルール (色のしきい値、輪郭、形) だけで動く手順。'],
  },
  classIgnored: {
    en: ['Class, class ignored', 'the class is the kind of object: box, cylinder or sphere. With the class ignored, a detection counts when its box is right, whatever name it gives.'],
    ja: ['クラス、クラス無視', 'クラスは物体の種類 (box、cylinder、sphere)。クラスを無視する場合は、名前が違ってもボックスの位置が合っていれば正解と数えます。'],
  },
  cnn: {
    en: ['CNN', 'convolutional neural network: small filters slide over the image, and training on examples sets their values.'],
    ja: ['CNN', '畳み込みニューラルネットワーク。小さなフィルタを画像の上で動かし、その値は例を使った学習で決まります。'],
  },
  confidence: {
    en: ['Score, threshold', 'the detector gives each detection a score between 0 and 1. Detections under the threshold are dropped.'],
    ja: ['スコア、しきい値', '検出器は検出ごとに 0 から 1 のスコアを付けます。しきい値より低い検出は捨てます。'],
  },
  control: {
    en: ['Control', 'the same test with a deliberately wrong or different input. It shows what the test reports when the idea cannot be the reason.'],
    ja: ['対照', 'わざと間違えた、または別の入力で行う同じテスト。考えた理由が当てはまらないとき、テストが何を示すかが分かります。'],
  },
  decoding: {
    en: ['Decoding', 'the last step, which reads the network’s score map and turns it into a list of boxes: max-pool, keep the best scores (top-k), look up their sizes (gather).'],
    ja: ['デコード', '最後の処理。ネットワークのスコアの地図を読み、ボックスの一覧に変えます。max-pool をかけ、スコアの高いものを残し (top-k)、その大きさを取り出します (gather)。'],
  },
  edge: {
    en: ['Edge', 'in an image, a line where brightness changes suddenly. In a LiDAR scan, a place where the distance jumps from one point to the next.'],
    ja: ['エッジ', '画像では明るさが急に変わる線。LiDAR のスキャンでは、隣の点との間で距離が急に変わる所。'],
  },
  extrinsic: {
    en: ['Extrinsic calibration', 'where one sensor sits and points relative to the other: a rotation and a shift. It turns a LiDAR point into a camera pixel.'],
    ja: ['外部パラメータのキャリブレーション', '一方のセンサーから見た、もう一方の位置と向き (回転と移動)。これで LiDAR の点を画像の画素に変えます。'],
  },
  featureMap: {
    en: ['Feature map', 'a grid of numbers inside the network. Each number says how strongly one learned pattern shows up at that place in the image.'],
    ja: ['特徴マップ', 'ネットワークの中にある数値の格子。学習したパターンが画像のその場所にどれだけ強く現れているかを表します。'],
  },
  fineTune: {
    en: ['Fine-tuning', 'training a finished network a little longer, here to recover after channels were removed.'],
    ja: ['ファインチューニング', '学習済みのネットワークをもう少し学習させること。ここでは、チャネルを減らして落ちた性能を戻すために行います。'],
  },
  focal: {
    en: ['Focal length (f)', 'how strongly the lens enlarges, given in pixels. An object’s size in the image is f × its real size / its distance.'],
    ja: ['焦点距離 (f)', 'レンズがどれだけ大きく写すかを画素で表した値。画像上の大きさは f × 実際の大きさ / 距離です。'],
  },
  fov: {
    en: ['Field of view', 'the angle the camera sees, here from the top edge of the image to the bottom edge.'],
    ja: ['画角', 'カメラに写る範囲の角度。ここでは画像の上端から下端まで。'],
  },
  head: {
    en: ['Head', 'the last part of a network, which turns what the earlier layers found into the answer. A flatten head puts all values into one long list and multiplies them by learned weights; a soft-argmax head reads positions (chapter 3).'],
    ja: ['ヘッド', 'ネットワークの最後の部分。前の層が見つけたものを答えに変えます。flatten ヘッドはすべての値を 1 列に並べて学習した重みを掛け、soft-argmax ヘッドは位置を読み取ります (第 3 章)。'],
  },
  heatmap: {
    en: ['Heatmap', 'a coarse grid laid over the image with one score per cell: how likely an object’s centre is there.'],
    ja: ['ヒートマップ', '画像に重ねた粗い格子。セルごとに、物体の中心がそこにある見込みをスコアで表します。'],
  },
  heldout: {
    en: ['Held-out drive', 'a recording that was not looked at while the method was built. Only such data shows whether the method works on something new.'],
    ja: ['未使用のドライブ', '手法を作る間は見なかった走行データ。新しい場面でも使えるかどうかは、こうしたデータでしか分かりません。'],
  },
  hue: {
    en: ['Hue, saturation', 'hue is which colour it is (red, green, blue); saturation is how strong the colour is. A grey table has almost no saturation.'],
    ja: ['色相、彩度', '色相は色の種類 (赤、緑、青など)、彩度は色の鮮やかさ。灰色のテーブルは彩度がほとんどありません。'],
  },
  int8: {
    en: ['fp32, INT8', 'two ways to store a number: a 32-bit decimal, or a whole number with only 256 possible values. INT8 is smaller and faster, but it rounds. Changing fp32 to INT8 is called quantising.'],
    ja: ['fp32、INT8', '数の表し方。fp32 は 32 ビットの小数、INT8 は 256 通りしかない整数です。INT8 は小さくて速い代わりに、値が丸められます。fp32 から INT8 に変えることを量子化と呼びます。'],
  },
  iou: {
    en: ['IoU', 'intersection over union: the area two boxes share, divided by the area they cover together. 1 is a perfect match, 0 no overlap.'],
    ja: ['IoU', '2 つのボックスが重なる面積を、両方で覆う面積で割った値。1 なら完全に一致、0 なら重なりなしです。'],
  },
  kitti: {
    en: ['KITTI, drive', 'KITTI is a public dataset recorded by a car with cameras and a LiDAR. A drive is one of its recordings, a frame one moment in it.'],
    ja: ['KITTI、ドライブ', 'KITTI は、カメラと LiDAR を載せた車で記録した公開データセット。ドライブはその 1 本の記録、フレームはその中の 1 つの時点です。'],
  },
  lidar: {
    en: ['LiDAR', 'a sensor that sends out laser pulses and times the echo. Each echo gives one point with its distance and direction.'],
    ja: ['LiDAR', 'レーザーを出し、反射が戻るまでの時間を測るセンサー。反射ごとに、距離と方向を持つ点が 1 つ得られます。'],
  },
  logits: {
    en: ['Logits, activations', 'activations are the values that flow between the layers of a network. Logits are the ones just before the softmax.'],
    ja: ['ロジット、活性値', '活性値はネットワークの層の間を流れる値。ロジットは softmax に入る直前の値です。'],
  },
  macs: {
    en: ['Multiply-adds', 'the number of multiply-and-add steps a network needs for one image, a common measure of its size in work.'],
    ja: ['積和演算', '画像 1 枚に必要な「掛けて足す」計算の回数。ネットワークの計算量の目安です。'],
  },
  map: {
    en: ['mAP', 'the mean of AP over all classes. With @[.5:.95] it is also the mean over ten IoU thresholds, so loose boxes cost points.'],
    ja: ['mAP', '全クラスの AP の平均。@[.5:.95] が付くと 10 個の IoU しきい値についても平均するので、ずれたボックスは減点されます。'],
  },
  maxpool: {
    en: ['Max-pool', 'replaces each cell by the largest value around it. A cell that does not change was the largest.'],
    ja: ['Max-pool', '各セルを、その周りで最も大きい値に置き換える処理。値が変わらなかったセルが最大のセルです。'],
  },
  median: {
    en: ['Median, p95', 'sort all errors: the median is the middle one, and 95 % of them are not larger than p95 (the 95th percentile).'],
    ja: ['中央値、p95', '誤差を小さい順に並べたとき、中央値は真ん中の値。p95 (95 パーセンタイル) は、95 % の誤差がそれ以下になる値です。'],
  },
  motionDistortion: {
    en: ['Motion distortion', 'the LiDAR moves while it turns, so the points of one sweep are measured from slightly different places and the scene comes out bent.'],
    ja: ['動きによる歪み', 'LiDAR は回っている間にも車と一緒に進みます。1 周の点が少しずつ違う場所から測られるので、形が歪みます。'],
  },
  nms: {
    en: ['NMS', 'non-maximum suppression: when several detections describe the same object, keep the best one and drop the others.'],
    ja: ['NMS', '同じ物体に複数の検出が付いたとき、最も良いものだけを残して他を捨てる処理。'],
  },
  onnx: {
    en: ['ONNX Runtime', 'a program that runs a finished network, here faster than PyTorch, the library it was trained with.'],
    ja: ['ONNX Runtime', '学習済みのネットワークを動かすプログラム。ここでは、学習に使ったライブラリ PyTorch より速く動きます。'],
  },
  opencv: {
    en: ['OpenCV', 'a library of classic image operations. Here a person wrote the rule (keep colourful pixels, take the largest blob); nothing is learned.'],
    ja: ['OpenCV', '古典的な画像処理のライブラリ。ここでは規則を人が書いています (色の鮮やかな画素を残し、最も大きい塊を選ぶ)。学習はしません。'],
  },
  opticalAxis: {
    en: ['Optical axis', 'the straight line out of the middle of the lens. A point on it lands in the centre of the image.'],
    ja: ['光軸', 'レンズの中心からまっすぐ前に伸びる線。この線の上にある点は画像の中央に写ります。'],
  },
  pinhole: {
    en: ['Pinhole formula', 'treats the lens as one tiny hole that light passes in straight lines. One pixel covers 2 × distance × tan(half the field of view) / image height in pixels.'],
    ja: ['ピンホールの式', 'レンズを、光がまっすぐ通る 1 つの小さな穴とみなす式。1 画素が覆う長さは、2 × 距離 × tan(画角の半分) / 画像の高さ (画素数) です。'],
  },
  pitchYaw: {
    en: ['Pitch, yaw, roll', 'the three ways to turn: tilting up or down, turning left or right, leaning to one side.'],
    ja: ['ピッチ、ヨー、ロール', '3 つの回転。上下の傾き、左右の向き、横への傾き。'],
  },
  pruning: {
    en: ['Pruning', 'removing the channels of a network that matter least, so there is less to compute.'],
    ja: ['枝刈り', 'ネットワークの中で影響の小さいチャネルを取り除き、計算を減らすこと。'],
  },
  radial: {
    en: ['Radial bias', 'an error that always points towards the image centre, or always away from it, and grows with the distance from the centre.'],
    ja: ['半径方向の偏り (バイアス)', 'いつも画像の中心に向かう、またはいつも中心から離れる向きに出る誤差。中心から遠いほど大きくなります。'],
  },
  randomisation: {
    en: ['Domain randomisation', 'giving every rendered training scene other colours and other light, so the network cannot rely on one look.'],
    ja: ['ドメインランダム化', '学習用のシーンをレンダリングするたびに色や光を変えること。1 つの見た目だけに頼れなくなります。'],
  },
  ransac: {
    en: ['RANSAC', 'picks a few points at random, lays a plane through them, counts how many other points lie close to it, repeats, and keeps the best plane. The points close to the plane are its inliers.'],
    ja: ['RANSAC', '点をいくつかランダムに選んで平面を通し、近くにある点を数えます。これを繰り返し、最も良い平面を残します。平面の近くにある点をインライアと呼びます。'],
  },
  rayCast: {
    en: ['Ray-cast model', 'a calculation that follows each laser beam in a straight line to the first surface it hits. It needs no robot and no full simulator.'],
    ja: ['レイキャストモデル', 'レーザーの線を 1 本ずつまっすぐ伸ばし、最初に当たる面を求める計算。ロボットも本格的なシミュレータも使いません。'],
  },
  photometric: {
    en: ['Photometric, geometric', 'photometric changes touch only the colours: brightness, contrast, gamma (how dark the mid-tones are), gain (one factor per colour channel), a little noise. Geometric changes move the picture: flip, shift.'],
    ja: ['測光、幾何', '測光の拡張は色だけを変えます。明るさ、コントラスト、ガンマ (中間の明るさの濃さ)、ゲイン (色のチャネルごとの倍率)、少しのノイズです。幾何の拡張は画像の位置を変えます (反転、平行移動)。'],
  },
  epoch: {
    en: ['Epoch', 'one pass of the training through all its images.'],
    ja: ['エポック', '学習画像すべてを 1 回ずつ使うこと。'],
  },
  radPerSecond: {
    en: ['rad/s', 'radians per second, the unit of turning speed. 1 rad/s is about 57° per second.'],
    ja: ['rad/s', 'ラジアン毎秒。回転の速さの単位で、1 rad/s は毎秒約 57° です。'],
  },
  recall: {
    en: ['Recall', 'the share of the real objects that were found.'],
    ja: ['再現率', '実際にある物体のうち、見つけた割合。'],
  },
  render: {
    en: ['Render', 'an image drawn by a simulator. The true position of every object is known, so nobody has to label it by hand.'],
    ja: ['レンダリング画像', 'シミュレータが描いた画像。すべての物体の正しい位置が分かっているので、人がラベルを付ける必要がありません。'],
  },
  scanRing: {
    en: ['Scan ring', 'the points one laser of the LiDAR measures while the sensor turns once.'],
    ja: ['スキャンリング', 'センサーが 1 回転する間に、LiDAR の 1 本のレーザーが測る点の列。'],
  },
  seed: {
    en: ['Training seed', 'the number that starts the random choices of a training run. Another seed gives a slightly different network.'],
    ja: ['学習シード', '学習中のランダムな選択の出発点になる数。シードを変えると、少し違うネットワークになります。'],
  },
  scalar: {
    en: ['Fitted scalar', 'one number, found from the training images, by which every answer is multiplied to remove a steady error.'],
    ja: ['フィットしたスカラー', '学習画像から求めた 1 つの数。すべての答えにこれを掛けて、いつも同じ向きに出る誤差を消します。'],
  },
  softmax: {
    en: ['Softmax', 'turns a list of numbers into shares that add up to 1; the larger the number, the larger its share.'],
    ja: ['Softmax', '数の列を、合計が 1 になる割合に変えます。大きい数ほど割合も大きくなります。'],
  },
  softargmax: {
    en: ['Soft-argmax', 'the average of all positions, each weighted by its softmax share. The answer can lie between two cells.'],
    ja: ['Soft-argmax', '各位置を softmax の割合で重み付けした平均。答えはセルとセルの間にも置けます。'],
  },
  stamp: {
    en: ['Time stamp', 'the time a computer writes next to a measurement. It can be later than the moment the sensor really measured.'],
    ja: ['タイムスタンプ', 'コンピュータが計測値に付ける時刻。センサーが実際に測った瞬間より遅いことがあります。'],
  },
  sweep: {
    en: ['Sweep', 'one full turn of the LiDAR. The first and the last point of a sweep are measured at different times.'],
    ja: ['スイープ', 'LiDAR の 1 回転。最初の点と最後の点では、測った時刻が違います。'],
  },
  thread: {
    en: ['Thread', 'one worker of the CPU. More threads share the work, but the rest of the robot’s software needs them too.'],
    ja: ['スレッド', 'CPU の作業の単位。増やすと計算を分担できますが、ロボットの他のソフトウェアも同じ CPU を使います。'],
  },
  validation: {
    en: ['Validation images', 'images kept out of training and used only to measure the error.'],
    ja: ['検証画像', '学習には使わず、誤差を測るためだけに取っておく画像。'],
  },
  interval: {
    en: ['95 % interval', 'the range the result stays in for 95 % of repeats with redrawn data. If it does not contain zero, chance alone is an unlikely reason.'],
    ja: ['95 % 区間', 'データを引き直して計算を繰り返したとき、結果の 95 % が入る範囲。0 を含まなければ、偶然だけでは説明しにくい差です。'],
  },
} as const satisfies Record<string, Entry>

export type WordId = keyof typeof WORDS

export const WORDS_OF: Record<ChapterId, readonly WordId[]> = {
  camera: ['pinhole', 'fov', 'opencv', 'scalar', 'cnn', 'median', 'validation'],
  detect: ['opencv', 'hue', 'scalar', 'cnn', 'head', 'median', 'radial', 'onnx', 'thread', 'validation', 'seed', 'interval'],
  keypoints: ['featureMap', 'argmax', 'softmax', 'softargmax', 'head', 'median', 'int8', 'logits', 'radial', 'calibImages'],
  map: ['box', 'classical', 'iou', 'recall', 'ap', 'map', 'validation'],
  peaks: ['heatmap', 'maxpool', 'confidence', 'nms', 'decoding', 'validation', 'int8'],
  real: ['render', 'randomisation', 'classIgnored', 'confidence', 'iou', 'ap', 'map', 'augmentation', 'control', 'seed', 'interval'],
  int8: ['int8', 'logits', 'calibImages', 'pruning', 'fineTune', 'cnn', 'macs', 'classical', 'onnx', 'thread', 'decoding', 'map'],
  fusion: ['lidar', 'extrinsic', 'pitchYaw', 'focal', 'opticalAxis', 'edge', 'kitti'],
  box: ['lidar', 'box', 'pitchYaw', 'focal', 'median', 'kitti'],
  search: ['extrinsic', 'pitchYaw', 'edge', 'scanRing', 'heldout', 'sweep', 'motionDistortion', 'control', 'interval'],
  ground: ['lidar', 'ransac', 'pitchYaw', 'rayCast', 'median', 'kitti'],
  augment: ['augmentation', 'randomisation', 'photometric', 'render', 'map', 'recall', 'epoch', 'seed'],
  clock: ['stamp', 'lidar', 'sweep', 'edge', 'radPerSecond', 'control', 'interval', 'kitti'],
}
