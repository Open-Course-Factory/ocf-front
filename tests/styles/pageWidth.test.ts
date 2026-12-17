/**
 * Every page is as wide as the others: PageFrame alone sets the width and the
 * margins of a page. A page that picks its own is what made "Mes labs" narrower
 * than "Mes machines".
 */
import { readFileSync, globSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const read = (file: string) => readFileSync(file, 'utf8')
const WIDE = /^\s+max-width:\s*(1\d{3}px|var\(--container-max-width\))/m

/**
 * Not redesigned yet. Take a file out when it moves to PageFrame; never add one.
 * The public site's pages have no application frame around them.
 */
const OWN_WIDTH = [
  'src/components/Challenges/ChallengeResult.vue', 'src/components/Challenges/PublicChallengeShell.vue',
  'src/components/Pages/PublicChallenge.vue', 'src/components/Pages/PublicChallenges.vue', 'src/components/Pages/Help.vue',
  'src/components/Debug/FeatureFlagsDebug.vue', 'src/components/UI/ImpersonationBanner.vue', 'src/components/UI/SettingsPageWrapper.vue',
  'src/components/Pages/Admin/AdminDashboard.vue', 'src/components/Pages/Admin/AdminObservability.vue', 'src/components/Pages/Admin/AdminOrganizations.vue',
  'src/components/Pages/Admin/BulkImportAdmin.vue', 'src/components/Pages/Admin/InvoiceCleanup.vue', 'src/components/Pages/Admin/Security.vue',
  'src/components/Pages/Admin/TerminalMetrics.vue', 'src/components/Pages/BatchDetails.vue', 'src/components/Pages/BulkLicensePurchase.vue',
  'src/components/Pages/ChapterDetails.vue', 'src/components/Pages/CourseDetails.vue', 'src/components/Pages/GroupHierarchyEditor.vue',
  'src/components/Pages/LicenseManagementDashboard.vue', 'src/components/Pages/SectionDetails.vue', 'src/components/Pages/SubscriptionDashboard.vue',
  'src/components/Pages/SubscriptionPlansCustomer.vue', 'src/components/Pages/UserSettings.vue'
]

describe('the width of a page', () => {
  it('is set by PageFrame, not by the page', () => {
    const own = globSync('src/components/**/*.vue').filter(file => WIDE.test(read(file))).sort()

    expect(own).toEqual([...OWN_WIDTH].sort())
  })

  it.each(['Pages/MyLabs', 'Pages/MyMachines', 'Pages/MachineHistory', 'Pages/MachineTemplates', 'Pages/MachineTemplateEditor', 'Pages/MyClasses', 'Class/ClassLayout', 'Debug/DesignSystemAudit'])('%s is in the frame, and leaves its margins to it', page => {
    const source = read(`src/components/${page}.vue`)
    const frame = /\n<template>\s*(?:<!--[\s\S]*?-->\s*)*<PageFrame [^>]*class="([\w-]+)"/.exec(source)

    expect(frame, 'PageFrame is the root').not.toBeNull()
    for (const [, rules] of source.matchAll(new RegExp(`\\.${frame![1]} \\{([^}]*)\\}`, 'g'))) {
      expect(rules).not.toMatch(/padding|margin|width/)
    }
  })
})
