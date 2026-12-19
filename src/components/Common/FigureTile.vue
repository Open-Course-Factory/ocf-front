<!-- One figure of a summary: a large number over what it counts. `alarm` marks
     a count that should stay at zero: above zero, the tile turns red. -->
<template>
  <div class="labinux-figure" :class="{ 'is-alarm': alarm && value > 0 }">
    <span class="labinux-figure-value">{{ value }}</span>
    <span class="labinux-figure-label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string, value: number, alarm?: boolean }>()
</script>

<style scoped>
.labinux-figure {
  flex: 1 1 150px;
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
}

.labinux-figure-value {
  font-size: 1.625rem;
  line-height: 1.2;
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.labinux-figure-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-figure.is-alarm {
  border-color: var(--color-danger-border);
}

.labinux-figure.is-alarm .labinux-figure-value {
  color: var(--color-danger-text);
}
</style>
