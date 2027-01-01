# Robot Perception

*From pixels to pose*

[![CI](https://github.com/AungKaung1928/robot-perception/actions/workflows/ci.yml/badge.svg)](https://github.com/AungKaung1928/robot-perception/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/AungKaung1928/robot-perception)](LICENSE)

How a robot turns camera pixels into object positions, in thirteen chapters. Every number is measured, except the chapter 1 pixel size (a formula). English and Japanese.

**Live: https://pixels-to-pose.vercel.app**

<img src="docs/media/pixel-fall.gif" width="720" alt="Ray journey projects the detected box centres onto a table. Inspect zooms in on each detection. Paint switch reveals extra peaks on patterned objects.">

Follow the red line in **Ray journey** from the camera image to the table. **Inspect** shows the largest error in the plain scene, 40.9 mm on an object that is 39 % hidden.

Drag the divider in **Paint switch** to compare the same six objects. With plain paint the detector finds 6 peaks. With patterned paint it finds 15. [All 8 steps](https://pixels-to-pose.vercel.app/?view=steps) shows how the network turns pixels into positions.

Over 2,000 rendered test pictures the median position error is 5.27 mm, and 5.29 mm with perfect boxes. Even perfect boxes leave about 5 mm of error when projecting their centres onto a flat plane.

In chapter 2, a 27k-parameter soft-argmax head finds the cube in rendered pictures to 0.59 mm median error.

| Chapter | Number on its card |
|---|---|
| 1. How big is one pixel? | 2.72 mm/px: width one pixel covers on the cube-centre plane 0.42 m from the lens, 128 px (computed from the pinhole formula, not measured) |
| 2. Classical or learned? | 0.76 → 0.59 mm median error, OpenCV with one scalar fitted on training data → learned (OpenCV without it: 3.19 mm, same validation split). Corrected 2026-12-23: a half-pixel error had made the OpenCV number 1.91 mm. The learned head is ahead with all 5 training seeds (0.51 to 0.68 mm) |
| 3. Ask for a coordinate | 0.75 → 0.59 mm median error, flatten head → soft-argmax (as 8-bit integers the same network gets 1.03 mm, worse than the OpenCV baseline; 0.68 mm with the soft-argmax kept in float) |
| 4. What mAP sees | 0.69 / 0.14 AP50 / mAP for a 7 px box shift |
| 5. Max-pool is the NMS | 0.18 ms to decode peaks with a max-pool |
| 6. Same detector, real photos | 0.91 → 0.006 mAP, renders → real photos (0.015 after training on textured renders: better, still not usable; on the photos 353 of the 398 confident detections are called box, 264 of them on no object) |
| 7. Shrink the detector | 2.6× faster with INT8, one CPU thread (pruning half the channels leaves 49 % of the multiply-adds and still 63 % of the time) |
| 8. One degree off | 12.6 px shift of far LiDAR points in the image for 1° of pitch error (real KITTI drive; a label-free edge check sees +1° in 93 % of frames and −1° in 44 %, because its score is lower at −1° than at the true calibration) |
| 9. What the box keeps | 59 % of a far object's LiDAR points still land in its camera box at 2° of yaw error (78 % under 20 m; real KITTI drive) |
| 10. Find the error without labels | 0 / 3 held-out drives where a label-free search found the pitch calibration within 0.3° (yaw within 0.2°: 2 of 3; real KITTI drives) |
| 11. Where is the ground? | 0.82–0.84 of the ground points are ground for both a fixed height cut and a fitted plane (6 real KITTI LiDAR scans; the plane fit takes 69–94 ms a scan, the cut 0.40–0.67 ms) |
| 12. Augment or randomise? | 0.15 → 0.52 mAP on randomised renders when a detector trained on one fixed look gets photometric augmentation; training on randomised renders gives 0.87 (8 detectors, one budget, one seed) |
| 13. Which moment is this? | 2 / 5 drives that show which of two time stamps, 10.5 ms apart, is the moment in the picture: the ones where the car turns (the scan's stamp; at the picture's own stamp the edges match 0.08 and 0.10 px worse; real KITTI drives) |

The numbers come from [mujoco-cube-pose-cnn](https://github.com/AungKaung1928/mujoco-cube-pose-cnn), [mujoco-clutter-detect](https://github.com/AungKaung1928/mujoco-clutter-detect) and, for chapters 8 to 10 and 13, [camera-lidar-perception](https://github.com/AungKaung1928/camera-lidar-perception) (real KITTI raw data), for chapter 11 [go2-perception-pipeline](https://github.com/AungKaung1928/go2-perception-pipeline) (real KITTI scans and a ray-cast model), plus Levine et al. 2016 (spatial softmax, [arXiv 1504.00702](https://arxiv.org/abs/1504.00702)) and Zhou et al. 2019 (CenterNet, [arXiv 1904.07850](https://arxiv.org/abs/1904.07850)). Tests keep the page, this README and the data in agreement; every file in `src/data` is a byte copy of a run file in those repos, and CI compares each one with its source at a pinned commit (`scripts/sources.mjs`).

## Run it

Node 22, no GPU.

```bash
git clone https://github.com/AungKaung1928/robot-perception.git
cd robot-perception
npm ci          # first time only
npm run dev     # http://localhost:5173
```

Checks: `npm test`, `npm run lint`, `npm run build`. The two browser checks, `node scripts/verify.mjs` and `node scripts/keys.mjs`, need the build and a Chrome (`CHROME=/path/to/chrome` if it is not on PATH): [docs/FEATURES.md](docs/FEATURES.md).

MIT licence.
