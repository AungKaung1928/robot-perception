import { describe, expect, it } from 'vitest'
import readme from '../../README.md?raw'
import src from '../ClockChapter.tsx?raw'
import raw from '../data/search/time_check.json'
import { ALL, CARD, DRIVES, STAMP_MS, SWEEP_MS, TAUS, atEdge, drive, during, lowest } from './clock'
import { VALUE } from './overview'
import { WORDS, WORDS_OF } from './words'

describe('which stamp is the moment in the picture (camera-lidar-perception runs/time_check.json)', () => {
  it('the picture stamp is 10.5 ms after the scan stamp; at it the match is worse on both turning drives, intervals above zero', () => {
    expect(STAMP_MS).toBe(10.5)
    expect([ALL.usable, ALL.drives, ALL.frames]).toEqual([2, 5, 603])
    expect(DRIVES.filter((d) => d.turning).map((d) => [d.id, d.worse.toFixed(2), ...d.ci95.map((v) => v.toFixed(2))])).toEqual([['0005', '0.08', '0.05', '0.10'], ['0046', '0.10', '0.05', '0.16']])
  })
  it('the stored summary follows from the stored curves: best times, differences, frame-weighted mean, mean of the control', () => {
    for (const d of DRIVES) {
      const at = (c: typeof d.same) => c.find((p) => p.score === lowest(c))!.t
      expect([at(d.same), at(d.next)]).toEqual([d.best, d.bestNext])
      const [a, b] = [0, STAMP_MS].map((t) => d.same.find((p) => p.t === t)!.score)
      expect(Math.abs(b - a - d.worse)).toBeLessThan(2e-4)
    }
  })
  it('the control finds the next picture about one sweep later on the turning drives only; the mean over all five is not quoted', () => {
    for (const d of DRIVES) expect(d.turning && Math.abs(d.bestNext - d.best - SWEEP_MS) <= 5).toBe(d.turning)
    expect(src).not.toMatch(/ALL\.(worse|control|ci95)/)
  })
  it('only the turning drives 0005 and 0046 have their best times inside the range; the straight ones start at 60 ms', () => {
    expect(DRIVES.filter((d) => d.turning).map((d) => [d.id, d.best, d.bestNext])).toEqual([['0005', 0, 105], ['0046', 0, 100]])
    for (const d of DRIVES) expect(atEdge(d.bestNext, d.next)).toBe(!d.turning)
    expect(DRIVES.filter((d) => !d.turning).map((d) => d.bestNext)).toEqual([60, 60, 60])
    expect(raw.tau_next_ms[0]).toBe(60)
  })
  it('drive 0046 in 10.5 ms: 3.9 cm, 0.11 degrees, 1.4 px', () => {
    const c = during(drive('0046'), STAMP_MS)
    expect([c.cm.toFixed(1), c.deg.toFixed(2), c.px.toFixed(1)]).toEqual(['3.9', '0.11', '1.4'])
  })
  it('every slider stop is a measured time, and every curve fits the plot (1.2 px)', () => {
    expect(TAUS).toEqual(Array.from({ length: 21 }, (_, i) => -40 + 5 * i))
    for (const c of DRIVES.flatMap((d) => [d.same, d.next])) expect(Math.max(...c.map((p) => p.score)) - lowest(c)).toBeLessThan(1.2)
  })
  it('card and README row', () => {
    const [a, b] = DRIVES.filter((d) => d.turning).map((d) => d.worse.toFixed(2))
    expect(VALUE.clock).toBe('2 / 5')
    expect(CARD).toBe(VALUE.clock)
    expect(readme).toContain(`| 13. Which moment is this? | ${VALUE.clock} drives that show which of two time stamps, ${STAMP_MS} ms apart, is the moment in the picture: the ones where the car turns (the scan's stamp; at the picture's own stamp the edges match ${a} and ${b} px worse; real KITTI drives) |`)
  })
})

describe('words of a chapter', () => {
  it('every term is used by a chapter, listed once per chapter, and written in both languages', () => {
    const used = Object.values(WORDS_OF)
    expect(new Set(used.flat())).toEqual(new Set(Object.keys(WORDS)))
    for (const ids of used) expect(new Set(ids).size).toBe(ids.length)
    for (const w of Object.values(WORDS)) {
      expect(w.en[1]).toMatch(/\.$/)
      expect(w.ja[1]).toMatch(/[\u3040-\u30ff].*。$/)
    }
  })
})
