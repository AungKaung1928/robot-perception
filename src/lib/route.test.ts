import { describe, expect, it } from 'vitest'
import { CHAPTER_IDS, neighbours, pageKey, parseRoute } from './route'

describe('parseRoute', () => {
  it('opens every chapter by its id', () => {
    for (const id of CHAPTER_IDS) expect(parseRoute(`#/${id}`)).toBe(id)
  })
  it('returns the overview for empty, bare or unknown hashes', () => {
    for (const h of ['', '#', '#/', '#/nope', '#camera', '#/camera/2', '#/CAMERA']) expect(parseRoute(h)).toBeNull()
  })
})

describe('neighbours', () => {
  it('links each chapter to the ones before and after, and the ends to the overview (null)', () => {
    expect(neighbours('camera')).toEqual([null, 'detect'])
    expect(neighbours('map')).toEqual(['keypoints', 'peaks'])
    expect(neighbours('int8')).toEqual(['real', 'fusion'])
    expect(neighbours('fusion')).toEqual(['int8', 'box'])
    expect(neighbours('box')).toEqual(['fusion', 'search'])
    expect(neighbours('search')).toEqual(['box', 'ground'])
    expect(neighbours('ground')).toEqual(['search', 'augment'])
    expect(neighbours('augment')).toEqual(['ground', 'clock'])
    expect(neighbours('clock')).toEqual(['augment', null])
  })
  it('walks every chapter exactly once going forward', () => {
    const seen = []
    for (let id: (typeof CHAPTER_IDS)[number] | null = 'camera'; id; id = neighbours(id)[1]) seen.push(id)
    expect(seen).toEqual([...CHAPTER_IDS])
  })
})

describe('pageKey', () => {
  it('left / right walk the chapters and end on the overview', () => {
    expect([pageKey('ArrowRight', 'map'), pageKey('ArrowLeft', 'map')]).toEqual(['#/peaks', '#/keypoints'])
    expect([pageKey('ArrowLeft', 'camera'), pageKey('ArrowRight', 'clock')]).toEqual(['#/', '#/'])
  })
  it('on the overview right opens chapter 1; left and H do nothing', () => {
    expect(['ArrowRight', 'ArrowLeft', 'h'].map((k) => pageKey(k, null))).toEqual(['#/camera', null, null])
  })
  it('H opens the overview and L switches the language, with Caps Lock too', () => {
    expect(['h', 'H', 'l', 'L'].map((k) => pageKey(k, 'map'))).toEqual(['#/', '#/', 'lang', 'lang'])
  })
  it('leaves every other key to the browser', () => {
    expect([' ', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', '1'].map((k) => pageKey(k, 'map'))).toEqual(Array(6).fill(null))
  })
})
