<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The form of a learning path, for administrators and for trainers: the
 * store's fields, and its labs in order. ocf-core reads a path without its
 * labs that no longer resolve, so an edit sends the labs only when they
 * changed: sending that list back unchanged would drop them for good.
 */
-->

<template>
  <EntityModal
    :visible="visible"
    :entity="path"
    :entity-store="pathsStore"
    entity-name="learning-paths"
    :title="path ? t('pathForm.editTitle', { name: path.title }) : t('pathForm.addTitle')"
    :save-text="path ? t('pathForm.save') : undefined"
    :fixed-values="formFixedValues"
    :initial-values="draft"
    @submit="data => emit('submit', data)"
    @modify="data => emit('modify', withChangedLabs(data, path!))"
    @close="emit('close')"
  >
    <template #field-scenario_ids="{ value, update, inputId }">
      <!-- An edit reaches every class running the path: said before saving. -->
      <p v-if="path?.classes?.length" class="labinux-field-help is-warning" role="note" data-testid="path-form-classes">
        {{ t('pathForm.classes', { n: path.classes.length, names: path.classes.map(group => group.name).join(', ') }, path.classes.length) }}
      </p>
      <PathLabsPicker :input-id="inputId" :model-value="value || []" :labs="labs" @update:model-value="update" />
    </template>
  </EntityModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import EntityModal from '../Modals/EntityModal.vue'
import PathLabsPicker from './PathLabsPicker.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useLearningPathsStore, type LearningPath } from '../../stores/learningPaths'

const props = defineProps<{
  visible: boolean
  /** The path being edited; none for a new one. */
  path?: LearningPath | null
  /** The labs the author may put on it. */
  labs: { id: string, title: string }[]
  /** Values the page decides (a trainer's organization): not shown, sent with the form. */
  fixedValues?: Record<string, unknown>
  /** What a new path's form opens on: a copy of another path. */
  draft?: Record<string, unknown>
}>()
const emit = defineEmits<{ submit: [data: Record<string, any>], modify: [data: Record<string, any>], close: [] }>()

const { t } = useTranslations({
  en: { pathForm: { addTitle: 'New learning path', editTitle: 'Edit the learning path "{name}"', save: 'Save',
    classes: '1 class uses this learning path: {names}. Your changes apply from its next launches. | {n} classes use this learning path: {names}. Your changes apply from their next launches.' } },
  fr: { pathForm: { addTitle: 'Nouveau parcours', editTitle: 'Modifier le parcours "{name}"', save: 'Enregistrer',
    classes: 'Ce parcours est utilisé par 1 classe\u00a0: {names}. Vos changements s\'appliquent à ses prochains lancements. | Ce parcours est utilisé par {n} classes\u00a0: {names}. Vos changements s\'appliquent à leurs prochains lancements.' } }
})

const pathsStore = useLearningPathsStore()

// A path with no organization (the platform's) has no trainers to share it with.
const formFixedValues = computed(() => props.path?.organization_id ?? props.fixedValues?.organization_id
  ? props.fixedValues
  : { ...props.fixedValues, shared_in_org: false })

const idsOf = (ids: unknown) => (Array.isArray(ids) ? ids.join() : '')
function withChangedLabs(data: Record<string, any>, editing: LearningPath) {
  const { scenario_ids: ids, ...rest } = data
  return idsOf(ids) === idsOf(editing.scenario_ids) ? rest : data
}
</script>
