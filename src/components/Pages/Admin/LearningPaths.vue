<!-- The learning paths of the platform: labs to play in order, which
     administrators write and learners follow (Pages/MyPaths.vue). -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Entity from '../Entity.vue'
import PathFormModal from '../../LearningPaths/PathFormModal.vue'
import { useLearningPathsStore } from '../../../stores/learningPaths'
import { useScenariosStore } from '../../../stores/scenarios'

const entityStore = useLearningPathsStore()
const scenariosStore = useScenariosStore()

const labs = ref<{ id: string, title: string }[]>([])
onMounted(async () => {
  labs.value = await scenariosStore.loadActiveEntities()
})
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'learning-paths'" :entity-store="entityStore">
      <template #modal="{ showModal, entityToEdit, onSubmit, onModify, onClose }">
        <PathFormModal :visible="showModal" :path="entityToEdit" :labs="labs" @submit="onSubmit" @modify="onModify" @close="onClose" />
      </template>
    </Entity>
  </div>
</template>
