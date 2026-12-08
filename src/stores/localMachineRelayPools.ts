import { defineStore } from "pinia"
import axios from 'axios'
import { computed, ref } from 'vue'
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
                organization_ids: 'Kept for these organisations',
                no_organization: 'None',
                created_at: 'Created at'
            }
        },
        fr: {
            localMachineRelayPools: {
                pageTitle: 'Groupes de relais',
                name: 'Nom',
                is_default: 'Groupe par défaut',
                organization_ids: 'Réservé à ces organisations',
                no_organization: 'Aucune',
                created_at: 'Créé le'
            }
        }
    })

    // The form's checkbox list (EntityModal) hands its choice over as a JSON
    // string; ocf-core takes a list of ids.
    const organizationIdsAsList = async (data: any) => {
        if (typeof data.organization_ids === 'string') data.organization_ids = JSON.parse(data.organization_ids || '[]')
        return data
    }
    base.setBeforeCreateHook(organizationIdsAsList)
    base.setBeforeUpdateHook(organizationIdsAsList)

    // The team organisations, by id: what the form offers and what a card names.
    const organizationNames = ref(new Map<string, string>())
    let organizationsLoading: Promise<{ value: string, text: string }[]> | null = null
    // ponytail: the first 100 teams (ocf-core's page cap); page through them once a platform has more.
    function loadOrganizations() {
        organizationsLoading ??= axios.get('/organizations', { params: { organization_type: 'team', size: 100 } })
            .then(response => {
                const options = (response.data?.data ?? []).map((org: any) => ({ value: org.id, text: org.display_name || org.name }))
                organizationNames.value = new Map(options.map((o: { value: string, text: string }) => [o.value, o.text]))
                return options
            })
            .catch(() => { organizationsLoading = null; return [] })
        return organizationsLoading
    }

    function organizationsOf(ids: string[] | null) {
        if (!ids?.length) return t('localMachineRelayPools.no_organization')
        void loadOrganizations()
        return ids.map(id => organizationNames.value.get(id) ?? id).join(', ')
    }

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('name', t('localMachineRelayPools.name')).input().visible().creatable().updatable().required(),
        field('is_default', t('localMachineRelayPools.is_default')).checkbox().visible().creatable().updatable(),
        field('organization_ids', t('localMachineRelayPools.organization_ids')).checkboxGroup().visible().creatable().updatable()
            .withOptionsLoader(loadOrganizations)
            .withDisplayFormatter(organizationsOf),
        field('created_at', t('localMachineRelayPools.created_at')).input().visible().readonly()
    ]))

    return { ...base, fieldList }
})
