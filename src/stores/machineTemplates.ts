import { defineStore } from 'pinia'
import { computed } from 'vue'
import axios from 'axios'
import { useBaseStore } from './baseStore'
import { usePermissionsStore } from './permissions'
import { useFeatureFlags } from '../composables/useFeatureFlags'
import { useScenarioEditorAccess } from '../composables/useScenarioEditorAccess'
import type { InUseSaveMode, MachineTemplate, TemplateInUse } from '../types/machineTemplate'

const ENDPOINT = '/machine-templates'

export type TemplateSaveResult =
  | { status: 'saved', template: MachineTemplate }
  | { status: 'in_use', inUse: TemplateInUse }

/** What a test boot gives back: the session to open, and the setup output once known. */
export interface TestBootSession {
  terminal_session_id: string
  setup_output?: string
}

/**
 * Every call the template builder makes to ocf-core lives here, so the
 * contract can change in one place.
 */
export const useMachineTemplatesStore = defineStore('machineTemplates', () => {
  const base = useBaseStore()

  const templatesEnabled = useFeatureFlags().createReactiveFlag('machine_templates')

  /**
   * Whether the user may author templates: the platform switch, the teacher
   * role or above somewhere, and ocf-core's verdict on their plan
   * (machine_templates_enabled). Fails closed while the verdict is missing.
   */
  const canAuthorTemplates = computed(() => {
    if (!templatesEnabled.value) return false
    if (!useScenarioEditorAccess().canAccessScenarioEditor.value) return false
    return usePermissionsStore().effectiveFeatures?.can_author_machine_templates === true
  })

  async function loadTemplates(): Promise<MachineTemplate[]> {
    const all = await base.fetchAllEntities(ENDPOINT)
    base.entities.splice(0, base.entities.length, ...all)
    return all
  }

  async function getTemplate(id: string): Promise<MachineTemplate> {
    const { data } = await axios.get(`${ENDPOINT}/${id}`)
    return data
  }

  async function createTemplate(organizationId: string, template: Partial<MachineTemplate>): Promise<MachineTemplate> {
    const { data } = await axios.post(`/organizations/${organizationId}${ENDPOINT}`, template)
    return data
  }

  /**
   * Saves a template. Without a mode, ocf-core refuses to change a template
   * labs use (409) and names them; the caller asks the author and saves again
   * with their choice. A `copy` save answers with the new template.
   */
  async function saveTemplate(id: string, changes: Partial<MachineTemplate>, mode?: InUseSaveMode): Promise<TemplateSaveResult> {
    try {
      const { data } = await axios.patch(`${ENDPOINT}/${id}`, mode ? { ...changes, mode } : changes)
      return { status: 'saved', template: data }
    } catch (err: any) {
      if (err?.response?.status === 409 && Array.isArray(err.response.data?.labs)) {
        const { labs, other_count } = err.response.data
        return { status: 'in_use', inUse: { labs, other_count: other_count ?? 0 } }
      }
      throw err
    }
  }

  async function testBoot(id: string): Promise<TestBootSession> {
    const { data } = await axios.post(`${ENDPOINT}/${id}/test-boot`, {}, { timeout: 180000 })
    return data
  }

  return { ...base, canAuthorTemplates, loadTemplates, getTemplate, createTemplate, saveTemplate, testBoot }
})
