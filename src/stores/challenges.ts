import { defineStore } from "pinia"
import { computed } from 'vue'
import { useBaseStore } from "./baseStore"
import { useScenariosStore } from "./scenarios"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

export const useChallengesStore = defineStore('challenges', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            challenges: {
                pageTitle: 'Challenges',
                number: 'Number',
                scenario_id: 'Lab',
                publish_at: 'Published on',
                title_fr: 'Title (French)',
                title_en: 'Title (English)',
                hook_fr: 'Hook (French)',
                hook_en: 'Hook (English)',
                estimated_minutes: 'Minutes',
                og_image_url: 'Share image URL',
                min_step_seconds: 'Fastest plausible step (seconds)',
                expert_scenario_id: 'Expert lab',
                expert_estimated_minutes: 'Expert minutes'
            }
        },
        fr: {
            challenges: {
                pageTitle: 'Défis',
                number: 'Numéro',
                scenario_id: 'Lab',
                publish_at: 'Sortie le',
                title_fr: 'Titre (français)',
                title_en: 'Titre (anglais)',
                hook_fr: 'Accroche (français)',
                hook_en: 'Accroche (anglais)',
                estimated_minutes: 'Minutes',
                og_image_url: 'URL de l\'image de partage',
                min_step_seconds: 'Étape la plus rapide plausible (secondes)',
                expert_scenario_id: 'Lab expert',
                expert_estimated_minutes: 'Minutes en expert'
            }
        }
    })

    const scenarios = useScenariosStore()
    base.parentEntitiesStores = new Map<string, any>([
        ["scenario_id", scenarios],
        ["expert_scenario_id", scenarios],
    ])

    // ocf-core cannot read "" as a lab: an untouched expert lab leaves the
    // creation out. An edit sends it, and ocf-core reads "" there as "no expert level".
    base.setBeforeCreateHook(async (data: any) => {
        if (!data.expert_scenario_id) {
            const { expert_scenario_id: _none, ...rest } = data
            return rest
        }
        return data
    })

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('number', t('challenges.number')).number().visible().creatable().updatable().required(),
        field('scenario_id', t('challenges.scenario_id')).type('multi-select').visible().creatable().updatable().required(),
        field('publish_at', t('challenges.publish_at')).datetime().visible().creatable().updatable().required().withDateTimeFormat(),
        field('title_fr', t('challenges.title_fr')).input().visible().creatable().updatable().required(),
        field('title_en', t('challenges.title_en')).input().hidden().creatable().updatable(),
        field('hook_fr', t('challenges.hook_fr')).textarea().hidden().creatable().updatable(),
        field('hook_en', t('challenges.hook_en')).textarea().hidden().creatable().updatable(),
        field('estimated_minutes', t('challenges.estimated_minutes')).number().visible().creatable().updatable(),
        field('expert_scenario_id', t('challenges.expert_scenario_id')).type('multi-select').hidden().creatable().updatable(),
        field('expert_estimated_minutes', t('challenges.expert_estimated_minutes')).number().hidden().creatable().updatable(),
        field('og_image_url', t('challenges.og_image_url')).input().hidden().creatable().updatable(),
        field('min_step_seconds', t('challenges.min_step_seconds')).number().hidden().creatable().updatable()
    ]))

    return { ...base, fieldList }
})
