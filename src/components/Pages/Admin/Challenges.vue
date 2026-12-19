<script setup lang="ts">
/**
 * The challenges' schedule: what is coming, this week's challenge, the past
 * ones, and when each one's e-mail leaves. A challenge opens by itself at its
 * publish date; before, the public pages do not show it. Adding and editing go
 * through the challenge's generated form (EntityModal).
 */
import { CalendarDays, Plus, TriangleAlert } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { usePageLoad } from '../../../composables/usePageLoad'
import { useNotification } from '../../../composables/useNotification'
import { useChallengesStore } from '../../../stores/challenges'
import { useChallengeMailingsStore } from '../../../stores/challengeMailings'
import { useScenariosStore } from '../../../stores/scenarios'
import { challengeMailService, type MailingStatus } from '../../../services/domain/challenges/challengeMailService'
import {
  challengeSchedule, type ChallengeMailing, type ScheduledChallenge
} from '../../../services/domain/challenges/challengeSchedule'
import ChallengeAdminPage from '../../Challenges/ChallengeAdminPage.vue'
import ChallengeScheduleTable from '../../Challenges/ChallengeScheduleTable.vue'
import EntityModal from '../../Modals/EntityModal.vue'
import SettingsCard from '../../UI/SettingsCard.vue'
import EmptyState from '../../Common/EmptyState.vue'

const { t } = useTranslations({
  en: {
    adminChallenges: {
      title: 'Schedule',
      subtitle: 'Each challenge opens by itself on its date, and its e-mail leaves then. Until that date, visitors do not see it.',
      loadError: 'Could not read the challenges',
      deleteError: 'Could not delete the challenge',
      add: 'Add a challenge',
      linksDisabled: 'No challenge e-mail leaves: CHALLENGE_LINK_KEY is not set on the server.',
      upcoming: 'Coming',
      nothingComing: 'No challenge is scheduled.',
      current: 'Challenge of the week',
      past: 'Past',
      empty: 'No challenge yet',
      emptyHint: 'Add the first one: it opens by itself on its date.',
      confirmDelete: 'Delete challenge #{number}? Its public page goes with it.'
    }
  },
  fr: {
    adminChallenges: {
      title: 'Calendrier',
      subtitle: 'Chaque défi ouvre tout seul à sa date, et son e-mail part à ce moment-là. Avant cette date, les visiteurs ne le voient pas.',
      loadError: 'Impossible de lire les défis',
      deleteError: 'Impossible de supprimer le défi',
      add: 'Ajouter un défi',
      linksDisabled: 'Aucun e-mail de défi ne part : CHALLENGE_LINK_KEY n\'est pas définie sur le serveur.',
      upcoming: 'À venir',
      nothingComing: 'Aucun défi n\'est programmé.',
      current: 'Défi de la semaine',
      past: 'Passés',
      empty: 'Aucun défi pour le moment',
      emptyHint: 'Ajoutez le premier : il ouvrira tout seul à sa date.',
      confirmDelete: 'Supprimer le défi n° {number} ? Sa page publique disparaît avec lui.'
    }
  }
})

const store = useChallengesStore()
const mailingsStore = useChallengeMailingsStore()
const { showConfirm, showError } = useNotification()
const { error, isLoading, withErrorHandling } = usePageLoad()

const challenges = ref<ScheduledChallenge[] | null>(null)
const mailings = ref<ChallengeMailing[]>([])
const status = ref<MailingStatus>({ links_enabled: true, interval_minutes: 1 })
const now = ref(Date.now())

const schedule = computed(() => challengeSchedule(challenges.value ?? [], mailings.value, {
  now: now.value, intervalMinutes: status.value.interval_minutes, linksEnabled: status.value.links_enabled
}))

async function load() {
  const loaded = await withErrorHandling(() => Promise.all([
    store.fetchAllEntities('/challenges') as Promise<ScheduledChallenge[]>,
    mailingsStore.fetchAllEntities('/challenge-mailings') as Promise<ChallengeMailing[]>,
    challengeMailService.status()
  ]), t('adminChallenges.loadError'))
  if (!loaded) return
  challenges.value = loaded[0]
  // The form keeps offering the labs these challenges play (stores/challenges.ts).
  store.entities.splice(0, store.entities.length, ...loaded[0])
  mailings.value = loaded[1]
  status.value = loaded[2]
  now.value = Date.now()
}

// The form chooses the challenge's labs from this store: every lab not archived.
const labs = useScenariosStore()
const loadLabChoices = () => labs.loadActiveEntities().catch(() => {})

const formOpen = ref(false)
const editing = ref<ScheduledChallenge | null>(null)

function openForm(challenge: ScheduledChallenge | null) {
  editing.value = challenge
  formOpen.value = true
}

// A failed save keeps the form open, its input intact (EntityModal's rule).
async function save(data: Record<string, string>) {
  try {
    if (editing.value) await store.updateEntity('/challenges', data.id, data)
    else await store.createEntity('/challenges', data)
    formOpen.value = false
    await load()
  } catch (err) {
    console.error('Could not save the challenge', err)
  }
}

async function remove(challenge: ScheduledChallenge) {
  if (!(await showConfirm(t('adminChallenges.confirmDelete', { number: challenge.number })))) return
  try {
    await store.deleteEntity('/challenges', challenge.id)
    await load()
  } catch {
    showError(t('adminChallenges.deleteError'))
  }
}

onMounted(() => {
  load()
  loadLabChoices()
})
</script>

<template>
  <ChallengeAdminPage :title="t('adminChallenges.title')" :subtitle="t('adminChallenges.subtitle')" :error="error" :loading="isLoading && !challenges">
    <div>
      <button class="btn btn-primary" data-testid="challenge-add" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" /> {{ t('adminChallenges.add') }}
      </button>
    </div>

    <p v-if="!status.links_enabled" class="alert alert-warning" data-testid="challenge-links-disabled">
      <TriangleAlert :size="16" aria-hidden="true" /> {{ t('adminChallenges.linksDisabled') }}
    </p>

    <EmptyState
      v-if="challenges && challenges.length === 0"
      :icon="CalendarDays"
      :title="t('adminChallenges.empty')"
      :description="t('adminChallenges.emptyHint')"
      data-testid="challenge-schedule-empty"
    />

    <template v-else-if="challenges">
      <SettingsCard :title="t('adminChallenges.upcoming')" icon="fas fa-calendar-days" data-testid="challenge-schedule-upcoming">
        <ChallengeScheduleTable v-if="schedule.upcoming.length" :rows="schedule.upcoming" section="upcoming" :now="now" @edit="openForm" @remove="remove" />
        <p v-else class="ocf-challenge-admin-muted">{{ t('adminChallenges.nothingComing') }}</p>
      </SettingsCard>

      <SettingsCard v-if="schedule.current" :title="t('adminChallenges.current')" icon="fas fa-trophy" data-testid="challenge-schedule-current">
        <ChallengeScheduleTable :rows="[schedule.current]" section="current" :now="now" @edit="openForm" @remove="remove" />
      </SettingsCard>

      <SettingsCard v-if="schedule.past.length" :title="t('adminChallenges.past')" icon="fas fa-clock-rotate-left" data-testid="challenge-schedule-past">
        <ChallengeScheduleTable :rows="schedule.past" section="past" :now="now" @edit="openForm" @remove="remove" />
      </SettingsCard>
    </template>

    <EntityModal
      :visible="formOpen"
      :entity="editing"
      :entity-store="store"
      entity-name="challenges"
      :field-list="store.fieldList"
      @submit="save"
      @modify="save"
      @close="formOpen = false"
    />
  </ChallengeAdminPage>
</template>
