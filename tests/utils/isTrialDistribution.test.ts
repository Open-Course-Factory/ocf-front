/** The blank systems a browser-only plan may still run on our servers. */
import { describe, it, expect } from 'vitest'
import { isTrialDistribution } from '../../src/utils/subscriptionHelpers'

describe('isTrialDistribution', () => {
  const plan = { trial_distributions: ['alpine'] }

  it('covers the distribution named in the trial and its versions, nothing else', () => {
    expect(['alpine', 'alpine-3.22', 'Alpine-3.22', 'alpinex', 'debian-13'].map(name => isTrialDistribution(plan, name)))
      .toEqual([true, true, true, false, false])
  })

  it('covers none without a trial', () => {
    expect(isTrialDistribution({ trial_distributions: [] }, 'alpine-3.22')).toBe(false)
    expect(isTrialDistribution(null, 'alpine-3.22')).toBe(false)
  })
})
