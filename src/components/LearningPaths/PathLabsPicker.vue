<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The labs of a learning path, in the order learners play them: numbered,
 * each one moved up or down or removed, and the labs left to add below. The
 * admin page and the trainers' page draw it in the path form.
 */
-->

<template>
  <div class="labinux-path-labs">
    <ol v-if="modelValue.length" class="labinux-path-labs-list">
      <li v-for="(id, index) in modelValue" :key="id" class="labinux-path-lab" data-testid="path-lab">
        <span class="badge badge-soft-neutral badge-rank">{{ index + 1 }}</span>
        <span class="labinux-path-lab-title">{{ titleOf(id) }}</span>
        <button type="button" class="btn-icon" :disabled="index === 0" :aria-label="t('pathLabsPicker.up', { title: titleOf(id) })" :title="t('pathLabsPicker.up', { title: titleOf(id) })" data-testid="path-lab-up" @click="swap(index, index - 1)">
          <ArrowUp :size="16" aria-hidden="true" />
        </button>
        <button type="button" class="btn-icon" :disabled="index === modelValue.length - 1" :aria-label="t('pathLabsPicker.down', { title: titleOf(id) })" :title="t('pathLabsPicker.down', { title: titleOf(id) })" data-testid="path-lab-down" @click="swap(index, index + 1)">
          <ArrowDown :size="16" aria-hidden="true" />
        </button>
        <button type="button" class="btn-icon" :aria-label="t('pathLabsPicker.remove', { title: titleOf(id) })" :title="t('pathLabsPicker.remove', { title: titleOf(id) })" data-testid="path-lab-remove" @click="remove(index)">
          <X :size="16" aria-hidden="true" />
        </button>
      </li>
    </ol>
    <select v-if="offered.length" :id="inputId" class="labinux-input" value="" data-testid="path-lab-add" @change="add">
      <option value="">{{ t('pathLabsPicker.add') }}</option>
      <option v-for="lab in offered" :key="lab.id" :value="lab.id">{{ lab.title }}</option>
    </select>
    <small class="labinux-path-labs-hint">{{ t('pathLabsPicker.hint') }}</small>
  </div>
</template>

<script setup lang="ts">
import { ArrowDown, ArrowUp, X } from 'lucide-vue-next'
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'

const props = withDefaults(defineProps<{
  /** The ids of the path's labs, in order. */
  modelValue: string[]
  /** The labs the author may put on the path. */
  labs: { id: string, title: string }[]
  inputId?: string
}>(), { inputId: undefined })
const emit = defineEmits<{ 'update:modelValue': [ids: string[]] }>()

const { t } = useTranslations({
  en: { pathLabsPicker: { add: 'Add a lab…', hint: 'Learners play the labs in this order.', up: 'Move {title} up', down: 'Move {title} down', remove: 'Remove {title}' } },
  fr: { pathLabsPicker: { add: 'Ajouter un lab…', hint: 'Les labs se font dans cet ordre.', up: 'Monter {title}', down: 'Descendre {title}', remove: 'Retirer {title}' } }
})

const byId = computed(() => new Map(props.labs.map(lab => [lab.id, lab.title])))
// A lab the author may no longer pick still shows, by its id, until they remove it.
const titleOf = (id: string) => byId.value.get(id) ?? id
const offered = computed(() => props.labs.filter(lab => !props.modelValue.includes(lab.id)))

function add(event: Event) {
  const select = event.target as HTMLSelectElement
  if (select.value) emit('update:modelValue', [...props.modelValue, select.value])
  select.value = ''
}

function swap(index: number, other: number) {
  const ids = [...props.modelValue]
  ;[ids[index], ids[other]] = [ids[other], ids[index]]
  emit('update:modelValue', ids)
}

function remove(index: number) {
  emit('update:modelValue', props.modelValue.filter((_, at) => at !== index))
}
</script>

<style scoped>
.labinux-path-labs {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.labinux-path-labs-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
}

.labinux-path-lab {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 4px var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.labinux-path-lab + .labinux-path-lab {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-path-lab-title {
  flex: 1;
  min-width: 0;
}

.labinux-path-labs-hint {
  color: var(--color-text-muted);
}
</style>
