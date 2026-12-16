<!-- A list of ListRow, in one frame; on a small screen each row is its own card. -->
<template>
  <div class="labinux-row-list">
    <slot />
    <Button v-if="moreLabel" class="labinux-row-list-more" variant="ghost" @click="emit('more')">{{ moreLabel }}</Button>
  </div>
</template>

<script setup lang="ts">
import Button from '../UI/Button.vue'

/** `moreLabel`: the button that shows the rest of the list; none without it. */
defineProps<{ moreLabel?: string }>()
const emit = defineEmits<{ more: [] }>()
</script>

<style scoped>
.labinux-row-list {
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-row-list-more {
  width: 100%;
  color: var(--color-link);
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

@media (max-width: 768px) {
  .labinux-row-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: none;
    border: 0;
  }
}
</style>
