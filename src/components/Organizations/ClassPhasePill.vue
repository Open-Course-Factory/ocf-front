<!-- Where a class stands, as a pill (board 457): À venir, En cours, Terminée, Archivée. -->
<template>
  <span class="labinux-pill" :class="TONES[phase]" data-testid="class-phase">{{ t(`classPhase.${phase}`) }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { currentUserTimezone } from '../../composables/useFormatters'
import { classPhase, type ClassPhase } from '../../utils/classPhase'
import type { ClassGroup } from '../../types/group'

const props = defineProps<{ group: Pick<ClassGroup, 'course_days' | 'archived_at'> }>()

const TONES: Record<ClassPhase, string> = { upcoming: 'is-info', running: 'is-success', ended: '', archived: '' }

const { t } = useTranslations({
  en: { classPhase: { upcoming: 'Upcoming', running: 'Running', ended: 'Ended', archived: 'Archived' } },
  fr: { classPhase: { upcoming: 'À venir', running: 'En cours', ended: 'Terminée', archived: 'Archivée' } },
})

// The person's calendar day (YYYY-MM-DD): a course day is a date, not an instant.
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: currentUserTimezone() })
const phase = computed(() => classPhase(props.group, today()))
</script>
