<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The labs of a learning path, in the order learners play them: numbered,
 * each one moved up or down or removed, and a search for the labs left to
 * add. The admin page and the trainers' page draw it in the path form. The
 * search is the form's combobox (EntityModal's searchable select, its
 * .labinux-listbox and .labinux-option).
 */
-->

<template>
  <div class="labinux-path-labs">
    <ol v-if="modelValue.length" ref="list" class="labinux-path-labs-list" :aria-label="t('pathLabsPicker.list')">
      <li v-for="(id, index) in modelValue" :key="id" class="labinux-path-lab" data-testid="path-lab">
        <span class="badge badge-soft-neutral badge-rank">{{ index + 1 }}</span>
        <span class="labinux-path-lab-title">{{ titleOf(id) }}</span>
        <button type="button" class="btn-icon" :disabled="index === 0" :aria-label="t('pathLabsPicker.up', { title: titleOf(id) })" :title="t('pathLabsPicker.up', { title: titleOf(id) })" data-testid="path-lab-up" @click="move(index, -1)">
          <ArrowUp :size="16" aria-hidden="true" />
        </button>
        <button type="button" class="btn-icon" :disabled="index === modelValue.length - 1" :aria-label="t('pathLabsPicker.down', { title: titleOf(id) })" :title="t('pathLabsPicker.down', { title: titleOf(id) })" data-testid="path-lab-down" @click="move(index, 1)">
          <ArrowDown :size="16" aria-hidden="true" />
        </button>
        <button type="button" class="btn-icon" :aria-label="t('pathLabsPicker.remove', { title: titleOf(id) })" :title="t('pathLabsPicker.remove', { title: titleOf(id) })" data-testid="path-lab-remove" @click="remove(index)">
          <X :size="16" aria-hidden="true" />
        </button>
      </li>
    </ol>
    <p class="ocf-sr-only" aria-live="polite">{{ announcement }}</p>

    <div class="labinux-path-labs-add">
      <input
        :id="inputId"
        v-model="query"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-controls="listboxId"
        :aria-activedescendant="isOpen && matches.length ? `${listboxId}-${active}` : undefined"
        class="labinux-input"
        :placeholder="offered.length ? t('pathLabsPicker.add') : t('pathLabsPicker.allAdded')"
        :disabled="!offered.length"
        data-testid="path-lab-search"
        @focus="open"
        @input="open"
        @blur="isOpen = false"
        @keydown.down.prevent="highlight(1)"
        @keydown.up.prevent="highlight(-1)"
        @keydown.enter.prevent="matches[active] && add(matches[active].id)"
        @keydown.esc="isOpen = false"
      />
      <div v-if="isOpen" :id="listboxId" role="listbox" class="labinux-listbox">
        <div
          v-for="(lab, index) in matches"
          :id="`${listboxId}-${index}`"
          :key="lab.id"
          role="option"
          :aria-selected="index === active"
          class="labinux-option"
          @mousedown.prevent="add(lab.id)"
        >{{ lab.title }}</div>
        <div v-if="!matches.length" class="labinux-option is-note">{{ t('pathLabsPicker.noMatch') }}</div>
      </div>
    </div>
    <small class="labinux-path-labs-hint">{{ t('pathLabsPicker.hint') }}</small>
  </div>
</template>

<script setup lang="ts">
import { ArrowDown, ArrowUp, X } from 'lucide-vue-next'
import { computed, nextTick, ref, useId, watch } from 'vue'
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
  en: {
    pathLabsPicker: {
      list: 'The labs of the path, in order',
      add: 'Search for a lab to add…',
      allAdded: 'Every lab is on the path',
      noMatch: 'No lab matches.',
      hint: 'Your learners see the labs in this order.',
      position: '{title}: position {n} of {total}',
      up: 'Move {title} up',
      down: 'Move {title} down',
      remove: 'Remove {title}'
    }
  },
  fr: {
    pathLabsPicker: {
      list: 'Les labs du parcours, dans l\'ordre',
      add: 'Rechercher un lab à ajouter…',
      allAdded: 'Tous les labs sont dans le parcours',
      noMatch: 'Aucun lab ne correspond.',
      hint: 'Vos apprenants voient les labs dans cet ordre.',
      position: '{title}\u00a0: position {n} sur {total}',
      up: 'Monter {title}',
      down: 'Descendre {title}',
      remove: 'Retirer {title}'
    }
  }
})

const byId = computed(() => new Map(props.labs.map(lab => [lab.id, lab.title])))
// A lab the author may no longer pick still shows, by its id, until they remove it.
const titleOf = (id: string) => byId.value.get(id) ?? id
const offered = computed(() => props.labs.filter(lab => !props.modelValue.includes(lab.id)))

// --- Adding: type to narrow, arrows and Enter, or a click -----------------------

const listboxId = useId()
const query = ref('')
const isOpen = ref(false)
const active = ref(0)
const matches = computed(() => {
  const words = query.value.trim().toLowerCase()
  return offered.value.filter(lab => lab.title.toLowerCase().includes(words))
})

function open() {
  isOpen.value = true
  active.value = 0
}

function highlight(step: number) {
  if (!matches.value.length) return
  isOpen.value = true
  active.value = (active.value + step + matches.value.length) % matches.value.length
}

function add(id: string) {
  emit('update:modelValue', [...props.modelValue, id])
  query.value = ''
  active.value = 0
}

// --- Moving: the focus stays on the moved lab, and its place is said --------------

const list = ref<HTMLOListElement>()
const announcement = ref('')
let moved: { id: string, step: number } | null = null

function move(index: number, step: number) {
  const ids = [...props.modelValue]
  ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
  moved = { id: ids[index + step], step }
  emit('update:modelValue', ids)
}

// Once the form hands the new order back: the same arrow on the moved row, or
// the other one when the lab reached an end and this one is disabled.
watch(() => props.modelValue, async ids => {
  if (!moved) return
  const { id, step } = moved
  moved = null
  const index = ids.indexOf(id)
  announcement.value = t('pathLabsPicker.position', { title: titleOf(id), n: index + 1, total: ids.length })
  await nextTick()
  const row = list.value?.children[index]
  const same = row?.querySelector<HTMLButtonElement>(`[data-testid="path-lab-${step < 0 ? 'up' : 'down'}"]`)
  const other = row?.querySelector<HTMLButtonElement>(`[data-testid="path-lab-${step < 0 ? 'down' : 'up'}"]`)
  ;(same?.disabled ? other : same)?.focus()
})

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

.labinux-path-labs-add {
  position: relative;
}

.labinux-path-labs-hint {
  color: var(--color-text-muted);
}
</style>
