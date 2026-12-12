<!--
  The managers' view of the templates no lab runs on (ocf-core's ?unused=true):
  the longest unused first, so what nobody has run for months is cleared
  quickly. A lab's own template moves into the library, or goes.
-->
<template>
  <div>
    <p class="text-muted">{{ t('unusedTemplates.intro') }}</p>
    <p class="text-danger labinux-mt-unused-error" role="alert">{{ actionError }}</p>
    <EntityTable
      :columns="columns"
      :rows="rows"
      :loading="loading"
      :error="loadError"
      :initial-sort="{ key: 'last_used_at', dir: 'asc' }"
      empty-icon="fa-broom"
      :empty-text="t('unusedTemplates.empty')"
    >
      <template #cell-used_by_labs>
        <span class="badge badge-warning">{{ t('unusedTemplates.unusedBadge') }}</span>
      </template>
      <template #row-actions="{ row }">
        <template v-if="row.can_manage">
          <button
            v-if="row.lab_owned && !row.frozen_at"
            type="button"
            class="btn btn-sm btn-outline-primary"
            :disabled="promoting === row.id"
            :data-testid="`template-promote-${row.name}`"
            @click="promote(row)"
          >
            <i class="fas fa-book" aria-hidden="true"></i> {{ t('unusedTemplates.promote') }}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-link text-danger"
            :data-testid="`template-unused-delete-${row.name}`"
            @click="deleting = row"
          >
            <i class="fas fa-trash" aria-hidden="true"></i> {{ t('unusedTemplates.delete') }}
          </button>
        </template>
      </template>
    </EntityTable>

    <MachineTemplateDeleteDialog
      v-if="deleting?.id"
      :template-id="deleting.id"
      :title="deleting.title || deleting.name"
      :lab-owned="deleting.lab_owned"
      @deleted="forget(deleting.id)"
      @close="deleting = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import EntityTable from '../Generic/EntityTable.vue'
import MachineTemplateDeleteDialog from './MachineTemplateDeleteDialog.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { distributionLabel } from '../../utils/machineTemplateRules'
import { formatRelativeDate } from '../../utils/formatters'
import type { TableColumn } from '../../utils/tableColumns'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{ distributions: { name: string, description?: string }[] }>()
// promoted: a template joined the library, which should read it again.
const emit = defineEmits<{ promoted: [] }>()

const { t } = useTranslations({
  en: {
    unusedTemplates: {
      intro: 'No lab runs on these templates any more. Move a lab\'s own machine into the library to reuse it, or delete what nobody needs.',
      name: 'Template',
      distribution: 'Distribution',
      lastUsed: 'Last used',
      status: 'Status',
      never: 'never',
      unusedBadge: 'Used by no lab',
      promote: 'Add to the library',
      delete: 'Delete',
      empty: 'Every template is in use.',
      loadError: 'The unused templates could not be loaded.',
      promoteError: 'The template could not be added to the library.',
      promoteFrozen: 'A frozen copy stays with the labs that ran on it: copy it to put a version in the library.'
    }
  },
  fr: {
    unusedTemplates: {
      intro: 'Plus aucun lab ne tourne sur ces templates. Ajoutez la machine d\'un lab à la bibliothèque pour la réutiliser, ou supprimez ce dont personne n\'a besoin.',
      name: 'Template',
      distribution: 'Distribution',
      lastUsed: 'Dernière utilisation',
      status: 'État',
      never: 'jamais',
      unusedBadge: 'Utilisé par aucun lab',
      promote: 'Ajouter à la bibliothèque',
      delete: 'Supprimer',
      empty: 'Tous les templates sont utilisés.',
      loadError: 'Les templates non utilisés n\'ont pas pu être chargés.',
      promoteError: 'Le template n\'a pas pu être ajouté à la bibliothèque.',
      promoteFrozen: 'Une copie figée reste aux labs qui ont tourné dessus : copiez-la pour en mettre une version dans la bibliothèque.'
    }
  }
})
const { locale } = useI18n()

const store = useMachineTemplatesStore()
const rows = ref<MachineTemplate[]>([])
const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const promoting = ref('')
const deleting = ref<MachineTemplate | null>(null)

const columns = computed<TableColumn<MachineTemplate>[]>(() => [
  { key: 'title', label: t('unusedTemplates.name'), sortable: true, format: (_, row) => row.title || row.name },
  {
    key: 'distribution',
    label: t('unusedTemplates.distribution'),
    format: (_, row) => distributionLabel(props.distributions, row.compatible_instance_types?.[0]?.instance_type)
  },
  {
    key: 'last_used_at',
    label: t('unusedTemplates.lastUsed'),
    sortable: true,
    // Never run sorts before the oldest use: the first to clear.
    sortValue: row => (row.last_used_at ? new Date(row.last_used_at).getTime() : 0),
    format: value => formatRelativeDate(value, locale.value) || t('unusedTemplates.never')
  },
  { key: 'used_by_labs', label: t('unusedTemplates.status') }
])

function forget(id: string) {
  rows.value = rows.value.filter(row => row.id !== id)
  deleting.value = null
}

async function promote(row: MachineTemplate) {
  promoting.value = row.id!
  actionError.value = ''
  try {
    await store.promoteTemplate(row.id!)
    // In the library now: it leaves the unused list for the library's.
    forget(row.id!)
    emit('promoted')
  } catch (err: any) {
    actionError.value = t(err?.response?.status === 409 ? 'unusedTemplates.promoteFrozen' : 'unusedTemplates.promoteError')
  } finally {
    promoting.value = ''
  }
}

store.loadUnusedTemplates()
  .then(list => { rows.value = list })
  .catch(() => { loadError.value = t('unusedTemplates.loadError') })
  .finally(() => { loading.value = false })
</script>

<style scoped>
.labinux-mt-unused-error {
  /* Reserved: an error never moves the table below it. */
  min-height: calc(1em * var(--line-height-normal));
  margin: 0;
}
</style>
