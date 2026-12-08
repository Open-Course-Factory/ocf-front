/**
 * A shared challenge link speaks the sharer's language: an English page adds
 * lang=en, which ocf-core reads for the preview card and the page for its
 * text. A French link stays as it always was, with no parameter.
 */
import { describe, it, expect } from 'vitest'
import { challengeShareUrl } from '../../src/services/domain/challenges/publicChallengeService'
import { COMPANY } from '../../src/config/company'

const base = `${COMPANY.website}/challenges/7`

describe('challengeShareUrl', () => {
  it('keeps a French link without a language', () => {
    expect(challengeShareUrl(7, undefined, 'fr')).toBe(base)
    expect(challengeShareUrl(7, 'a+b/c', 'fr')).toBe(`${base}?r=a%2Bb%2Fc`)
  })

  it('adds lang=en to an English link, with or without a result', () => {
    expect(challengeShareUrl(7, undefined, 'en')).toBe(`${base}?lang=en`)
    expect(challengeShareUrl(7, 'a+b/c', 'en')).toBe(`${base}?r=a%2Bb%2Fc&lang=en`)
  })
})
