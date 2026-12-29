<!--
  "Prepare the class's machines": before a class's slot, the trainer starts
  every learner's run of the lab. The dialog first shows who can launch it
  (ocf-core's launch check, for the whole class), then each learner's
  preparation as ocf-core moves it: waiting, being prepared, ready, refused
  or failed. Reopened while a preparation is under way, it shows that one.
-->
<template>
  <BaseModal
    :visible="visible"
    :title="t('prepareClass.title')"
    :title-icon="Server"
    size="medium"
    :show-default-footer="true"
    :confirm-text="prepared ? t('prepareClass.stop') : t('prepareClass.prepare')"
    :confirm-icon="prepared ? Square : Play"
    :confirm-disabled="busy || (prepared ? !anyWaiting : !anyCanLaunch)"
    confirm-test-id="prepare-class-run"
    :cancel-text="t('prepareClass.close')"
    :error-message="problem"
    @confirm="prepared ? stop() : prepare()"
    @close="emit('close')"
  >
    <p class="form-text">{{ prepared ? t('prepareClass.progressHint') : t('prepareClass.checkHint') }}</p>
    <!-- Reserved: the count replaces nothing and moves nothing when it appears. -->
    <p class="labinux-prepare-class-summary" data-testid="prepare-class-summary">
      {{ prepared ? t('prepareClass.summary', { ready: readyCount, total: preparations.length }) : '' }}
    </p>
    <ul class="labinux-prepare-class-list" data-testid="prepare-class-list">
      <li v-for="row in rows" :key="row.userId" class="labinux-prepare-class-row">
        <span class="labinux-prepare-class-name">{{ row.name }}</span>
        <span class="badge" :class="row.badge">{{ row.label }}</span>
        <span v-if="row.why" class="labinux-prepare-class-why">{{ row.why }}</span>
      </li>
      <li v-if="rows.length === 0 && !problem && !loading" class="labinux-prepare-class-row">{{ t('prepareClass.noLearners') }}</li>
    </ul>
  </BaseModal>
</template>

<script setup lang="ts">
import { Play, Server, Square } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import BaseModal from '../../Modals/BaseModal.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useLaunchCheckReason } from '../../../composables/useLaunchCheckReason'
import { groupMemberName } from '../../../composables/useGroupMemberNames'
import { fetchGroupMembers, type GroupMember } from '../../../composables/useGroupMembers'
import { teacherService, type LabPreparation } from '../../../services/domain/scenario/teacherService'
import type { LaunchCheckResult } from '../../../services/domain/scenario/scenarioSessionService'

const props = defineProps<{ visible: boolean, groupId: string, scenarioId: string }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useTranslations({
  en: {
    prepareClass: {
      title: 'Prepare the class\'s machines',
      checkHint: 'Each learner gets their own run of this lab, started now on their plan. When they open the lab, they find it ready.',
      progressHint: 'The machines are started a few at a time, so the server is not overloaded. You can close this window: the preparation goes on.',
      prepare: 'Prepare the machines',
      stop: 'Stop the learners still waiting',
      close: 'Close',
      noLearners: 'This class has no learners.',
      summary: '{ready} of {total} ready',
      canLaunch: 'Can launch',
      held: '"{lab}" is not finished yet. If you prepare the machine, the order of the learning path does not apply.',
      notNow: 'Not right now',
      cannotLaunch: 'Cannot launch',
      status: {
        waiting: 'Waiting',
        preparing: 'Being prepared',
        ready: 'Ready',
        refused: 'Refused',
        failed: 'Failed',
        cancelled: 'Cancelled'
      },
      failure: {
        setup_failed: 'The lab\'s setup script failed on this run.',
        interrupted: 'The server restarted while this run was being created.',
        run_gone: 'The run was removed before it was ready.',
        offline: 'The terminal service did not answer.',
        start_failed: 'The machines could not be started.'
      },
      alreadyRunning: 'The learner already has a run of this lab.',
      notAhead: {
        session_needs_rebuild: 'The learner\'s run lost its machines: it is rebuilt when they open it. Reset it to prepare it again.',
        local_machine: 'This lab runs in the learner\'s browser: it starts when they open it.'
      },
      loadFailed: 'The class could not be checked. Try again in a moment.',
      prepareFailed: 'The preparation could not start. Try again in a moment.'
    }
  },
  fr: {
    prepareClass: {
      title: 'Préparer les machines de la classe',
      checkHint: 'Chaque apprenant reçoit sa propre session de ce lab, démarrée maintenant avec son offre. Quand il ouvre le lab, il la trouve prête.',
      progressHint: 'Les machines démarrent quelques-unes à la fois, pour ne pas surcharger le serveur. Vous pouvez fermer cette fenêtre : la préparation continue.',
      prepare: 'Préparer les machines',
      stop: 'Arrêter pour les apprenants en attente',
      close: 'Fermer',
      noLearners: 'Cette classe n\'a pas d\'apprenants.',
      summary: '{ready} sur {total} prêtes',
      canLaunch: 'Peut lancer',
      held: 'Le lab "{lab}" n\'est pas encore terminé. Si vous préparez sa machine, l\'ordre du parcours ne s\'applique pas.',
      notNow: 'Pas pour l\'instant',
      cannotLaunch: 'Ne peut pas lancer',
      status: {
        waiting: 'En attente',
        preparing: 'En préparation',
        ready: 'Prête',
        refused: 'Refusée',
        failed: 'Échec',
        cancelled: 'Annulée'
      },
      failure: {
        setup_failed: 'Le script d\'installation du lab a échoué sur cette session.',
        interrupted: 'Le serveur a redémarré pendant la création de cette session.',
        run_gone: 'La session a été supprimée avant d\'être prête.',
        offline: 'Le service des terminaux n\'a pas répondu.',
        start_failed: 'Les machines n\'ont pas pu démarrer.'
      },
      alreadyRunning: 'L\'apprenant a déjà une session de ce lab.',
      notAhead: {
        session_needs_rebuild: 'La session de l\'apprenant a perdu ses machines : elle sera reconstruite quand il l\'ouvrira. Réinitialisez-la pour la préparer de nouveau.',
        local_machine: 'Ce lab tourne dans le navigateur de l\'apprenant : il démarre quand l\'apprenant l\'ouvre.'
      },
      loadFailed: 'La classe n\'a pas pu être vérifiée. Réessayez dans un instant.',
      prepareFailed: 'La préparation n\'a pas pu démarrer. Réessayez dans un instant.'
    }
  }
})
const { reasonSentence } = useLaunchCheckReason()

const FAILURES = ['setup_failed', 'interrupted', 'run_gone', 'offline', 'start_failed']
const NOT_AHEAD = ['session_needs_rebuild', 'local_machine']
const BADGES: Record<LabPreparation['status'], string> = {
  waiting: 'badge-secondary',
  preparing: 'badge-info',
  ready: 'badge-success',
  refused: 'badge-danger',
  failed: 'badge-danger',
  cancelled: 'badge-secondary'
}
const POLL_MS = 3000

const learners = ref<GroupMember[]>([])
const checks = ref<LaunchCheckResult[]>([])
const preparations = ref<LabPreparation[]>([])
const problem = ref('')
const busy = ref(false)
const loading = ref(false)
let poll: ReturnType<typeof setTimeout> | undefined

const prepared = computed(() => preparations.value.length > 0)
const anyWaiting = computed(() => preparations.value.some(p => p.status === 'waiting'))
const anyOpen = computed(() => preparations.value.some(p => p.status === 'waiting' || p.status === 'preparing'))
const anyCanLaunch = computed(() => checks.value.some(c => c.can_launch))
const readyCount = computed(() => preparations.value.filter(p => p.status === 'ready').length)

function nameOf(userId: string): string {
  const learner = learners.value.find(m => m.user_id === userId)
  return learner ? groupMemberName(learner) : userId
}

const rows = computed(() => prepared.value
  ? preparations.value.map(p => ({ userId: p.user_id, name: nameOf(p.user_id), label: t(`prepareClass.status.${p.status}`), badge: BADGES[p.status], why: preparationWhy(p) }))
  : checks.value.map(c => ({ userId: c.user_id, name: nameOf(c.user_id), ...checkVerdict(c) })))

function checkVerdict(check: LaunchCheckResult) {
  if (!check.can_launch) return { label: t('prepareClass.cannotLaunch'), badge: 'badge-danger', why: reasonSentence(check.reason, check.message, check) }
  if (check.fits_now === false) return { label: t('prepareClass.notNow'), badge: 'badge-warning', why: reasonSentence(check.now_reason, check.now_message, check) }
  // A learning path holds the learner: the trainer's start goes through, and says it skips the order.
  const held = check.path_lock?.previous_scenario_title
  return { label: t('prepareClass.canLaunch'), badge: 'badge-success', why: held ? t('prepareClass.held', { lab: held }) : '' }
}

// Why a preparation was refused or failed, in the trainer's words; a run the
// learner already had counts as ready, and says so.
function preparationWhy(p: LabPreparation): string {
  if (p.reason === 'session_exists') return t('prepareClass.alreadyRunning')
  if (p.status !== 'refused' && p.status !== 'failed') return ''
  if (p.reason && FAILURES.includes(p.reason)) return t(`prepareClass.failure.${p.reason}`)
  if (p.reason && NOT_AHEAD.includes(p.reason)) return t(`prepareClass.notAhead.${p.reason}`)
  return reasonSentence(p.reason, p.message, { user_id: p.user_id, scenario_id: props.scenarioId, can_launch: false })
}

function stopPolling() {
  clearTimeout(poll)
  poll = undefined
}

function follow(answer: LabPreparation[]) {
  preparations.value = answer
  stopPolling()
  if (anyOpen.value && props.visible) poll = setTimeout(refresh, POLL_MS)
}

async function refresh() {
  try {
    follow(await teacherService.getClassLabPreparation(props.groupId, props.scenarioId))
  } catch {
    problem.value = t('prepareClass.loadFailed')
  }
}

// The learners only: the class's owner and managers do not run its labs.
async function load() {
  problem.value = ''
  checks.value = []
  preparations.value = []
  loading.value = true
  try {
    const [roster, underWay] = await Promise.all([
      fetchGroupMembers(props.groupId),
      teacherService.getClassLabPreparation(props.groupId, props.scenarioId)
    ])
    learners.value = roster.filter(m => m.role === 'member')
    if (underWay.length > 0) return follow(underWay)
    checks.value = await teacherService.getClassLaunchCheck(props.groupId, props.scenarioId)
  } catch {
    problem.value = t('prepareClass.loadFailed')
  } finally {
    loading.value = false
  }
}

async function prepare() {
  busy.value = true
  problem.value = ''
  try {
    follow(await teacherService.prepareClassLab(props.groupId, props.scenarioId))
  } catch {
    problem.value = t('prepareClass.prepareFailed')
  } finally {
    busy.value = false
  }
}

async function stop() {
  busy.value = true
  try {
    follow(await teacherService.cancelClassLabPreparation(props.groupId, props.scenarioId))
  } catch {
    problem.value = t('prepareClass.loadFailed')
  } finally {
    busy.value = false
  }
}

watch(() => props.visible, open => (open ? load() : stopPolling()), { immediate: true })
onBeforeUnmount(stopPolling)
</script>

<style scoped>
.labinux-prepare-class-summary {
  min-height: 1.5rem;
  margin: var(--spacing-sm) 0;
  font-weight: var(--font-weight-semibold);
}

.labinux-prepare-class-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 24rem;
  overflow-y: auto;
}

.labinux-prepare-class-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--spacing-xs) var(--spacing-sm);
  align-items: center;
  padding: var(--spacing-sm) 0;
  border-bottom: 1px solid var(--color-border);
}

.labinux-prepare-class-why {
  grid-column: 1 / -1;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}
</style>
