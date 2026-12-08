import { defineStore } from "pinia"
import { computed } from 'vue'
import { useBaseStore } from "./baseStore"
import { useScenariosStore } from "./scenarios"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'
import { challengeLabOptions } from '../services/domain/challenges/challengeLabs'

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
                min_step_seconds: 'Durée minimale crédible d\'une étape (secondes)',
                expert_scenario_id: 'Lab expert',
                expert_estimated_minutes: 'Minutes en expert'
            }
        }
    })

    // Both levels choose among the challenge labs; a lab a challenge already
    // plays stays offered, so an edit never shows an empty choice.
    const scenarios = useScenariosStore()
    const labOptions = computed(() => challengeLabOptions(
        scenarios.entities,
        base.entities.flatMap((c: any) => [c.scenario_id, c.expert_scenario_id].filter(Boolean))
    ))

    // ocf-core reads only the nil id as "no expert level": a create fails on
    // "", and an edit ignores "" and null. The form's empty choice sends one of those.
    const NO_EXPERT_LAB = '00000000-0000-0000-0000-000000000000'
    // Only when the form sent the field: a partial edit must not take the expert level away.
    const withExpertLabOrNone = async (data: any) => 'expert_scenario_id' in data
        ? { ...data, expert_scenario_id: data.expert_scenario_id || NO_EXPERT_LAB }
        : data
    base.setBeforeCreateHook(withExpertLabOrNone)
    base.setBeforeUpdateHook(withExpertLabOrNone)

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('number', t('challenges.number')).number().visible().creatable().updatable().required(),
        field('scenario_id', t('challenges.scenario_id')).select().withOptions(labOptions.value).visible().creatable().updatable().required(),
        field('publish_at', t('challenges.publish_at')).datetime().visible().creatable().updatable().required().withDateTimeFormat(),
        field('title_fr', t('challenges.title_fr')).input().visible().creatable().updatable().required(),
        field('title_en', t('challenges.title_en')).input().hidden().creatable().updatable(),
        field('hook_fr', t('challenges.hook_fr')).textarea().hidden().creatable().updatable(),
        field('hook_en', t('challenges.hook_en')).textarea().hidden().creatable().updatable(),
        field('estimated_minutes', t('challenges.estimated_minutes')).number().visible().creatable().updatable(),
        field('expert_scenario_id', t('challenges.expert_scenario_id')).select().withOptions(labOptions.value).hidden().creatable().updatable(),
        field('expert_estimated_minutes', t('challenges.expert_estimated_minutes')).number().hidden().creatable().updatable(),
        field('og_image_url', t('challenges.og_image_url')).input().hidden().creatable().updatable(),
        field('min_step_seconds', t('challenges.min_step_seconds')).number().hidden().creatable().updatable()
    ]))

    return { ...base, fieldList }
})
