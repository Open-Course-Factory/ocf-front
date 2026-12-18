import { defineStore } from "pinia"
import { computed, reactive } from 'vue'
import { useBaseStore } from "./baseStore"
import { useLocalMachineRelaysStore } from "./localMachineRelays"
import { useStoreTranslations } from '../composables/useTranslations'
import { field, buildFieldList } from '../utils/fieldBuilder'

// The connections relays carried or refused (ocf-core:
// LocalMachineRelayConnection): written by the relays, deleted after a year
// by ocf-core, read here to answer a complaint about the relay's address.
export const useLocalMachineRelayConnectionsStore = defineStore('local-machine-relay-connections', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            localMachineRelayConnections: {
                pageTitle: 'Relay connections',
                started_at: 'Started at',
                ended_at: 'Ended at',
                relay_id: 'Relay',
                egress_ip: 'Outgoing address',
                terminal_id: 'Terminal',
                user_id: 'User',
                org_id: 'Organization',
                client_ip: 'Learner\'s address',
                dest_name: 'Destination',
                dest_ip: 'Destination address',
                dest_port: 'Port',
                transport: 'Transport',
                bytes_up: 'Bytes sent',
                bytes_down: 'Bytes received',
                verdict: 'Verdict',
                reason: 'Reason'
            }
        },
        fr: {
            localMachineRelayConnections: {
                pageTitle: 'Connexions des relais',
                started_at: 'Début',
                ended_at: 'Fin',
                relay_id: 'Relais',
                egress_ip: 'Adresse de sortie',
                terminal_id: 'Terminal',
                user_id: 'Utilisateur',
                org_id: 'Organisation',
                client_ip: 'Adresse de l\'apprenant',
                dest_name: 'Destination',
                dest_ip: 'Adresse de destination',
                dest_port: 'Port',
                transport: 'Transport',
                bytes_up: 'Octets envoyés',
                bytes_down: 'Octets reçus',
                verdict: 'Verdict',
                reason: 'Raison'
            }
        }
    })

    base.parentEntitiesStores = new Map<string, any>([["relay_id", useLocalMachineRelaysStore()]])
    base.allowCreation.value = false
    base.allowDeletion.value = false

    const readOnlyColumn = (key: string) => field(key, t(`localMachineRelayConnections.${key}`)).input().visible().readonly()

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        readOnlyColumn('started_at'),
        readOnlyColumn('ended_at'),
        // The list's columns: which relay carried which machine for whom.
        field('relay_id', t('localMachineRelayConnections.relay_id')).type('multi-select').visible().readonly().listColumn(),
        readOnlyColumn('egress_ip'),
        readOnlyColumn('terminal_id').listColumn(),
        readOnlyColumn('user_id').listColumn(),
        readOnlyColumn('org_id'),
        readOnlyColumn('client_ip'),
        readOnlyColumn('dest_name'),
        readOnlyColumn('dest_ip'),
        readOnlyColumn('dest_port'),
        readOnlyColumn('transport'),
        readOnlyColumn('bytes_up'),
        readOnlyColumn('bytes_down'),
        readOnlyColumn('verdict'),
        readOnlyColumn('reason')
    ]))

    // The page's filters beyond the relay one Entity draws: the times as an
    // <input type="datetime-local"> gives them, in the browser's time zone.
    const filters = reactive({ startedAtAfter: '', startedAtBefore: '', terminalId: '', userId: '' })
    const asInstant = (local: string) => (local ? new Date(local).toISOString() : '')

    const loadEntitiesWithCursor = (endpoint: string, cursor?: string, limit: number = 20, entityFilters: Record<string, string> = {}) =>
        base.loadEntitiesWithCursor(endpoint, cursor, limit, {
            ...entityFilters,
            startedAtAfter: asInstant(filters.startedAtAfter),
            startedAtBefore: asInstant(filters.startedAtBefore),
            terminalId: filters.terminalId.trim(),
            userId: filters.userId.trim()
        })

    return { ...base, fieldList, filters, loadEntitiesWithCursor }
})
