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
  /** The classes that run it: an edit reaches them all. */
  classes?: { id: string, name: string }[]
  /** What the reader may do with it, as ocf-core's write rules say (access.RowPermissions). */
  permissions?: { update: boolean, delete: boolean }
}

/**
 * The learning paths a person may read: ocf-core answers with those only, none
 * on a plan without paths. Platform administrators write them (admin page),
 * and trainers their organization's (ManagePaths.vue).
 */
export const useLearningPathsStore = defineStore('learning-paths', () => {
  const base = useBaseStore()

  const { t } = useStoreTranslations({
    en: {
      learningPaths: {
        pageTitle: 'Learning paths',
        title: 'Title',
        description: 'Description',
        is_public: 'Public',
        shared_in_org: 'Shared with the organization\'s trainers',
        locked_order: 'Labs in a set order',
        lockedOrderHint: 'A learner opens a lab once they have finished the one before, passed or not.',
        scenario_ids: 'Labs',
        labCount: 'no lab | 1 lab | {n} labs'
      }
    },
    fr: {
      learningPaths: {
        pageTitle: 'Parcours',
        title: 'Titre',
        description: 'Description',
        is_public: 'Public',
        shared_in_org: 'Partagé avec les formateurs de l\'organisation',
        locked_order: 'Labs dans un ordre imposé',
        lockedOrderHint: 'Un apprenant ouvre un lab une fois le précédent terminé, réussi ou non.',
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
    field('shared_in_org', t('learningPaths.shared_in_org')).checkbox().hidden().creatable().updatable(),
    field('locked_order', t('learningPaths.locked_order')).checkbox().hint(t('learningPaths.lockedOrderHint')).visible().creatable().updatable(),
    // Drawn by the form (LearningPaths/PathFormModal.vue): an ordered pick of labs.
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
