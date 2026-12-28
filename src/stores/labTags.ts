import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useBaseStore } from './baseStore'
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'
import { TAG_COLORS, tagPalette } from '../components/Showcase/posterPalette'
import type { LabTag } from '../services/domain/scenario'

const ENDPOINT = '/lab-tags'

/** A lab tag as platform administrators manage it (LabTag in ocf-core). */
export interface LabTagEntity {
  id?: string
  key: string
  name_fr: string
  name_en: string
  /** One of TAG_COLORS. */
  color: string
  position: number
}

/**
 * The lab tags of the platform. Platform administrators manage them (admin
 * page, generic entity routes); the lab editor offers them to an author.
 */
export const useLabTagsStore = defineStore('lab-tags', () => {
  const base = useBaseStore()

  const { t } = useStoreTranslations({
    en: {
      labTags: {
        pageTitle: 'Lab tags',
        // Entity.vue labels a card's values by field key.
        key: 'Key',
        name_fr: 'Name (French)',
        name_en: 'Name (English)',
        color: 'Colour',
        position: 'Order',
        colors: { green: 'Green', blue: 'Blue', violet: 'Violet', teal: 'Teal', yellow: 'Yellow', rose: 'Rose', magenta: 'Magenta', navy: 'Navy blue' }
      }
    },
    fr: {
      labTags: {
        pageTitle: 'Tags des labs',
        key: 'Clé',
        name_fr: 'Nom (français)',
        name_en: 'Nom (anglais)',
        color: 'Couleur',
        position: 'Ordre',
        colors: { green: 'Vert', blue: 'Bleu', violet: 'Violet', teal: 'Bleu canard', yellow: 'Jaune', rose: 'Rose', magenta: 'Magenta', navy: 'Bleu marine' }
      }
    }
  })

  const colorOptions = computed(() => TAG_COLORS.map(color => ({ value: color, text: t(`labTags.colors.${color}`) })))

  const fieldList = computed(() => buildFieldList([
    field('id').hidden().readonly(),
    // The key is what labs keep: set once, never renamed.
    field('key', t('labTags.key')).input().visible().creatable().required(),
    field('name_fr', t('labTags.name_fr')).input().visible().creatable().updatable().required(),
    field('name_en', t('labTags.name_en')).input().visible().creatable().updatable(),
    field('color', t('labTags.color')).select().withOptions(colorOptions.value).custom('swatchOf', (color: string) => tagPalette(color)?.bg)
      .withDisplayFormatter(color => t(`labTags.colors.${color}`)).visible().creatable().updatable().required(),
    field('position', t('labTags.position')).number().visible().creatable().updatable()
  ]))

  const orderedTags = computed(() => [...(base.entities as LabTagEntity[])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.key.localeCompare(b.key)))

  async function loadTags(): Promise<void> {
    const all = await base.fetchAllEntities(ENDPOINT)
    base.entities.splice(0, base.entities.length, ...all)
  }

  /** The tags as a lab carries them, named in this language, in French when it has no English name. */
  const tagsIn = (locale: string): LabTag[] => orderedTags.value.map(tag => ({
    key: tag.key,
    name: (locale === 'en' && tag.name_en) || tag.name_fr || tag.key,
    color: tag.color
  }))

  return { ...base, fieldList, orderedTags, loadTags, tagsIn }
})
