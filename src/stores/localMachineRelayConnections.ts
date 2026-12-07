import { defineStore } from "pinia"
import { computed } from 'vue'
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
                startedAt: 'Started at',
                endedAt: 'Ended at',
                relayId: 'Relay',
                egressIp: 'Outgoing address',
                terminalId: 'Terminal',
                userId: 'User',
                orgId: 'Organization',
                clientIp: 'Learner\'s address',
                destName: 'Destination',
                destIp: 'Destination address',
                destPort: 'Port',
                transport: 'Transport',
                bytesUp: 'Bytes sent',
                bytesDown: 'Bytes received',
                verdict: 'Verdict',
                reason: 'Reason'
            }
        },
        fr: {
            localMachineRelayConnections: {
                pageTitle: 'Connexions des relais',
                startedAt: 'Début',
                endedAt: 'Fin',
                relayId: 'Relais',
                egressIp: 'Adresse de sortie',
                terminalId: 'Terminal',
                userId: 'Utilisateur',
                orgId: 'Organisation',
                clientIp: 'Adresse de l\'apprenant',
                destName: 'Destination',
                destIp: 'Adresse de destination',
                destPort: 'Port',
                transport: 'Transport',
                bytesUp: 'Octets envoyés',
                bytesDown: 'Octets reçus',
                verdict: 'Verdict',
                reason: 'Raison'
            }
        }
    })

    base.parentEntitiesStores = new Map<string, any>([["relay_id", useLocalMachineRelaysStore()]])
    base.allowCreation.value = false
    base.allowDeletion.value = false

    const readOnlyColumn = (key: string, label: string) => field(key, t(`localMachineRelayConnections.${label}`)).input().visible().readonly()

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        readOnlyColumn('started_at', 'startedAt'),
        readOnlyColumn('ended_at', 'endedAt'),
        field('relay_id', t('localMachineRelayConnections.relayId')).select().visible().readonly(),
        readOnlyColumn('egress_ip', 'egressIp'),
        readOnlyColumn('terminal_id', 'terminalId'),
        readOnlyColumn('user_id', 'userId'),
        readOnlyColumn('org_id', 'orgId'),
        readOnlyColumn('client_ip', 'clientIp'),
        readOnlyColumn('dest_name', 'destName'),
        readOnlyColumn('dest_ip', 'destIp'),
        readOnlyColumn('dest_port', 'destPort'),
        readOnlyColumn('transport', 'transport'),
        readOnlyColumn('bytes_up', 'bytesUp'),
        readOnlyColumn('bytes_down', 'bytesDown'),
        readOnlyColumn('verdict', 'verdict'),
        readOnlyColumn('reason', 'reason')
    ]))

    return { ...base, fieldList }
})
