import { defineStore } from "pinia"
import { computed, ref } from 'vue'
import { useBaseStore } from "./baseStore"
import { useLocalMachineRelayPoolsStore } from "./localMachineRelayPools"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

// The Wisp relays of each pool (ocf-core: LocalMachineRelay).
export const useLocalMachineRelaysStore = defineStore('local-machine-relays', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            localMachineRelays: {
                pageTitle: 'Relays',
                poolId: 'Pool',
                url: 'Public URL (wss://…/)',
                egressAddress: 'Outgoing address',
                enabled: 'Enabled',
                createdAt: 'Created at'
            }
        },
        fr: {
            localMachineRelays: {
                pageTitle: 'Relais',
                poolId: 'Groupe',
                url: 'URL publique (wss://…/)',
                egressAddress: 'Adresse de sortie',
                enabled: 'Actif',
                createdAt: 'Créé le'
            }
        }
    })

    base.parentEntitiesStores = new Map<string, any>([["pool_id", useLocalMachineRelayPoolsStore()]])

    // The relay's RELAY_KEY: ocf-core keeps only its hash and sends it in the
    // answer that created the relay, never again. Held here for the page to
    // show once, and kept out of the list.
    const createdKey = ref('')
    base.setAfterCreateHook(async (relay: any) => {
        createdKey.value = relay.key ?? ''
        delete relay.key
    })

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('pool_id', t('localMachineRelays.poolId')).select().visible().creatable().required(),
        field('url', t('localMachineRelays.url')).input().visible().creatable().updatable().required(),
        field('egress_address', t('localMachineRelays.egressAddress')).input().visible().creatable().updatable(),
        field('enabled', t('localMachineRelays.enabled')).checkbox().withDefault(true).visible().creatable().updatable(),
        field('created_at', t('localMachineRelays.createdAt')).input().visible().readonly()
    ]))

    return { ...base, fieldList, createdKey }
})
