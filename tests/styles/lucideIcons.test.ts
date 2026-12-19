/**
 * The shared components and the redesigned pages draw their icons with lucide.
 * A FontAwesome class creeping back into one of them is what this catches.
 */
import { readFileSync, globSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const LUCIDE_ONLY = [
  'src/components/UI/Button.vue', 'src/components/Modals/BaseModal.vue', 'src/components/Common/EmptyState.vue',
  'src/components/UI/ToastContainer.vue', 'src/components/UI/ErrorAlert.vue', 'src/components/UI/ImpersonationBanner.vue',
  'src/components/Auth/EmailVerificationBanner.vue', 'src/components/Common/AdminBadge.vue',
  'src/composables/useStatusFormatters.ts', 'src/composables/useEndStateConfig.ts',
  'src/utils/scenarioDisplay.ts', 'src/utils/scenarioOutline.ts',
  'src/stores/usageMetrics.ts', 'src/stores/subscriptionPlans.ts', 'src/stores/helpRegistry.ts',
  'src/components/Terminal/ScenarioPanel.vue', 'src/components/Terminal/TerminalEndStateOverlay.vue',
  'src/components/Terminal/EndStateBanner.vue', 'src/components/Terminal/SessionPausedBanner.vue',
  'src/components/Terminal/ScenarioProvisioningOverlay.vue', 'src/components/Terminal/SupervisionViewer.vue',
  'src/components/Terminal/SessionComposer.vue', 'src/components/Menus/TopMenu.vue',
  'src/components/Pages/MyMachines.vue', 'src/components/Pages/MachineHistory.vue',
  'src/components/Pages/Legal.vue', 'src/components/Pages/Privacy.vue', 'src/components/Pages/Help.vue',
  'src/components/Pages/ScenarioEditor.vue',
  ...globSync('src/components/ScenarioEditor/*.vue'),
  ...globSync('src/help/*.ts')
]

/**
 * Brand marks: lucide has none. They wait for the decision on how to draw them.
 * MyMachines' template tiles go through MachineTile, whose icon is the
 * distribution's brand mark, so its kind icons follow that decision.
 */
const BRAND_MARKS: Record<string, string[]> = {
  'src/components/Pages/Legal.vue': ['fa-gitlab'],
  'src/components/Pages/MyMachines.vue': ['fa-server']
}

describe('lucide icons', () => {
  it.each(LUCIDE_ONLY)('%s draws no FontAwesome icon', file => {
    const classes = readFileSync(file, 'utf8').match(/\bfa-[a-z][a-z-]*/g) ?? []

    expect(classes.filter(name => !(BRAND_MARKS[file] ?? []).includes(name))).toEqual([])
  })
})
