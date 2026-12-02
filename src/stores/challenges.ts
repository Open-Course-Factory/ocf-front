import { defineStore } from "pinia"
import { computed } from 'vue'
import { useBaseStore } from "./baseStore"
import { useScenariosStore } from "./scenarios"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

// The generic date field emits a bare YYYY-MM-DD, while ocf-core decodes
// publish_at as RFC3339: a picked day means the start of that day, local time.
// An untouched field still holds the saved RFC3339 value and goes back as is.
async function publishAtAsTime(data: any) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(data.publish_at ?? '')) {
        data.publish_at = new Date(`${data.publish_at}T00:00`).toISOString()
    }
    return data
}

export const useChallengesStore = defineStore('challenges', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            challenges: {
                pageTitle: 'Challenges',
                number: 'Number',
                scenario_id: 'Scenario',
                publish_at: 'Published on',
                title_fr: 'Title (French)',
                title_en: 'Title (English)',
                hook_fr: 'Hook (French)',
                hook_en: 'Hook (English)',
                estimated_minutes: 'Minutes',
                og_image_url: 'Share image URL',
                min_step_seconds: 'Fastest plausible step (seconds)'
            }
        },
        fr: {
            challenges: {
                pageTitle: 'Défis',
                number: 'Numéro',
                scenario_id: 'Scénario',
                publish_at: 'Sortie le',
                title_fr: 'Titre (français)',
                title_en: 'Titre (anglais)',
                hook_fr: 'Accroche (français)',
                hook_en: 'Accroche (anglais)',
                estimated_minutes: 'Minutes',
                og_image_url: 'URL de l\'image de partage',
                min_step_seconds: 'Étape la plus rapide plausible (secondes)'
            }
        }
    })

    base.parentEntitiesStores = new Map<string, any>([
        ["scenario_id", useScenariosStore()],
    ])
    base.setBeforeCreateHook(publishAtAsTime)
    base.setBeforeUpdateHook(publishAtAsTime)

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('number', t('challenges.number')).number().visible().creatable().updatable().required(),
        field('scenario_id', t('challenges.scenario_id')).type('multi-select').visible().creatable().updatable().required(),
        field('publish_at', t('challenges.publish_at')).date().visible().creatable().updatable().required().withDateFormat(),
        field('title_fr', t('challenges.title_fr')).input().visible().creatable().updatable().required(),
        field('title_en', t('challenges.title_en')).input().hidden().creatable().updatable(),
        field('hook_fr', t('challenges.hook_fr')).textarea().hidden().creatable().updatable(),
        field('hook_en', t('challenges.hook_en')).textarea().hidden().creatable().updatable(),
        field('estimated_minutes', t('challenges.estimated_minutes')).number().visible().creatable().updatable(),
        field('og_image_url', t('challenges.og_image_url')).input().hidden().creatable().updatable(),
        field('min_step_seconds', t('challenges.min_step_seconds')).number().hidden().creatable().updatable()
    ]))

    return { ...base, fieldList }
})
