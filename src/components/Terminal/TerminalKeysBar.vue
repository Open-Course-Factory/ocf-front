<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The keys a phone keyboard lacks for a shell. Each key acts on pointerdown
 * and cancels it: a click would move the focus off the terminal, and the
 * phone would close its keyboard.
 */
-->

<template>
  <div class="ocf-terminal-keys" role="toolbar" :aria-label="t('terminalKeys.bar')">
    <!-- Sticky: held for the next key, typed on the bar or on the phone. -->
    <Button
      :variant="ctrl ? 'primary' : 'outline-secondary'"
      size="sm"
      class="ocf-terminal-key"
      :aria-pressed="ctrl"
      @pointerdown.prevent="emit('update:ctrl', !ctrl)"
    >Ctrl</Button>
    <Button
      v-for="key in PHONE_KEYS"
      :key="key"
      variant="outline-secondary"
      size="sm"
      class="ocf-terminal-key"
      :aria-label="labels[key].name"
      @pointerdown.prevent="emit('key', key)"
    >{{ labels[key].glyph }}</Button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Button from '../UI/Button.vue'
import { useTranslations } from '../../composables/useTranslations'
import { PHONE_KEYS, type PhoneKey } from '../../utils/phoneKeys'

defineProps<{ ctrl: boolean }>()
const emit = defineEmits<{ key: [key: PhoneKey], 'update:ctrl': [held: boolean] }>()

const { t } = useTranslations({
  en: { terminalKeys: { bar: 'Terminal keys', up: 'Up arrow', down: 'Down arrow', left: 'Left arrow', right: 'Right arrow', pipe: 'Pipe', tilde: 'Tilde', slash: 'Slash', dash: 'Dash' } },
  fr: { terminalKeys: { bar: 'Touches du terminal', up: 'Flèche haut', down: 'Flèche bas', left: 'Flèche gauche', right: 'Flèche droite', pipe: 'Barre verticale', tilde: 'Tilde', slash: 'Barre oblique', dash: 'Tiret' } }
})

const labels = computed<Record<PhoneKey, { glyph: string, name: string }>>(() => ({
  esc: { glyph: 'Esc', name: 'Esc' },
  tab: { glyph: 'Tab', name: 'Tab' },
  up: { glyph: '↑', name: t('terminalKeys.up') },
  down: { glyph: '↓', name: t('terminalKeys.down') },
  left: { glyph: '←', name: t('terminalKeys.left') },
  right: { glyph: '→', name: t('terminalKeys.right') },
  '|': { glyph: '|', name: t('terminalKeys.pipe') },
  '~': { glyph: '~', name: t('terminalKeys.tilde') },
  '/': { glyph: '/', name: t('terminalKeys.slash') },
  '-': { glyph: '-', name: t('terminalKeys.dash') }
}))
</script>

<style scoped>
/* One row that scrolls sideways on the narrowest phones rather than wrapping:
   a second row would push the terminal up. */
.ocf-terminal-keys {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
  overflow-x: auto;
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  touch-action: manipulation;
}

.ocf-terminal-key {
  flex: 0 0 auto;
  min-width: 2.5rem;
  font-family: var(--font-family-monospace);
}
</style>
