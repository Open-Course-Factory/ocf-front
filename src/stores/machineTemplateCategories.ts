import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useBaseStore } from './baseStore'
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'
import type { MachineTemplateCategory } from '../types/machineTemplate'

const ENDPOINT = '/machine-template-categories'

/**
 * The categories machine templates are filed under. Platform administrators
 * manage them (admin page, generic entity routes); every member reads them.
 */
export const useMachineTemplateCategoriesStore = defineStore('machine-template-categories', () => {
  const base = useBaseStore()

  const { t } = useStoreTranslations({
    en: {
      machineTemplateCategories: {
        pageTitle: 'Machine template categories',
        name: 'Name',
        description: 'Description',
        // Entity.vue labels a card's values by field key.
        display_order: 'Display order'
      }
    },
    fr: {
      machineTemplateCategories: {
        pageTitle: 'Catégories de templates de machines',
        name: 'Nom',
        description: 'Description',
        display_order: 'Ordre d\'affichage'
      }
    }
  })

  const fieldList = computed(() => buildFieldList([
    field('id').hidden().readonly(),
    field('name', t('machineTemplateCategories.name')).input().visible().creatable().updatable().required(),
    field('description', t('machineTemplateCategories.description')).textarea().visible().creatable().updatable(),
    field('display_order', t('machineTemplateCategories.display_order')).number().visible().creatable().updatable()
  ]))

  const orderedCategories = computed(() => [...(base.entities as MachineTemplateCategory[])]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0) || a.name.localeCompare(b.name)))

  async function loadCategories(): Promise<void> {
    const all = await base.fetchAllEntities(ENDPOINT)
    base.entities.splice(0, base.entities.length, ...all)
  }

  return { ...base, fieldList, orderedCategories, loadCategories }
})
