<!-- 
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */ 
-->

<!--
  The first cell of a row in the generic list (Entity.vue): the title, a link
  to the detail page when the store has one, the second line under it, and
  every field that is neither a column nor the title, folded under a chevron.
  A page may replace it through Entity's `card` slot.
-->
<template>
  <div class="labinux-lead" :class="{ 'is-archived': isArchived }">
    <button
      v-if="layout.detailKeys.length"
      type="button"
      class="labinux-icon-btn is-small labinux-lead-fold"
      :aria-expanded="open"
      :aria-label="t(open ? 'entityCard.hideDetails' : 'entityCard.showDetails', { name: title })"
      data-testid="entity-fold"
      @click="open = !open"
    >
      <ChevronRight :size="18" aria-hidden="true" />
    </button>
    <div class="labinux-lead-text">
      <div class="labinux-lead-title">
        <router-link v-if="detailRoute" :to="detailRoute" class="labinux-lead-name" data-testid="entity-title">{{ title }}</router-link>
        <strong v-else class="labinux-lead-name" data-testid="entity-title">{{ title }}</strong>
        <span
          v-for="badge in extraBadges"
          :key="badge.key"
          class="labinux-pill is-tag"
          :class="`is-${badge.type}`"
          :data-test="badge.test"
        >{{ badge.label }}</span>
        <!-- Reserved slot: the badge keeps its width while the row is in
             service, so archiving never moves the title. -->
        <span
          v-if="isArchivable"
          class="labinux-pill is-tag"
          :class="{ 'is-placeholder': !isArchived }"
          :aria-hidden="isArchived ? 'false' : 'true'"
          data-testid="entity-archived-badge"
        >{{ t('entityCard.archived') }}</span>
      </div>
      <span v-if="secondLine" class="labinux-lead-sub">{{ secondLine }}</span>
      <span v-if="phoneMeta" class="labinux-lead-meta">{{ phoneMeta }}</span>
      <dl v-if="open" class="labinux-lead-details">
        <div v-for="detail in details" :key="detail.key">
          <dt>{{ detail.label }}</dt>
          <dd :class="{ 'is-unset': detail.value === null }">{{ detail.value ?? t('entityCard.notSet') }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, unref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useEntityValue } from '../../composables/useEntityValue'
import { entityListLayout } from '../../utils/tableColumns'

interface CardBadge { key: string; label: string; type: string; test?: string }

const props = defineProps<{
  entity: Record<string, any>
  /** A page's own badges for this row, before the archived one. */
  extraBadges?: CardBadge[]
  entityStore: Record<string, any> & { fieldList?: Map<string, any> }
}>()

const { t } = useTranslations({
  en: {
    entityCard: {
      archived: 'Archived',
      notSet: 'Not set',
      showDetails: 'Show the details of {name}',
      hideDetails: 'Hide the details of {name}'
    }
  },
  fr: {
    entityCard: {
      archived: 'Archivé',
      notSet: 'Non renseigné',
      showDetails: 'Afficher le détail de {name}',
      hideDetails: 'Masquer le détail de {name}'
    }
  }
})

const { display, title: titleOf } = useEntityValue(() => props.entityStore)
const open = ref(false)

const layout = computed(() => entityListLayout(props.entityStore.fieldList ?? new Map()))

const title = computed(() => titleOf(props.entity))

const secondLine = computed(() => layout.value.secondLineKey && display(props.entity, layout.value.secondLineKey))

/** On a phone the columns are hidden: their values read as one line under the title. */
const phoneMeta = computed(() =>
  layout.value.columns.map(column => display(props.entity, column.key)).filter(Boolean).join(' · ')
)

const details = computed(() => layout.value.detailKeys.map(key => ({
  key,
  label: props.entityStore.fieldList!.get(key)!.label,
  value: display(props.entity, key)
})))

// Pinia unwraps a setup store's refs; a store passed un-unwrapped still works.
const isArchivable = computed(() => unref(props.entityStore.archivable) === true)
const isArchived = computed(() => !!props.entity.archived_at)

const detailRoute = computed(() => {
  const name = unref(props.entityStore.detailRouteName)
  return name && props.entity.id ? { name, params: { id: props.entity.id } } : null
})
</script>

<style scoped>
.labinux-lead {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.labinux-lead-fold {
  margin-top: 4px;
}

.labinux-lead-fold svg {
  transition: transform var(--transition-fast);
}

.labinux-lead-fold[aria-expanded="true"] svg {
  transform: rotate(90deg);
}

.labinux-lead-text {
  flex: 1;
  min-width: 0;
}

.labinux-lead-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* A badge keeps its size; a long title wraps beside it rather than under it. */
.labinux-lead-title .labinux-pill {
  flex: none;
}

.labinux-lead-name {
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

a.labinux-lead-name:hover {
  color: var(--color-link);
  text-decoration: underline;
}

.is-archived .labinux-lead-name {
  color: var(--color-text-muted);
}

.labinux-pill.is-placeholder {
  visibility: hidden;
}

.labinux-lead-sub,
.labinux-lead-meta {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

/* The columns, read as one line: only on a phone, where they are hidden. */
.labinux-lead-meta {
  display: none;
}

.labinux-lead-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 24px;
  margin: 10px 0 4px;
}

.labinux-lead-details dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.labinux-lead-details dd {
  margin: 2px 0 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-control);
  overflow-wrap: anywhere;
}

.labinux-lead-details dd.is-unset {
  color: var(--color-gray-500);
}

@media (max-width: 640px) {
  .labinux-lead-fold {
    display: none;
  }

  .labinux-lead-meta {
    display: block;
  }
}
</style>
