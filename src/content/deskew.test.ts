import { describe, expect, it } from 'vitest'
import src from '../SearchDeskew.tsx?raw'
import near from '../data/search/score_optimum_both_near15.json'
import cw from '../data/search/deskew_0002_both_spin1.json'
import wrong from '../data/search/deskew_0002_both_spin-1.json'
import nearCw from '../data/search/deskew_0002_both_near15_spin1.json'
import nearWrong from '../data/search/deskew_0002_both_near15_spin-1.json'
import { DESKEW, DESKEW_SPEED, FAR_YAW, FIXES, NEAR_M, SPIN, SPIN_DECIDING, SPIN_PAIRS, SPIN_PARKED, deskew, spin } from './deskew'

describe('sweep motion correction on drive 0002 (camera-lidar-perception runs/deskew_0002_both_*.json)', () => {
  it('six rows as the source README prints them: yaw and pitch found, mean +- spread', () => {
    expect(DESKEW.map((r) => `${r.range} ${r.fix}: ${r.yaw[0].toFixed(2)} ${r.yaw[1].toFixed(2)} | ${r.pitch[0].toFixed(2)} ${r.pitch[1].toFixed(2)}`)).toEqual([
      'all none: -0.33 0.73 | 0.01 0.21',
      'all cw: -0.18 0.78 | 0.01 0.20',
      'all wrong: -0.39 0.69 | 0.02 0.22',
      'near none: -0.17 0.10 | -1.31 0.43',
      'near cw: 0.28 0.51 | -1.30 0.40',
      'near wrong: -0.47 0.33 | -1.34 0.38',
    ])
  })
  it('each file is the setting its row names', () => {
    expect([cw.deskew_spin, wrong.deskew_spin, nearCw.deskew_spin, nearWrong.deskew_spin]).toEqual([1, -1, 1, -1])
    expect([cw.max_range_m, wrong.max_range_m, near.max_range_m, nearCw.max_range_m, nearWrong.max_range_m]).toEqual([null, null, 15, 15, 15])
    for (const f of [cw, wrong, near, nearCw, nearWrong]) expect([f.edges, f.frame_step, f.grid_deg]).toEqual(['both', 10, [-2.5, 2.5, 0.1]])
    expect(NEAR_M).toBe(15)
    expect(DESKEW.every((r) => r.subsets === 10)).toBe(true)
  })
  it('what the note claims: 10.4 m/s is 1.0 m per sweep; the timing moves yaw by less than the spread; near-only is not rescued', () => {
    expect(DESKEW_SPEED.toFixed(1)).toBe('10.4')
    expect((DESKEW_SPEED * 0.1).toFixed(1)).toBe('1.0')
    const all = FIXES.map((f) => deskew('all', f).yaw)
    const means = all.map(([m]) => m)
    expect(Math.max(...means) - Math.min(...means)).toBeLessThan(Math.min(...all.map(([, s]) => s)) / 3)
    expect(Math.abs(deskew('near', 'cw').pitch[0] - deskew('near', 'none').pitch[0])).toBeLessThan(0.05)
    expect(deskew('near', 'cw').yaw[1]).toBeGreaterThan(deskew('near', 'none').yaw[1])
    expect(src).toContain('So this search cannot tell whether the correction helps')
    expect(src).toContain('この探索では判断できません')
  })
  it('the note names the moment the source moves the points to: the scan stamp (clp/deskew.py), not the later camera stamp', () => {
    expect(src).toContain('to the scan’s time stamp (the moment the scanner faces forward)')
    expect(src).toContain('スキャンのタイムスタンプ (スキャナーが正面を向いた瞬間) に合わせる')
    expect(src).not.toMatch(/trigger time|撮影時刻/)
  })
  it('one subset, the same in all three rows, makes most of the spread: the other nine scatter by less than 0.2 deg', () => {
    expect(FAR_YAW).toEqual([-2.5, -2.5, -2.4])
    for (const f of FIXES) {
      const yaws = deskew('all', f).yaws
      expect(yaws.map((y, i) => (Math.abs(y) > 1 ? i : -1)).filter((i) => i >= 0)).toEqual([7])
      const rest = yaws.filter((_, i) => i !== 7)
      const m = rest.reduce((a, y) => a + y) / rest.length
      expect(Math.sqrt(rest.reduce((a, y) => a + (y - m) ** 2, 0) / rest.length)).toBeLessThan(0.2)
    }
  })
})

describe('spin direction (camera-lidar-perception runs/spin_check.json)', () => {
  it('rows as the source README prints them: clockwise, none, counter-clockwise', () => {
    expect(SPIN_DECIDING.map(spin).map((d) => `${d.drive} ${d.speed.toFixed(1)} ${d.yawRate.toFixed(2)} | ${d.cw.toFixed(1)} ${d.none.toFixed(1)} ${d.ccw.toFixed(1)}`)).toEqual([
      '0002 10.4 0.04 | 48.4 49.2 51.6',
      '0001 9.7 0.01 | 41.3 41.8 42.8',
      '0013 11.7 0.02 | 51.7 52.9 55.5',
      '0046 3.7 0.19 | 40.0 63.2 85.2',
    ])
    expect([SPIN.length, SPIN_PAIRS]).toEqual([7, 20])
  })
  it('the rule holds: clockwise is the lowest point of the curve and both intervals stay below 0 on all four drives', () => {
    for (const d of SPIN_DECIDING.map(spin)) {
      expect(d.best).toBe(1)
      expect(d.cwMinusNone.ci95[1]).toBeLessThan(0)
      expect(d.cwMinusCcw.ci95[1]).toBeLessThan(0)
    }
  })
  it('parked: the three corrections agree within 0.05 mm, and both intervals include 0', () => {
    for (const d of SPIN_PARKED.map(spin)) {
      expect(d.speed).toBeLessThan(0.05)
      expect(Math.max(d.cw, d.none, d.ccw) - Math.min(d.cw, d.none, d.ccw)).toBeLessThan(0.05)
      for (const c of [d.cwMinusNone.ci95, d.cwMinusCcw.ci95]) expect(c[0] < 0 && c[1] > 0).toBe(true)
    }
  })
  it('the text states the measured result in both languages, and no longer calls it open', () => {
    expect(src).toContain('Clockwise, seen from above, fits best on all four drives')
    expect(src).toContain('4 本のドライブすべてで、上から見て時計回りが最もよく合いました')
    expect(src).not.toContain('not settled here')
    expect(src).not.toContain('ここでは解決していません')
    const gain = ['0002', '0001', '0013'].map((d) => spin(d).none - spin(d).cw)
    expect([Math.min(...gain).toFixed(1), Math.max(...gain).toFixed(1), (spin('0046').none - spin('0046').cw).toFixed(1)]).toEqual(['0.5', '1.1', '23.1'])
  })
})
