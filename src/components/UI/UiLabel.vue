<!-- The name of a button or a field as it reads on screen, set apart from the
     sentence around it so the reader knows what to look for (the help board's
     chips). -->
<template>
  <span class="ocf-ui-label"><slot /></span>
</template>

<style scoped>
.ocf-ui-label {
  padding: 1px 6px;
  font-size: 0.88em;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-sm);
  white-space: nowrap;
}

/* On a card (a row of the help), the label sits on the sunken colour. */
:global(.step-card) .ocf-ui-label {
  background: var(--color-bg-sunken);
}
</style>
