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
                isDefault: 'Default pool',
                createdAt: 'Created at'
            }
        },
        fr: {
            localMachineRelayPools: {
                pageTitle: 'Groupes de relais',
                name: 'Nom',
                isDefault: 'Groupe par défaut',
                createdAt: 'Créé le'
            }
        }
    })

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('name', t('localMachineRelayPools.name')).input().visible().creatable().updatable().required(),
        field('is_default', t('localMachineRelayPools.isDefault')).checkbox().visible().creatable().updatable(),
        field('created_at', t('localMachineRelayPools.createdAt')).input().visible().readonly()
    ]))

    return { ...base, fieldList }
})
