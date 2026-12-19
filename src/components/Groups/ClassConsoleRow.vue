<!-- One row of Mes classes (board 455, Main; decisions 3, 4, 17). The name opens
     En direct, or the results of an archived class; the menu reaches the other
     pages. Every learner figure is stated over the apprenants (#480), never the
     roster, so the row and the class pages agree on the size of a class. -->
<template>
  <tr data-testid="class-row">
    <td>
      <router-link :to="pageOf(isArchived ? 'results' : 'live')" class="labinux-console-name" data-testid="class-name">{{ row.label }}</router-link>
      <div v-if="row.groups.length" class="labinux-console-line">
        {{ t('consoleRow.groups') }}
        <template v-for="(group, index) in row.groups" :key="group.group_id">
          <router-link :to="pageOf('live', group.group_id)">{{ group.display_name }}</router-link><template v-if="index < row.groups.length - 1">, </template>
        </template>
      </div>
      <div v-if="row.groupOnly" class="labinux-console-line">{{ t('consoleRow.groupOnly') }}</div>
    </td>
    <td>
      {{ periodLabel(summary) }}
      <div v-if="expiryLine" class="labinux-console-line">{{ expiryLine }}</div>
    </td>
    <td>
      <span :class="['labinux-console-live', { 'is-live': summary.live_session_count > 0 }]">
        <span class="labinux-console-dot" aria-hidden="true"></span>{{ t('consoleRow.connected', { live: summary.live_session_count, total: learners }, summary.live_session_count) }}
      </span>
      <div v-if="idleLine" class="labinux-console-line">{{ idleLine }}</div>
    </td>
    <td>
      <div v-for="assignment in summary.assignments" :key="assignment.assignment_id" class="labinux-console-lab">
        <div class="labinux-console-lab-title">{{ assignment.scenario_title }}</div>
        <div class="labinux-console-line">
          {{ doneLine(assignment.completed_count) }}
          <span v-if="assignment.deadline" :class="['labinux-pill', { 'is-warning': isSoon(assignment.deadline) }]">{{ t('consoleRow.due', { date: formatDate(assignment.deadline) }) }}</span>
        </div>
      </div>
      <span v-if="!summary.assignments.length" class="labinux-console-line">
        {{ t('consoleRow.noLab') }} <router-link :to="pageOf('scenarios')">{{ t('consoleRow.giveLab') }}</router-link>
      </span>
    </td>
    <td><ClassPhasePill :group="summary" /></td>
    <td class="is-action">
      <DropdownMenu class="labinux-menu">
        <template #trigger="{ open }">
          <button type="button" class="labinux-icon-btn" aria-haspopup="menu" :aria-expanded="open" :aria-label="t('consoleRow.more', { name: row.label })">
            <EllipsisVertical :size="20" aria-hidden="true" />
          </button>
        </template>
        <router-link v-for="item in menu" :key="item.page" :to="pageOf(item.page)" role="menuitem" class="labinux-menu-item">{{ t(`consoleRow.menu.${item.label}`) }}</router-link>
      </DropdownMenu>
    </td>
  </tr>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { EllipsisVertical } from 'lucide-vue-next'
import DropdownMenu from '../Common/DropdownMenu.vue'
import ClassPhasePill from '../Organizations/ClassPhasePill.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useClassPeriodLabel } from '../../composables/useClassPeriodLabel'
import { CLASS_PAGE_NAMES, type ClassPageKey } from '../../router/classPages'
import { classLearnerCount, isInactiveClass } from '../../services/domain/scenario/teacherService'
import type { ClassConsoleRow } from '../../utils/classConsoleSections'

/** A deadline within two days: the teacher can still act on it. */
const DEADLINE_SOON_MS = 48 * 60 * 60 * 1000
/** An archive date earns its line only two weeks ahead; every class has one. */
const EXPIRY_SOON_MS = 14 * 24 * 60 * 60 * 1000
/** Core's window, used only when a payload carries no idle_threshold_minutes. */
const DEFAULT_IDLE_THRESHOLD_MINUTES = 10

const props = defineProps<{ row: ClassConsoleRow }>()

const { t } = useTranslations({
  en: {
    consoleRow: {
      groups: 'Groups:',
      groupOnly: 'You run this group, not the whole class.',
      archivesOn: 'Labinux archives it on {date}',
      connected: '{live} of {total} connected | {live} of {total} connected | {live} of {total} connected',
      idle: '{n} learner has not moved on for {minutes} min | {n} learners have not moved on for {minutes} min',
      done: 'Nobody has finished yet | {n} of {total} has finished | {n} of {total} have finished',
      due: 'Due {date}',
      noLab: 'This class has no lab yet.',
      giveLab: 'Give a lab',
      more: 'More actions on {name}',
      menu: { live: 'Follow live', members: 'Learners', prepare: 'Prepare', results: 'Results', openResults: 'Open the results', settings: 'Settings' }
    }
  },
  fr: {
    consoleRow: {
      groups: 'Groupes :',
      groupOnly: 'Vous animez ce groupe, pas toute la classe.',
      archivesOn: "Labinux l'archive le {date}",
      connected: '{live} connecté sur {total} | {live} connecté sur {total} | {live} connectés sur {total}',
      idle: "{n} apprenant n'avance plus depuis {minutes} min | {n} apprenants n'avancent plus depuis {minutes} min",
      done: "Personne n'a encore terminé | {n} sur {total} a terminé | {n} sur {total} ont terminé",
      due: 'À rendre le {date}',
      noLab: "Cette classe n'a pas encore de lab.",
      giveLab: 'Donner un lab',
      more: 'Autres actions sur {name}',
      menu: { live: 'Suivre en direct', members: 'Apprenants', prepare: 'Préparer', results: 'Bilan', openResults: 'Ouvrir le bilan', settings: 'Réglages' }
    }
  }
})

const { formatDate } = useFormatters()
const { periodLabel } = useClassPeriodLabel()

const summary = computed(() => props.row.summary)
const isArchived = computed(() => isInactiveClass(summary.value))
const learners = computed(() => classLearnerCount(summary.value))

const menu = computed<{ page: ClassPageKey, label: string }[]>(() => isArchived.value
  ? [{ page: 'results', label: 'openResults' }, { page: 'members', label: 'members' }, { page: 'settings', label: 'settings' }]
  : [{ page: 'live', label: 'live' }, { page: 'members', label: 'members' }, { page: 'scenarios', label: 'prepare' }, { page: 'results', label: 'results' }, { page: 'settings', label: 'settings' }])

const millisecondsUntil = (date: string) => new Date(date).getTime() - Date.now()
// A deadline already past is history, not urgency; an unparsable one is NaN and fails both tests.
const isSoon = (date: string) => { const left = millisecondsUntil(date); return left >= 0 && left <= DEADLINE_SOON_MS }

const expiryLine = computed(() => {
  const expiry = summary.value.expires_at
  if (isArchived.value || !expiry) return ''
  const left = millisecondsUntil(expiry)
  return left >= 0 && left <= EXPIRY_SOON_MS ? t('consoleRow.archivesOn', { date: formatDate(expiry) }) : ''
})

// Idle is measured on lab progress, not on keystrokes or connection: the
// sentence says "no longer moves on", never "away". Absent and 0 both say nothing.
const idleLine = computed(() => {
  const idle = summary.value.idle_member_count
  if (!(idle && idle > 0)) return ''
  const minutes = summary.value.idle_threshold_minutes ?? DEFAULT_IDLE_THRESHOLD_MINUTES
  return t('consoleRow.idle', { n: idle, minutes }, idle)
})

// Zero, one and several each have their own sentence.
const doneLine = (completed: number) => t('consoleRow.done', { n: completed, total: learners.value }, completed)

const pageOf = (page: ClassPageKey, id = summary.value.group_id) => ({ name: CLASS_PAGE_NAMES[page], params: { id } })
</script>

<style scoped>
.labinux-console-name {
  font-weight: var(--font-weight-semibold);
}

.labinux-console-line {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.labinux-console-lab + .labinux-console-lab {
  margin-top: 8px;
}

.labinux-console-lab-title {
  color: var(--color-text-primary);
}

.labinux-console-live {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
}

.labinux-console-live.is-live {
  color: var(--color-success-text);
  font-weight: var(--font-weight-semibold);
}

.labinux-console-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-border-medium);
}

.labinux-console-live.is-live .labinux-console-dot {
  background: var(--color-success);
}
</style>
