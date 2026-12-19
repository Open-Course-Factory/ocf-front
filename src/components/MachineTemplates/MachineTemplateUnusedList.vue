<!--
  The managers' view of the templates no lab runs on (ocf-core's ?unused=true):
  the longest unused first, so what nobody has run for months is cleared
  quickly. A lab's own template moves into the library, or goes.
-->
<template>
  <div>
    <p class="text-muted">{{ t('unusedTemplates.intro') }}</p>
    <p class="text-danger labinux-mt-unused-error" role="alert">{{ actionError }}</p>
    <p v-if="loadError" class="text-danger" role="alert">{{ loadError }}</p>
    <EmptyState v-else-if="!loading && !rows.length" :icon="BrushCleaning" :title="t('unusedTemplates.empty')" :description="t('unusedTemplates.emptyDescription')" />
    <RowList v-else-if="rows.length">
      <ListRow
        v-for="row in rows"
        :key="row.id"
        :title="row.title || row.name"
        :details="detailsOf(row)"
        :data-testid="`template-unused-${row.name}`"
      >
        <template v-if="row.can_manage && row.lab_owned && !row.frozen_at" #action>
          <Button
            variant="outline-primary"
            :title="t('unusedTemplates.promoteTitle')"
            :loading="promoting === row.id"
            :data-testid="`template-promote-${row.name}`"
            @click="promote(row)"
          >{{ t('unusedTemplates.promote') }}</Button>
        </template>
        <template v-if="row.can_manage" #menu>
          <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" :data-testid="`template-unused-delete-${row.name}`" @click="deleting = row">
            {{ t('unusedTemplates.delete') }}
          </button>
        </template>
      </ListRow>
    </RowList>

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
import { BrushCleaning } from 'lucide-vue-next'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import EmptyState from '../Common/EmptyState.vue'
import ListRow from '../Common/ListRow.vue'
import RowList from '../Common/RowList.vue'
import Button from '../UI/Button.vue'
import MachineTemplateDeleteDialog from './MachineTemplateDeleteDialog.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { distributionLabel } from '../../utils/machineTemplateRules'
import { formatRelativeDate } from '../../utils/formatters'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{ distributions: { name: string, description?: string }[] }>()
// promoted: a template joined the library, which should read it again.
const emit = defineEmits<{ promoted: [] }>()

const { t } = useTranslations({
  en: {
    unusedTemplates: {
      intro: 'No lab runs on these templates any more. Move a lab\'s own machine into the library to reuse it, or delete what nobody needs.',
      lastUsed: 'last used: {date}',
      never: 'never',
      promote: 'Reuse',
      promoteTitle: 'Add to the library',
      delete: 'Delete',
      empty: 'Every template is in use.',
      emptyDescription: 'A template shows here once no lab runs on it.',
      loadError: 'The unused templates could not be loaded.',
      promoteError: 'The template could not be added to the library.',
      promoteFrozen: 'A frozen copy stays with the labs that ran on it: copy it to put a version in the library.'
    }
  },
  fr: {
    unusedTemplates: {
      intro: 'Plus aucun lab ne tourne sur ces templates. Ajoutez la machine d\'un lab à la bibliothèque pour la réutiliser, ou supprimez ce dont personne n\'a besoin.',
      lastUsed: 'dernière utilisation\u00A0: {date}',
      never: 'jamais',
      promote: 'Réutiliser',
      promoteTitle: 'Ajouter à la bibliothèque',
      delete: 'Supprimer',
      empty: 'Tous les templates sont utilisés.',
      emptyDescription: 'Un template apparaît ici quand plus aucun lab ne l\'utilise.',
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

const usedAt = (row: MachineTemplate) => (row.last_used_at ? new Date(row.last_used_at).getTime() : 0)

function detailsOf(row: MachineTemplate): string {
  const date = formatRelativeDate(row.last_used_at, locale.value) || t('unusedTemplates.never')
  return [
    distributionLabel(props.distributions, row.compatible_instance_types?.[0]?.instance_type),
    t('unusedTemplates.lastUsed', { date })
  ].filter(Boolean).join(' · ')
}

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
  .then(list => { rows.value = [...list].sort((a, b) => usedAt(a) - usedAt(b)) })
  .catch(() => { loadError.value = t('unusedTemplates.loadError') })
  .finally(() => { loading.value = false })
</script>

<style scoped>
p {
  margin: 0;
}

.labinux-mt-unused-error {
  /* Reserved: an error never moves the table below it. */
  min-height: calc(1em * var(--line-height-normal));
}
</style>
