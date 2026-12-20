/** The blank systems a browser-only plan may still run on our servers. */
import { describe, it, expect } from 'vitest'
import { isTrialDistribution } from '../../src/utils/subscriptionHelpers'

describe('isTrialDistribution', () => {
  const plan = { trial_distributions: ['alpine'] }

  it('covers the distribution named in the trial exactly, as ocf-core stores it, nothing else', () => {
    expect(['alpine', 'Alpine', 'alpine-3.22', 'alpinex', 'debian'].map(name => isTrialDistribution(plan, name)))
      .toEqual([true, false, false, false, false])
  })

  it('covers none without a trial', () => {
    expect(isTrialDistribution({ trial_distributions: [] }, 'alpine')).toBe(false)
    expect(isTrialDistribution(null, 'alpine')).toBe(false)
  })
})
