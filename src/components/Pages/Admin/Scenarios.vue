<script setup lang="ts">
import Entity from '../Entity.vue'
import EntityCard from '../../Cards/EntityCard.vue'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { useScenariosStore } from '../../../stores/scenarios'
import { useOrganizationsStore } from '../../../stores/organizations'
import { useTranslations } from '../../../composables/useTranslations'
import { useNotification } from '../../../composables/useNotification'
import { teacherService } from '../../../services/domain/scenario'
import { downloadBlob, downloadJSON } from '../../../utils/download'
import ScenarioImportModal from '../../Modals/ScenarioImportModal.vue'
import { useChallengesStore } from '../../../stores/challenges'
import { challengeLabUses, type ChallengeLabUse, type LabKind } from '../../../services/domain/challenges/challengeLabs'

// The labs list shows the course labs; the challenges' admin, the challenge labs.
const props = withDefaults(defineProps<{ kind?: LabKind }>(), { kind: 'course' })

const router = useRouter()
const entityStore = useScenariosStore()
// Remount the list when the top-menu organization changes, so it reloads scoped to it.
const organizationsStore = useOrganizationsStore()
const importFormat = ref<'json' | 'archive' | null>(null)

const { showError: notifyError, showSuccess: notifySuccess } = useNotification()
const isDuplicating = ref<string | null>(null)
const isPreviewing = ref<string | null>(null)

const { t } = useTranslations({
  en: {
    scenarios: {
      importKillercoda: 'Import KillerCoda',
      allOrganizations: 'All organizations',
      importJson: 'Import JSON',
      importSuccess: 'Scenario imported successfully',
      exportJson: 'Export JSON',
      exportKillercoda: 'Export KillerCoda',
      exportError: 'Failed to export scenario',
      duplicate: 'Duplicate',
      duplicateSuccess: 'Scenario duplicated',
      duplicateError: 'Failed to duplicate scenario',
      test: 'Test',
      testError: 'Failed to start preview session',
      challengeUse: 'Challenge #{number} · {level}',
      levels: { discovery: 'Discovery', expert: 'Expert' }
    }
  },
  fr: {
    scenarios: {
      importKillercoda: 'Importer KillerCoda',
      allOrganizations: 'Toutes les organisations',
      importJson: 'Importer JSON',
      importSuccess: 'Scénario importé avec succès',
      exportJson: 'Exporter JSON',
      exportKillercoda: 'Exporter KillerCoda',
      exportError: 'Échec de l\'export du scénario',
      duplicate: 'Dupliquer',
      duplicateSuccess: 'Scénario dupliqué',
      duplicateError: 'Échec de la duplication du scénario',
      test: 'Tester',
      testError: 'Échec du lancement de la session de test',
      challengeUse: 'Défi #{number} · {level}',
      levels: { discovery: 'Découverte', expert: 'Expert' }
    }
  }
})

// Which challenges play each challenge lab: one read of the challenges. Both
// routes share this page, so a switch between them only changes the prop.
const labUses = ref(new Map<string, ChallengeLabUse[]>())
watch(() => props.kind, async (kind) => {
  entityStore.listedKind = kind
  if (kind !== 'challenge') return
  const challenges = await useChallengesStore().fetchAllEntities('/challenges').catch(() => [])
  labUses.value = challengeLabUses(challenges)
}, { immediate: true })
const useBadges = (labId: string) => (labUses.value.get(labId) ?? []).map(use => ({
  key: `challenge-${use.number}-${use.level}`,
  label: t('scenarios.challengeUse', { number: use.number, level: t(`scenarios.levels.${use.level}`) }),
  type: 'warning',
  icon: 'fas fa-trophy',
  test: 'challenge-lab-use'
}))

function handleImported() {
  importFormat.value = null
  entityStore.loadEntities('scenarios')
}

async function exportJSON(entity: any) {
  try {
    const data = await teacherService.exportScenarioJSON(entity.id)
    const name = entity.title || entity.name || entity.id
    downloadJSON(data, `${name}.json`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('scenarios.exportError'))
  }
}

async function exportArchive(entity: any) {
  try {
    const blob = await teacherService.exportScenarioArchive(entity.id)
    const name = entity.title || entity.name || entity.id
    downloadBlob(blob, `${name}.zip`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('scenarios.exportError'))
  }
}

async function previewScenario(entity: any) {
  // A challenge lab runs in the browser, not on a server: it is tested on its
  // challenge's page, which lets an administrator play a challenge not out yet.
  const use = labUses.value.get(entity.id)?.[0]
  if (use) {
    router.push({ path: `/challenges/${use.number}`, query: { level: use.level } })
    return
  }
  isPreviewing.value = entity.id
  try {
    const response = await axios.post(`/scenarios/${entity.id}/preview`)
    const session = response.data
    const sessionId = session.terminal_session_id || session.id
    if (sessionId) {
      router.push({ name: 'TerminalSessionView', params: { sessionId } })
    }
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('scenarios.testError'))
  } finally {
    isPreviewing.value = null
  }
}

async function duplicateScenario(entity: any) {
  isDuplicating.value = entity.id
  try {
    await axios.post(`/scenarios/${entity.id}/duplicate`)
    notifySuccess(t('scenarios.duplicateSuccess'))
    entityStore.loadEntities('scenarios')
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('scenarios.duplicateError'))
  } finally {
    isDuplicating.value = null
  }
}
</script>

<template>
  <Entity
    :key="`${props.kind}:${organizationsStore.currentOrganizationId ?? 'none'}:${entityStore.allOrganizations}`"
    :entity-name="'scenarios'"
    :entity-store="entityStore"
  >
    <template #toolbar-extra>
      <!-- The list follows the top-menu organization; scenarios that belong to
           none (platform ones) are only reachable with every organization. -->
      <label v-if="organizationsStore.currentOrganizationId && kind === 'course'" class="ocf-toolbar-toggle">
        <input v-model="entityStore.allOrganizations" type="checkbox" data-test="scenarios-all-organizations" />
        {{ t('scenarios.allOrganizations') }}
      </label>
      <button class="btn btn-secondary" @click="importFormat = 'archive'">
        <i class="fas fa-file-import"></i>
        {{ t('scenarios.importKillercoda') }}
      </button>
      <button class="btn btn-secondary" @click="importFormat = 'json'">
        <i class="fas fa-file-code"></i>
        {{ t('scenarios.importJson') }}
      </button>
    </template>
    <template v-if="kind === 'challenge'" #card="{ entity, entityStore: store }">
      <EntityCard :entity="entity" :entity-store="store" :extra-badges="useBadges(entity.id)" />
    </template>
    <template #actions="{ entity }">
      <button
        class="btn btn-secondary"
        data-test="scenario-test"
        :disabled="isPreviewing === entity.id"
        @click="previewScenario(entity)"
      >
        <i :class="isPreviewing === entity.id ? 'fas fa-spinner fa-spin' : 'fas fa-play'"></i>
        {{ t('scenarios.test') }}
      </button>
      <button
        class="btn btn-secondary"
        :disabled="isDuplicating === entity.id"
        @click="duplicateScenario(entity)"
      >
        <i :class="isDuplicating === entity.id ? 'fas fa-spinner fa-spin' : 'fas fa-copy'"></i>
        {{ t('scenarios.duplicate') }}
      </button>
      <button class="btn btn-secondary" @click="exportJSON(entity)">
        <i class="fas fa-file-download"></i>
        {{ t('scenarios.exportJson') }}
      </button>
      <button class="btn btn-secondary" @click="exportArchive(entity)">
        <i class="fas fa-file-archive"></i>
        {{ t('scenarios.exportKillercoda') }}
      </button>
    </template>
  </Entity>
  <ScenarioImportModal
    :visible="importFormat !== null"
    :format="importFormat ?? 'json'"
    @close="importFormat = null"
    @imported="handleImported"
  />
</template>
