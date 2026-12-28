<!-- The learning paths of the platform: labs to play in order, which
     administrators write and learners follow (Pages/MyPaths.vue). -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Entity from '../Entity.vue'
import EntityModal from '../../Modals/EntityModal.vue'
import PathLabsPicker from '../../LearningPaths/PathLabsPicker.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useLearningPathsStore, type LearningPath } from '../../../stores/learningPaths'
import { useScenariosStore } from '../../../stores/scenarios'

const { t } = useTranslations({
  en: { adminLearningPaths: { addTitle: 'New learning path', editTitle: 'Edit the learning path {name}' } },
  fr: { adminLearningPaths: { addTitle: 'Nouveau parcours', editTitle: 'Modifier le parcours {name}' } }
})

const entityStore = useLearningPathsStore()
const scenariosStore = useScenariosStore()

const labs = ref<{ id: string, title: string }[]>([])
onMounted(async () => {
  labs.value = await scenariosStore.loadActiveEntities()
})

// ocf-core reads a path without its labs that no longer resolve: sending that
// list back unchanged would drop them for good, so it goes only when changed.
const idsOf = (ids: unknown) => (Array.isArray(ids) ? ids.join() : '')
function withChangedLabs(data: Record<string, any>, editing: LearningPath) {
  const { scenario_ids: ids, ...rest } = data
  return idsOf(ids) === idsOf(editing.scenario_ids) ? rest : data
}
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'learning-paths'" :entity-store="entityStore">
      <template #modal="{ showModal, entityToEdit, onSubmit, onModify, onClose }">
        <EntityModal
          :visible="showModal"
          :entity="entityToEdit"
          :entity-store="entityStore"
          entity-name="learning-paths"
          :title="entityToEdit ? t('adminLearningPaths.editTitle', { name: entityToEdit.title }) : t('adminLearningPaths.addTitle')"
          @submit="onSubmit"
          @modify="data => onModify(withChangedLabs(data, entityToEdit))"
          @close="onClose"
        >
          <template #field-scenario_ids="{ value, update, inputId }">
            <PathLabsPicker :input-id="inputId" :model-value="value || []" :labs="labs" @update:model-value="update" />
          </template>
        </EntityModal>
      </template>
    </Entity>
  </div>
</template>
