/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The labs a person may play in the active organization, and the runs they
 * made: the two requests behind "Mes labs" and the welcome page. Loaded on
 * mount, and again when the organization changes (another organization is
 * another plan, and other classes) or the interface's language does.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useAdminViewMode } from './useAdminViewMode'
import { withThisBrowser } from './useLabAvailability'
import { useTranslations } from './useTranslations'
import { scenarioSessionService } from '../services/domain/scenario'
import type { AvailableScenario, MyScenarioSession } from '../services/domain/scenario'
import { useOrganizationsStore } from '../stores/organizations'

export function useLoadedLabs() {
  const { t, locale } = useTranslations({
    en: { loadedLabs: { loadError: 'Your labs could not be loaded.' } },
    fr: { loadedLabs: { loadError: 'Impossible de charger vos labs.' } }
  })
  const { shouldFilterAsStandardUser } = useAdminViewMode()
  const organizationsStore = useOrganizationsStore()
  const currentOrgId = computed(() => organizationsStore.currentOrganization?.id || '')
  /** Working in an organization, not in one's personal space: its labs are a programme, the others are public. */
  const inOrganization = computed(() => !!organizationsStore.currentOrganization && !organizationsStore.isPersonalOrganizationContext)

  const offered = ref<AvailableScenario[]>([])
  const runs = ref<MyScenarioSession[]>([])
  const isLoading = ref(true)
  const error = ref('')

  // Opening the page and choosing an organization may both load: only the answer
  // to the latest counts, or a slow earlier one would overwrite it.
  let generation = 0

  async function load() {
    const asked = ++generation
    isLoading.value = true
    error.value = ''
    try {
      const [scenarios, made] = await Promise.all([
        scenarioSessionService.listScenarios(currentOrgId.value || undefined),
        // The labs stand without the runs made of them.
        scenarioSessionService.getMyScenarioSessions().catch(() => [])
      ])
      if (asked !== generation) return
      offered.value = scenarios.map(withThisBrowser)
      runs.value = made
    } catch (err: any) {
      if (asked === generation) error.value = err.response?.data?.error_message || t('loadedLabs.loadError')
    } finally {
      if (asked === generation) isLoading.value = false
    }
  }
  onMounted(load)
  // The labs come back in the interface's language: a new one asks for them again.
  watch([currentOrgId, locale], load)

  // In the user view, an administrator does not see the labs only the role shows.
  const scenarios = computed(() => shouldFilterAsStandardUser.value ? offered.value.filter(scenario => !scenario.admin_only) : offered.value)

  return { scenarios, runs, isLoading, error, load, currentOrgId, inOrganization }
}
