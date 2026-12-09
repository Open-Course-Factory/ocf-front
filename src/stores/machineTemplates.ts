import { defineStore } from 'pinia'
import { computed } from 'vue'
import axios from 'axios'
import { useBaseStore } from './baseStore'
import { usePermissionsStore } from './permissions'
import { useFeatureFlags } from '../composables/useFeatureFlags'
import { useScenarioEditorAccess } from '../composables/useScenarioEditorAccess'
import { useStoreTranslations } from '../composables/useTranslations'
import type { TemplateSessionStarted } from '../types/terminal'
import type { MachineTemplateStartOption, MachineTemplate, TemplateBuild, TemplateEditMode, TemplateInUse } from '../types/machineTemplate'

const ENDPOINT = '/machine-templates'
// The 409 an edit without a mode gets while labs run on the template; a frozen
// template and a delete in use answer 409 with other codes.
const TEMPLATE_IN_USE = 'template_in_use'
// How often the front reads a booting machine's setup.
const BOOT_POLL_MS = 2000

export type TemplateSaveResult =
  | { status: 'saved', template: MachineTemplate }
  | { status: 'in_use', inUse: TemplateInUse }

export type TemplateDeleteResult = { status: 'deleted' } | { status: 'in_use', inUse: TemplateInUse }

/** The terminal a test boot started, before its setup script ends (ocf-core MachineTemplateTestBootOutput). */
export interface TestBootSession {
  terminal_session_id: string
  expires_at: string
  backend?: string
  boot_id: string
}

/** How a booted template machine's setup goes (GET /machine-templates/:id/boots/:bootId). */
export interface TemplateBoot {
  boot_id: string
  /** running_setup, then ready once the script ran to its exit status, or failed when it was interrupted. */
  status: 'running_setup' | 'ready' | 'failed'
  elapsed_seconds: number
  terminal_session_id: string
  /** What the setup script printed ("" without a script). */
  setup_output: string
  /** null without a setup script (or when copied from a build), -1 when it could not be run or was interrupted. */
  setup_exit_code: number | null
  /** The machine was copied from a ready build: setup_output is what the build's script printed. */
  setup_from_build: boolean
}

/**
 * Every call the template builder makes to ocf-core lives here, so the
 * contract can change in one place.
 */
export const useMachineTemplatesStore = defineStore('machineTemplates', () => {
  const base = useBaseStore()

  const templatesEnabled = useFeatureFlags().createReactiveFlag('machine_templates')
  const { canAccessScenarioEditor } = useScenarioEditorAccess()

  /**
   * Whether the user may author templates: the platform switch, the teacher
   * role or above somewhere, and ocf-core's verdict on their plan
   * (machine_templates_enabled). Fails closed while the verdict is missing.
   */
  const canAuthorTemplates = computed(() => {
    if (!templatesEnabled.value) return false
    if (!canAccessScenarioEditor.value) return false
    return usePermissionsStore().effectiveFeatures?.can_author_machine_templates === true
  })

  /**
   * Whether the user builds templates in some organization: ocf-core's
   * verdict over all their organizations. A learner gets no templates entry
   * at all; a teacher blocked in the current organization gets it greyed.
   */
  const canAuthorTemplatesSomewhere = computed(() =>
    usePermissionsStore().effectiveFeatures?.authors_machine_templates_somewhere === true)

  const { t } = useStoreTranslations({
    en: {
      machineTemplatesAccess: {
        availableInOrg: 'Available in the organization {orgName}: switch organization to use it',
        inSomePlans: 'Included in some plans'
      }
    },
    fr: {
      machineTemplatesAccess: {
        availableInOrg: 'Disponible dans l\'organisation {orgName} : changez d\'organisation pour l\'utiliser',
        inSomePlans: 'Inclus dans certaines offres'
      }
    }
  })

  /**
   * Why the user may not author templates in the current organization, for
   * the greyed menu entry and the refused deep link alike; '' when they may.
   * The organization named is one whose plan allows templates (the plan
   * entitlement ocf-core lists per organization), as for the Groups entry.
   */
  const authoringDeniedReason = computed(() => {
    if (canAuthorTemplates.value) return ''
    const orgName = usePermissionsStore().getOrgWithFeature('machine_templates')
    return orgName ? t('machineTemplatesAccess.availableInOrg', { orgName }) : t('machineTemplatesAccess.inSomePlans')
  })

  // fetchAllEntities leaves isLoading alone: set it here, or the list page
  // says "no template yet" while the first page is on its way.
  // forLab: only the templates that lab may use (ocf-core's for_lab filter):
  // its organization's, the public ones and its own, never another lab's own.
  async function loadTemplates(forLab?: string): Promise<MachineTemplate[]> {
    base.isLoading.value = true
    try {
      const all = await base.fetchAllEntities(ENDPOINT, forLab ? { for_lab: forLab } : {})
      base.entities.splice(0, base.entities.length, ...all)
      return all
    } finally {
      base.isLoading.value = false
    }
  }

  // The templates no live lab runs on, for their managers to keep, move into
  // the library or delete. Leaves the library list alone.
  async function loadUnusedTemplates(): Promise<MachineTemplate[]> {
    return base.fetchAllEntities(ENDPOINT, { unused: true })
  }

  // Moves a lab's own template into its organization's library (204).
  async function promoteTemplate(id: string): Promise<void> {
    await axios.post(`${ENDPOINT}/${id}/promote`)
  }

  async function getTemplate(id: string): Promise<MachineTemplate> {
    const { data } = await axios.get(`${ENDPOINT}/${id}`)
    return data
  }

  /**
   * Creates a template in an organization. With `copyOf`, it is a copy of that
   * template: the only way to change a frozen one, or one the author may not edit.
   */
  async function createTemplate(organizationId: string, template: Partial<MachineTemplate>, copyOf?: string): Promise<MachineTemplate> {
    const body = copyOf ? { ...template, copy_of: copyOf } : template
    const { data } = await axios.post(`/organizations/${organizationId}${ENDPOINT}`, body)
    return data
  }

  /**
   * Saves a template. Without a mode, ocf-core refuses to change a template
   * labs use (409 template_in_use, naming them); the caller asks the author
   * and saves again with their choice. Any other refusal is thrown.
   * The PATCH answers no body, so the saved template is read back.
   */
  async function saveTemplate(id: string, changes: Partial<MachineTemplate>, mode?: TemplateEditMode): Promise<TemplateSaveResult> {
    try {
      await axios.patch(`${ENDPOINT}/${id}`, mode ? { ...changes, mode } : changes)
    } catch (err: any) {
      const error = err?.response?.data?.error
      if (err?.response?.status === 409 && error?.code === TEMPLATE_IN_USE) {
        const details = error.details ?? {}
        return { status: 'in_use', inUse: { labs: details.labs ?? [], other_count: details.other_count ?? 0 } }
      }
      throw err
    }
    return { status: 'saved', template: await getTemplate(id) }
  }

  /** The labs that run on a template: those the author sees, and how many others. */
  async function getUsage(id: string): Promise<TemplateInUse> {
    const { data } = await axios.get(`${ENDPOINT}/${id}/usage`)
    return { labs: data?.labs ?? [], other_count: data?.other_count ?? 0 }
  }

  /**
   * Deletes a template. ocf-core refuses one labs still run on (409): the
   * answer then names them, read from the usage route when the refusal does
   * not carry them.
   */
  async function deleteTemplate(id: string): Promise<TemplateDeleteResult> {
    try {
      await axios.delete(`${ENDPOINT}/${id}`)
    } catch (err: any) {
      if (err?.response?.status !== 409) throw err
      const details = err.response.data?.error?.details
      const inUse = details?.labs ? { labs: details.labs, other_count: details.other_count ?? 0 } : await getUsage(id)
      return { status: 'in_use', inUse }
    }
    return { status: 'deleted' }
  }

  // ocf-core answers once the terminal is up; waitForBoot follows its setup.
  async function testBoot(id: string): Promise<TestBootSession> {
    const { data } = await axios.post(`${ENDPOINT}/${id}/test-boot`, {})
    return data
  }

  /**
   * Reads a booted machine's setup every two seconds until it is over, telling
   * onProgress each answer. Answers its last status, or null once signal is
   * aborted (the page that waited is gone).
   */
  async function waitForBoot(id: string, bootId: string, signal: AbortSignal, onProgress: (boot: TemplateBoot) => void): Promise<TemplateBoot | null> {
    while (!signal.aborted) {
      const { data } = await axios.get<TemplateBoot>(`${ENDPOINT}/${id}/boots/${bootId}`)
      if (signal.aborted) break
      onProgress(data)
      if (data.status !== 'running_setup') return data
      await new Promise(resolve => setTimeout(resolve, BOOT_POLL_MS))
    }
    return null
  }

  // Each terminal server's build, with what its setup script printed (prebuild on only: 409 otherwise).
  async function getBuilds(id: string): Promise<TemplateBuild[]> {
    const { data } = await axios.get(`${ENDPOINT}/${id}/builds`)
    return data?.builds ?? []
  }

  // What a start of each template the caller may start would be, judged by
  // ocf-core in one call for the organization the session would start in.
  async function loadStartOptions(organizationId?: string): Promise<MachineTemplateStartOption[]> {
    const { data } = await axios.get(`${ENDPOINT}/start-options`, { params: { organization_id: organizationId } })
    return data ?? []
  }

  /**
   * Starts the template as a terminal session. ocf-core answers as
   * POST /terminals/start-composed-session does, refusals included, once the
   * terminal is up; waitForBoot follows its setup script.
   */
  async function startSession(id: string, body: { name?: string, organization_id?: string }): Promise<TemplateSessionStarted> {
    const { data } = await axios.post(`${ENDPOINT}/${id}/start-session`, body)
    return data
  }

  return { ...base, templatesEnabled, canAuthorTemplates, canAuthorTemplatesSomewhere, authoringDeniedReason, loadTemplates, getTemplate, createTemplate, saveTemplate, deleteTemplate, testBoot, waitForBoot, getBuilds, startSession, loadStartOptions, loadUnusedTemplates, promoteTemplate }
})
