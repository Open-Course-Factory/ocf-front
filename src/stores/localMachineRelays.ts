import { defineStore } from "pinia"
import axios from 'axios'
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
                pool_id: 'Pool',
                url: 'Public URL (wss://…/)',
                egress_address: 'Outgoing address',
                enabled: 'Enabled',
                created_at: 'Created at'
            }
        },
        fr: {
            localMachineRelays: {
                pageTitle: 'Relais',
                pool_id: 'Groupe',
                url: 'URL publique (wss://…/)',
                egress_address: 'Adresse de sortie',
                enabled: 'Actif',
                created_at: 'Créé le'
            }
        }
    })

    const pools = useLocalMachineRelayPoolsStore()
    base.parentEntitiesStores = new Map<string, any>([["pool_id", pools]])

    // A relay has no name: lists and filters show where it is, and its pool
    // when that is loaded.
    function getSelectDatas(relays: any[]) {
        return relays.map(relay => {
            const where = String(relay.url ?? '').replace(/^wss?:\/\//, '').replace(/\/+$/, '')
            const pool = pools.entities.find((p: any) => p.id === relay.pool_id)?.name
            return { value: relay.id, text: pool ? `${where} (${pool})` : where }
        })
    }

    // The relay's RELAY_KEY: ocf-core keeps only its hash and sends it in the
    // answer that created the relay, never again. Held here for the page to
    // show once, and kept out of the list.
    const createdKey = ref('')
    base.setAfterCreateHook(async (relay: any) => {
        createdKey.value = relay.key ?? ''
        delete relay.key
    })
    // The old key stops working: the relay needs this one in its RELAY_KEY.
    async function regenerateKey(id: string) {
        createdKey.value = (await axios.post(`/local-machine-relays/${id}/key`)).data.key ?? ''
    }

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('pool_id', t('localMachineRelays.pool_id')).type('multi-select').visible().creatable().required(),
        field('url', t('localMachineRelays.url')).input().visible().creatable().updatable().required(),
        field('egress_address', t('localMachineRelays.egress_address')).input().visible().creatable().updatable(),
        field('enabled', t('localMachineRelays.enabled')).checkbox().withDefault(true).visible().creatable().updatable(),
        field('created_at', t('localMachineRelays.created_at')).input().visible().readonly()
    ]))

    return { ...base, fieldList, createdKey, regenerateKey, getSelectDatas }
})
