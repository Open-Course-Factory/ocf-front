<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab's tags, in order: the author picks them from the platform's list,
 * moves one earlier or removes it. The first gives the lab its colours
 * (labPalette), so its swatch is shown beside each tag. A learning path
 * picks its labs in order with it too, with its own words.
 */
-->

<template>
  <div class="labinux-lab-tags">
    <ul v-if="modelValue.length" class="labinux-lab-tags-list">
      <li v-for="(key, index) in modelValue" :key="key" class="labinux-lab-tag" data-testid="lab-tag">
        <span v-if="numbered" class="labinux-lab-tag-position" data-testid="lab-tag-position">{{ index + 1 }}</span>
        <span class="labinux-lab-tag-swatch" :style="{ background: swatchOf(key) }" aria-hidden="true"></span>
        <span class="labinux-lab-tag-name">{{ nameOf(key) }}</span>
        <button v-if="index > 0" type="button" class="btn-icon" :aria-label="t('labTagPicker.earlier', { name: nameOf(key) })" :title="t('labTagPicker.earlier', { name: nameOf(key) })" data-testid="lab-tag-earlier" @click="moveEarlier(index)">
          <ArrowLeft :size="14" aria-hidden="true" />
        </button>
        <button type="button" class="btn-icon" :aria-label="t('labTagPicker.remove', { name: nameOf(key) })" :title="t('labTagPicker.remove', { name: nameOf(key) })" data-testid="lab-tag-remove" @click="remove(index)">
          <X :size="14" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <select v-if="offered.length" :id="inputId" class="form-control" value="" data-testid="lab-tag-add" @change="add">
      <option value="">{{ addLabel ?? t('labTagPicker.add') }}</option>
      <option v-for="tag in offered" :key="tag.key" :value="tag.key">{{ tag.name }}</option>
    </select>
    <small class="labinux-lab-tags-hint">{{ hint ?? t('labTagPicker.hint') }}</small>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, X } from 'lucide-vue-next'
import { computed } from 'vue'
import { posterPalette, tagPalette } from '../Showcase/posterPalette'
import { useTranslations } from '../../composables/useTranslations'
import type { LabTag } from '../../services/domain/scenario'

const props = withDefaults(defineProps<{
  /** The keys of the lab's tags, in order. */
  modelValue: string[]
  /** The platform's tags, named in the app's language. */
  options: LabTag[]
  inputId?: string
  /** The first option and the line under the list, for a pick that is not of tags. */
  addLabel?: string
  hint?: string
  /** Show each one's place: where the order is what the pick is about. */
  numbered?: boolean
}>(), { inputId: undefined, addLabel: undefined, hint: undefined })
const emit = defineEmits<{ 'update:modelValue': [keys: string[]] }>()

const { t } = useTranslations({
  en: { labTagPicker: { add: 'Add a tag…', hint: 'The first tag gives the lab its colours.', earlier: 'Move {name} earlier', remove: 'Remove {name}' } },
  fr: { labTagPicker: { add: 'Ajouter un tag…', hint: 'Le premier tag donne ses couleurs au lab.', earlier: 'Placer {name} avant', remove: 'Retirer {name}' } }
})

const byKey = computed(() => new Map(props.options.map(tag => [tag.key, tag])))
// A tag removed from the platform's list still shows, by its key, until the author removes it.
const nameOf = (key: string) => byKey.value.get(key)?.name ?? key
const swatchOf = (key: string) => (tagPalette(byKey.value.get(key)?.color ?? '') ?? posterPalette(key)).bg
const offered = computed(() => props.options.filter(tag => !props.modelValue.includes(tag.key)))

function add(event: Event) {
  const select = event.target as HTMLSelectElement
  if (select.value) emit('update:modelValue', [...props.modelValue, select.value])
  select.value = ''
}

function moveEarlier(index: number) {
  const keys = [...props.modelValue]
  ;[keys[index - 1], keys[index]] = [keys[index], keys[index - 1]]
  emit('update:modelValue', keys)
}

function remove(index: number) {
  emit('update:modelValue', props.modelValue.filter((_, at) => at !== index))
}
</script>

<style scoped>
.labinux-lab-tags {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.labinux-lab-tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-lab-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 4px 2px 10px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.labinux-lab-tag-swatch {
  width: 10px;
  height: 10px;
  border-radius: var(--border-radius-full);
}

.labinux-lab-tag-position {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.labinux-lab-tags-hint {
  color: var(--color-text-muted);
}
</style>
