<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A search field that offers a list to pick from (a combobox): the caller
 * narrows the options from the typed text, the arrows and Enter or a click
 * pick one. The entity form's searchable selects and the learning path lab
 * picker both use it, so its keyboard and its accessibility live here once.
 */
-->

<template>
  <div class="labinux-search-select">
    <input
      :id="inputId"
      :value="query"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="isOpen ? 'true' : 'false'"
      :aria-controls="listboxId"
      :aria-activedescendant="isOpen && options.length ? `${listboxId}-${active}` : undefined"
      class="labinux-input"
      :placeholder="placeholder"
      :disabled="disabled"
      v-bind="$attrs"
      @input="type(($event.target as HTMLInputElement).value)"
      @focus="open"
      @blur="isOpen = false"
      @keydown.down.prevent="highlight(1)"
      @keydown.up.prevent="highlight(-1)"
      @keydown.enter.prevent="isOpen && options[active] !== undefined && pick(options[active])"
      @keydown.esc="isOpen = false"
    />
    <!-- Nothing to show before a search that has found nothing yet. -->
    <!-- In the flow, not over what follows: inside a form's scroll, a list laid
         over the content is cut off at the form's edge. -->
    <div v-if="isOpen && (searching || options.length || query)" :id="listboxId" ref="listbox" role="listbox" class="labinux-listbox is-in-flow">
      <div v-if="searching" class="labinux-option is-note">{{ searchingText }}</div>
      <template v-else>
        <div
          v-for="(option, index) in options"
          :id="`${listboxId}-${index}`"
          :key="optionKey(option)"
          role="option"
          :aria-selected="index === active"
          class="labinux-option"
          @mousedown.prevent="pick(option)"
        >{{ optionLabel(option) }}</div>
        <div v-if="!options.length" class="labinux-option is-note">{{ noMatchText }}</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts" generic="Option">
import { nextTick, ref, useId, watch } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  /** The typed text. */
  query: string
  /** The options the typed text leaves, the caller's to narrow. */
  options: Option[]
  optionKey: (option: Option) => string
  optionLabel: (option: Option) => string
  noMatchText: string
  inputId?: string
  placeholder?: string
  disabled?: boolean
  /** The options are on their way (a search on the server). */
  searching?: boolean
  searchingText?: string
}>()
const emit = defineEmits<{ 'update:query': [query: string], pick: [option: Option], focus: [] }>()

const listboxId = useId()
const isOpen = ref(false)
const active = ref(0)

// Opened at the bottom of a scrolled form, the list scrolls into sight.
const listbox = ref<HTMLElement>()
watch(isOpen, async opened => {
  if (!opened) return
  await nextTick()
  listbox.value?.scrollIntoView?.({ block: 'nearest' })
})

function open() {
  isOpen.value = true
  active.value = 0
  emit('focus')
}

function type(text: string) {
  isOpen.value = true
  active.value = 0
  emit('update:query', text)
}

function highlight(step: number) {
  if (!props.options.length) return
  isOpen.value = true
  active.value = (active.value + step + props.options.length) % props.options.length
}

function pick(option: Option) {
  emit('pick', option)
  active.value = 0
  isOpen.value = false
}
</script>

<style scoped>
.labinux-search-select {
  position: relative;
}
</style>
