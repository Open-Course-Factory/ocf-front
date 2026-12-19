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
  'src/composables/useScenarioSession.ts', 'src/utils/machineSections.ts', 'src/assets/styles/machine-sections.css',
  'src/stores/usageMetrics.ts', 'src/stores/subscriptionPlans.ts', 'src/stores/helpRegistry.ts',
  'src/components/Terminal/ScenarioPanel.vue', 'src/components/Terminal/TerminalEndStateOverlay.vue',
  'src/components/Terminal/EndStateBanner.vue', 'src/components/Terminal/SessionPausedBanner.vue',
  'src/components/Terminal/ScenarioProvisioningOverlay.vue', 'src/components/Terminal/SupervisionViewer.vue',
  'src/components/Terminal/SessionComposer.vue', 'src/components/Menus/TopMenu.vue',
  'src/components/Pages/MyMachines.vue', 'src/components/Pages/MachineHistory.vue',
  'src/components/Pages/Legal.vue', 'src/components/Pages/Privacy.vue', 'src/components/Pages/Help.vue',
  'src/components/Pages/Help/ScenarioCreation.vue', 'src/components/Modals/ScenarioImportModal.vue',
  'src/utils/distributionBrand.ts',
  'src/components/Pages/ScenarioEditor.vue',
  ...globSync('src/components/ScenarioEditor/*.vue'),
  'src/components/Common/DropdownMenu.vue', 'src/components/Common/ClientPager.vue',
  'src/components/Common/UserSearchInput.vue', 'src/components/Common/ClassesElsewhereNotice.vue',
  'src/components/Organizations/OrganizationQualiopiTab.vue', 'src/components/Pages/Admin/LocalMachineRelays.vue',
  'src/components/Debug/FeatureFlagsDebug.vue',
  'src/components/Groups/SessionDetailModal.vue', 'src/components/Groups/GroupCommandHistory.vue',
  'src/components/Groups/ParticipantActionsMenu.vue', 'src/components/Groups/AssignmentResultsView.vue',
  'src/components/Groups/ParticipantStatusChips.vue', 'src/components/Groups/QuizAnswerReview.vue',
  'src/components/Groups/GroupScenariosTab.vue', 'src/components/Groups/ClassPortExposureToggle.vue',
  'src/components/Groups/modals/ScenarioAssignmentResultModal.vue',
  'src/components/Terminal/TerminalAdvancedOptions.vue', 'src/components/Terminal/SessionDeleteModal.vue',
  'src/components/Terminal/TerminalSessionPanel.vue', 'src/components/Terminal/RecordingAcknowledgementModal.vue',
  'src/components/Terminal/LabRunRow.vue', 'src/components/Terminal/BackendSelector.vue', 'src/components/Pages/TerminalPage.vue',
  'src/components/Modals/PlanConfigModal.vue', 'src/components/Modals/AdminDeleteUserModal.vue',
  'src/components/Feedback/FeedbackModal.vue',
  'src/components/Pages/EmailTemplates.vue', 'src/components/Pages/EmailTemplateEditor.vue',
  'src/components/EmailTemplates/VariablesEditor.vue', 'src/components/EmailTemplates/EmailPreview.vue',
  'src/components/Pages/FeedbackSettings.vue',
  'src/components/Course/HierarchicalContent.vue', 'src/components/Course/VersionSelector.vue',
  'src/components/Pages/CourseDetails.vue', 'src/components/Pages/ChapterDetails.vue', 'src/components/Pages/SectionDetails.vue',
  'src/components/Buttons/GenerationActions.vue',
  'src/components/Pages/MachineTemplateEditor.vue', 'src/components/MachineTemplates/TemplateTestPanel.vue',
  'src/components/MachineTemplates/TemplateStorageStep.vue', 'src/components/MachineTemplates/TemplateNetworkStep.vue',
  'src/components/MachineTemplates/OrgDiskQuotaLine.vue',
  'src/components/Challenges/ChallengeScheduleTable.vue', 'src/components/Challenges/ChallengeMailActions.vue',
  'src/components/Challenges/ChallengeAdminPage.vue', 'src/components/Pages/Admin/Challenges.vue',
  ...globSync('src/components/LabNetwork/*.vue'), ...globSync('src/components/GraphEditor/**/*.vue'),
  ...globSync('src/help/*.ts')
]

/**
 * The FontAwesome icons allowed to stay. Never add one without a reason here.
 * - Brand marks: lucide has none, so they keep FontAwesome's brand icons.
 * - MachineTile draws a distribution's brand mark, so its icon prop stays an FA
 *   class, and the template-kind icons it also draws (TEMPLATE_KIND_ICONS) wait
 *   with it.
 * - TabStrip's tab icon is a class while the design system page passes it one;
 *   the machine tabs of the lab network wait with it.
 * - SettingsCard's icon is a class for the same reason; the challenge
 *   schedule's cards wait with it.
 */
const BRAND_MARKS: Record<string, string[]> = {
  'src/components/Pages/Legal.vue': ['fa-gitlab'],
  'src/components/Modals/PlanConfigModal.vue': ['fa-stripe-s'],
  'src/utils/distributionBrand.ts': ['fa-ubuntu', 'fa-debian', 'fa-fedora', 'fa-redhat', 'fa-suse', 'fa-linux']
}
const TAB_STRIP_ICONS: Record<string, string[]> = {
  'src/components/LabNetwork/LabEditorWorkspace.vue': ['fa-desktop'],
  'src/components/LabNetwork/LabRunWorkspace.vue': ['fa-desktop']
}
const SETTINGS_CARD_ICONS: Record<string, string[]> = {
  'src/components/Pages/Admin/Challenges.vue': ['fa-calendar-days', 'fa-trophy', 'fa-clock-rotate-left']
}
const MACHINE_TILE_ICONS: Record<string, string[]> = {
  'src/components/Pages/MyMachines.vue': ['fa-server']
}

describe('lucide icons', () => {
  it.each(LUCIDE_ONLY)('%s draws no FontAwesome icon', file => {
    const classes = readFileSync(file, 'utf8').match(/\bfa-[a-z][a-z-]*/g) ?? []

    const waiting = [BRAND_MARKS, MACHINE_TILE_ICONS, TAB_STRIP_ICONS, SETTINGS_CARD_ICONS].flatMap(allowed => allowed[file] ?? [])
    expect(classes.filter(name => !waiting.includes(name))).toEqual([])
  })
})
