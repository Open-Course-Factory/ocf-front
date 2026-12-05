import { defineStore } from 'pinia'
import { computed } from 'vue'
import axios from 'axios'
import { useBaseStore } from './baseStore'
import { usePermissionsStore } from './permissions'
import { useFeatureFlags } from '../composables/useFeatureFlags'
import { useScenarioEditorAccess } from '../composables/useScenarioEditorAccess'
import type { MachineTemplate, TemplateBuild, TemplateEditMode, TemplateInUse } from '../types/machineTemplate'

const ENDPOINT = '/machine-templates'
// The 409 an edit without a mode gets while labs run on the template; a frozen
// template and a delete in use answer 409 with other codes.
const TEMPLATE_IN_USE = 'template_in_use'

export type TemplateSaveResult =
  | { status: 'saved', template: MachineTemplate }
  | { status: 'in_use', inUse: TemplateInUse }

/** The terminal a test boot started (ocf-core MachineTemplateTestBootOutput). */
export interface TestBootSession {
  terminal_session_id: string
  expires_at: string
  backend?: string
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

  // fetchAllEntities leaves isLoading alone: set it here, or the list page
  // says "no template yet" while the first page is on its way.
  async function loadTemplates(): Promise<MachineTemplate[]> {
    base.isLoading.value = true
    try {
      const all = await base.fetchAllEntities(ENDPOINT)
      base.entities.splice(0, base.entities.length, ...all)
      return all
    } finally {
      base.isLoading.value = false
    }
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

  async function testBoot(id: string): Promise<TestBootSession> {
    const { data } = await axios.post(`${ENDPOINT}/${id}/test-boot`, {}, { timeout: 180000 })
    return data
  }

  // Each terminal server's build, with what its setup script printed (prebuild on only: 409 otherwise).
  async function getBuilds(id: string): Promise<TemplateBuild[]> {
    const { data } = await axios.get(`${ENDPOINT}/${id}/builds`)
    return data?.builds ?? []
  }

  return { ...base, canAuthorTemplates, loadTemplates, getTemplate, createTemplate, saveTemplate, testBoot, getBuilds }
})
