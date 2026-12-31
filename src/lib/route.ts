// Chapter order is the reading order; every chapter list in the app is keyed by these ids.
export const CHAPTER_IDS = ['camera', 'detect', 'keypoints', 'map', 'peaks', 'real', 'int8', 'fusion', 'box', 'search', 'ground', 'augment', 'clock'] as const
export type ChapterId = (typeof CHAPTER_IDS)[number]

// "#/<chapter>" opens that chapter; anything else (empty, "#/", unknown id) is the overview, returned as null.
export function parseRoute(hash: string): ChapterId | null {
  const id = hash.match(/^#\/([a-z0-9]+)$/)?.[1]
  return CHAPTER_IDS.find((c) => c === id) ?? null
}

// Page-wide keys: left / right change the chapter (from the overview, right opens chapter 1), H opens the overview,
// L switches the language. Returns the new address, 'lang', or null for every other key.
export function pageKey(key: string, open: ChapterId | null): `#/${string}` | 'lang' | null {
  const k = key.toLowerCase()
  if (k === 'l') return 'lang'
  if (open === null) return k === 'arrowright' ? `#/${CHAPTER_IDS[0]}` : null
  if (k === 'h') return '#/'
  const [prev, next] = neighbours(open)
  return k === 'arrowleft' ? `#/${prev ?? ''}` : k === 'arrowright' ? `#/${next ?? ''}` : null
}

// Previous / next chapter, or the overview past either end.
export function neighbours(open: ChapterId): [ChapterId | null, ChapterId | null] {
  const i = CHAPTER_IDS.indexOf(open)
  return [CHAPTER_IDS[i - 1] ?? null, CHAPTER_IDS[i + 1] ?? null]
}
