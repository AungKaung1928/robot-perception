import { describe, expect, it } from 'vitest'
import fusionSrc from '../FusionChapter.tsx?raw'
import groundSrc from '../GroundChapter.tsx?raw'
import searchSrc from '../SearchChapter.tsx?raw'
import { CORRECTED, CORRECTED_ON, WAS } from './corrected'

describe('the dated correction lines of chapters 8, 10 and 11', () => {
  it('says the date, the old and the new value in both languages', () => {
    expect([CORRECTED_ON, WAS.pitchSeen, WAS.yawDrives]).toEqual(['2026-12-31', 55, 4])
    expect(CORRECTED.fusion.en).toContain('is seen in 47 % of the frames; it was 55 %.')
    expect(CORRECTED.fusion.ja).toContain('47 % です (訂正前は 55 %)')
    expect(CORRECTED.search.en).toContain('on 3 of 5 drives; it was 4. The motion correction below no longer shows an effect')
    expect(CORRECTED.search.ja).toContain('5 本中 3 本です (訂正前は 4 本)。下の動きの補正は')
    expect(CORRECTED.ground.en).toContain('now 212 at 1° and 1,204 at 3°; they were 219 and 1,211.')
    expect(CORRECTED.ground.en).toContain('differ by at most 4.')
    expect(CORRECTED.ground.ja).toContain('1° で 212 個、3° で 1,204 個です (訂正前は 219 個と 1,211 個)')
    for (const c of Object.values(CORRECTED)) for (const line of [c.en, c.ja]) expect(line).toContain(CORRECTED_ON)
  })
  it('is on the pages', () => {
    expect(fusionSrc).toContain('id="fu-corrected">{CORRECTED.fusion[lang]}')
    expect(searchSrc).toContain('id="sr-corrected">{CORRECTED.search[lang]}')
    expect(groundSrc).toContain('id="gr-corrected">{CORRECTED.ground[lang]}')
  })
})
