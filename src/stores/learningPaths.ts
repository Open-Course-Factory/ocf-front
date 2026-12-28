import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useBaseStore } from './baseStore'
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

const ENDPOINT = '/learning-paths'

/** A learning path (LearningPath in ocf-core): labs to play in order. */
export interface LearningPath {
  id: string
  title: string
  description: string
  organization_id?: string
  created_by_id?: string
  is_public: boolean
  shared_in_org: boolean
  /** Its followers open a lab only once they have completed the one before. */
  locked_order: boolean
  /** Its labs in order; ocf-core leaves out those that no longer resolve for the reader, and sends null for none. */
  scenario_ids: string[] | null
}

/**
 * The learning paths a person may read: ocf-core answers with those only, none
 * on a plan without paths. Platform administrators write them (admin page).
 */
export const useLearningPathsStore = defineStore('learning-paths', () => {
  const base = useBaseStore()

  const { t } = useStoreTranslations({
    en: {
      learningPaths: {
        pageTitle: 'Learning paths',
        title: 'Title',
        description: 'Description',
        is_public: 'Public: open to every plan with learning paths',
        locked_order: 'Labs open in order: each once the one before is finished',
        scenario_ids: 'Labs',
        labCount: 'no lab | 1 lab | {n} labs'
      }
    },
    fr: {
      learningPaths: {
        pageTitle: 'Parcours',
        title: 'Titre',
        description: 'Description',
        is_public: 'Public\u00a0: ouvert à toutes les offres avec parcours',
        locked_order: 'Labs ouverts dans l\'ordre\u00a0: chacun une fois le précédent terminé',
        scenario_ids: 'Labs',
        labCount: 'aucun lab | 1 lab | {n} labs'
      }
    }
  })

  const labCount = (ids: string[] | null) => t('learningPaths.labCount', { n: ids?.length ?? 0 }, ids?.length ?? 0)

  const fieldList = computed(() => buildFieldList([
    field('id').hidden().readonly(),
    field('title', t('learningPaths.title')).input().visible().creatable().updatable().required(),
    field('description', t('learningPaths.description')).textarea().hidden().creatable().updatable(),
    field('is_public', t('learningPaths.is_public')).checkbox().visible().creatable().updatable(),
    field('locked_order', t('learningPaths.locked_order')).checkbox().visible().creatable().updatable(),
    // Drawn by the page (Admin/LearningPaths.vue): an ordered pick of labs.
    field('scenario_ids', t('learningPaths.scenario_ids')).type('ordered-ids').withDefault([])
      .withDisplayFormatter(labCount).visible().creatable().updatable()
  ]))

  const orderedPaths = computed(() => [...(base.entities as LearningPath[])].sort((a, b) => a.title.localeCompare(b.title)))

  async function loadPaths(): Promise<void> {
    const all = await base.fetchAllEntities(ENDPOINT)
    base.entities.splice(0, base.entities.length, ...all)
  }

  return { ...base, fieldList, orderedPaths, loadPaths, labCount }
})
