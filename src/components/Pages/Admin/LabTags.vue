<!-- The lab tags of the platform: what authors file their labs under, and the
     colours a lab takes from its first tag. -->
<script setup lang="ts">
import Entity from '../Entity.vue'
import { useLabTagsStore } from '../../../stores/labTags'

const entityStore = useLabTagsStore()
</script>

<template>
  <div class="wrapper">
    <Entity
      :entity-name="'lab-tags'"
      :entity-store="entityStore"
    />
  </div>
</template>
