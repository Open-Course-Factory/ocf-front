<!-- The root of every page of the application: the one place that sets a page's
     width, its margins and the room between its parts. A page never sets its own
     (tests/styles/pageWidth.test.ts). -->
<template>
  <div class="labinux-page"><slot /></div>
</template>

<style scoped>
.labinux-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: var(--spacing-lg) var(--spacing-sm) var(--spacing-2xl);
}

@media (max-width: 768px) {
  .labinux-page {
    gap: 12px;
    padding: var(--spacing-md) 0;
  }
}
</style>
