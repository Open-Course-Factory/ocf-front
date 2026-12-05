import { defineStore } from 'pinia'
import { computed } from 'vue'
import axios from 'axios'
import { useBaseStore } from './baseStore'
import { usePermissionsStore } from './permissions'
import { useFeatureFlags } from '../composables/useFeatureFlags'
import { useScenarioEditorAccess } from '../composables/useScenarioEditorAccess'
import type { MachineTemplate, TemplateEditMode, TemplateInUse } from '../types/machineTemplate'

const ENDPOINT = '/machine-templates'

export type TemplateSaveResult =
  | { status: 'saved', template: MachineTemplate }
  | { status: 'in_use', inUse: TemplateInUse }

/** A test boot's session, as every session start answers. */
export interface TestBootSession {
  session_id: string
  expires_at?: string
  console_url?: string
  status?: string
  backend?: string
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
   * labs use (409 naming them); the caller asks the author and saves again
   * with their choice. A frozen template's 409 names no labs and is thrown.
   * The PATCH answers no body, so the saved template is read back.
   */
  async function saveTemplate(id: string, changes: Partial<MachineTemplate>, mode?: TemplateEditMode): Promise<TemplateSaveResult> {
    try {
      await axios.patch(`${ENDPOINT}/${id}`, mode ? { ...changes, mode } : changes)
    } catch (err: any) {
      const details = err?.response?.data?.error?.details
      if (err?.response?.status === 409 && Array.isArray(details?.labs)) {
        return { status: 'in_use', inUse: { labs: details.labs, other_labs: details.other_labs ?? 0 } }
      }
      throw err
    }
    return { status: 'saved', template: await getTemplate(id) }
  }

  async function testBoot(id: string): Promise<TestBootSession> {
    const { data } = await axios.post(`${ENDPOINT}/${id}/test-boot`, {}, { timeout: 180000 })
    return data
  }

  return { ...base, canAuthorTemplates, loadTemplates, getTemplate, createTemplate, saveTemplate, testBoot }
})
