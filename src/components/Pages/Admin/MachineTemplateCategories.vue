<script setup lang="ts">
import Entity from '../Entity.vue'
import { useMachineTemplateCategoriesStore } from '../../../stores/machineTemplateCategories'

const entityStore = useMachineTemplateCategoriesStore()
</script>

<template>
    <div class="wrapper">
        <Entity
            :entity-name="'machine-template-categories'"
            :entity-store="entityStore"
        />
    </div>
</template>
