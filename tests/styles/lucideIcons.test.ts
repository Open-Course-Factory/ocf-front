/**
 * Icons are drawn with lucide. A FontAwesome class creeping back anywhere in
 * src is what this catches.
 */
import { readFileSync, globSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

/**
 * The FontAwesome icons allowed to stay. Never add one without a reason here.
 * Brand marks: lucide has no brand icons, so the distribution logos
 * (utils/distributionBrand.ts, drawn by MachineTile's `brand`), GitLab on
 * Legal and Stripe in PlanConfigModal keep FontAwesome's.
 */
const BRAND_MARKS = ['fa-ubuntu', 'fa-debian', 'fa-fedora', 'fa-redhat', 'fa-suse', 'fa-linux', 'fa-gitlab', 'fa-stripe-s']

/** Files another open branch rewrites; each leaves this list once it is redrawn there. */
const REDRAWN_ELSEWHERE = [
  'src/components/Pages/SubscriptionPlans.vue',
  'src/components/Modals/AdminAssignPlanModal.vue',
  'src/components/Modals/AdminOrgPlanModal.vue'
]

// A class name, not FontAwesome's own CSS variables (--fa-width).
const FA_CLASS = /(?<![\w-])fa-[a-z][a-z-]*/g

const SOURCES = globSync('src/**/*.{vue,ts,js,css,html}').filter(file => !REDRAWN_ELSEWHERE.includes(file))

describe('lucide icons', () => {
  it('finds the source files', () => {
    expect(SOURCES.length).toBeGreaterThan(100)
  })

  it.each(SOURCES)('%s draws no FontAwesome icon but a brand mark', file => {
    const classes = readFileSync(file, 'utf8').match(FA_CLASS) ?? []

    expect(classes.filter(name => !BRAND_MARKS.includes(name))).toEqual([])
  })
})
