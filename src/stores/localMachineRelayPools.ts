import { defineStore } from "pinia"
import { computed } from 'vue'
import { useBaseStore } from "./baseStore"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

// The pools of relays that give machines in learners' browsers the internet
// (ocf-core: LocalMachineRelayPool). An organisation uses its own pool, else
// the default one.
export const useLocalMachineRelayPoolsStore = defineStore('local-machine-relay-pools', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            localMachineRelayPools: {
                pageTitle: 'Relay pools',
                name: 'Name',
                is_default: 'Default pool',
                created_at: 'Created at'
            }
        },
        fr: {
            localMachineRelayPools: {
                pageTitle: 'Groupes de relais',
                name: 'Nom',
                is_default: 'Groupe par défaut',
                created_at: 'Créé le'
            }
        }
    })

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('name', t('localMachineRelayPools.name')).input().visible().creatable().updatable().required(),
        field('is_default', t('localMachineRelayPools.is_default')).checkbox().visible().creatable().updatable(),
        field('created_at', t('localMachineRelayPools.created_at')).input().visible().readonly()
    ]))

    return { ...base, fieldList }
})
