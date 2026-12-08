/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

import { defineStore } from "pinia"
import { computed, ref } from 'vue'
import { useBaseStore } from "./baseStore"
import { useOrganizationsStore } from "./organizations"
import { useStoreTranslations } from '../composables/useTranslations'
import { useFeatureFlags } from '../composables/useFeatureFlags'
import type { LabKind } from '../services/domain/challenges/challengeLabs'
import { field, buildFieldList } from '../utils/fieldBuilder'
import { formatMcpuAsVcpu, effectiveCpuMcpu } from '../utils/formatters'
import axios from 'axios'

export const useScenariosStore = defineStore('scenarios', () => {

    const base = useBaseStore()

    const { t } = useStoreTranslations({
        en: {
            scenarios: {
                pageTitle: 'Scenarios',
                name: 'Name',
                title: 'Title',
                description: 'Description',
                difficulty: 'Difficulty',
                estimatedTimeMinutes: 'Estimated time (minutes)',
                estimated_time_minutes: 'Estimated time (minutes)',
                instanceType: 'Machine Size',
                instance_type: 'Machine Size',
                machineSize: 'Minimum Machine Size',
                sourceType: 'Source Type',
                source_type: 'Source Type',
                gitRepository: 'Git Repository',
                git_repository: 'Git Repository',
                gitBranch: 'Git Branch',
                git_branch: 'Git Branch',
                flagsEnabled: 'Flags Enabled',
                flags_enabled: 'Flags Enabled',
                crashTraps: 'Crash Traps',
                kind: 'Kind of lab',
                kindCourse: 'Course',
                kindChallenge: 'Challenge',
                crash_traps: 'Crash Traps',
                portExposureAllowed: 'Public Port Exposure',
                port_exposure_allowed: 'Public Port Exposure',
                machine: 'Where the Lab Runs',
                machineIncus: 'In a container',
                machineLocal: 'In the learner\'s browser',
                machineByAccount: 'Depends on the learner\'s plan',
                introText: 'Introduction Text',
                intro_text: 'Introduction Text',
                finishText: 'Finish Text',
                finish_text: 'Finish Text',
                createdById: 'Created By',
                created_by_id: 'Created By',
                createdAt: 'Created At',
                created_at: 'Created At',
                updatedAt: 'Updated At',
                updated_at: 'Updated At',
                difficultyBeginner: 'Beginner',
                difficultyIntermediate: 'Intermediate',
                difficultyAdvanced: 'Advanced',
                sourceTypeGit: 'Git',
                sourceTypeUpload: 'Upload',
                sourceTypeBuiltin: 'Builtin',
                sourceTypeSeed: 'Seed',
                os_type: 'OS Type',
                osTypeDeb: 'Debian-based (apt)',
                osTypeRpm: 'RPM-based (dnf/yum)',
                osTypeApk: 'Alpine (apk)',
                osTypePacman: 'Arch-based (pacman)',
                isPublic: 'Public (available to all users)',
                is_public: 'Public',
                requiredFeatures: 'Required Features',
                hostname: 'Container Hostname',
                hostnameHelp: 'Custom hostname displayed in the terminal prompt (e.g., webserver)',
                organization_id: 'Organization',
                allowed_flag_paths: 'Allowed Flag Paths',
                allowedFlagPathsHelp: 'Comma-separated list of allowed paths for flag deployment (e.g., /tmp/,/home/). Leave empty for defaults.',
                objectives: 'Objectives',
                prerequisites: 'Prerequisites'
            }
        },
        fr: {
            scenarios: {
                pageTitle: 'Scénarios',
                name: 'Nom',
                title: 'Titre',
                description: 'Description',
                difficulty: 'Difficulté',
                estimatedTimeMinutes: 'Durée estimée (minutes)',
                estimated_time_minutes: 'Durée estimée (minutes)',
                instanceType: 'Taille machine',
                instance_type: 'Taille machine',
                machineSize: 'Taille machine minimum',
                sourceType: 'Type de source',
                source_type: 'Type de source',
                gitRepository: 'Dépôt Git',
                git_repository: 'Dépôt Git',
                gitBranch: 'Branche Git',
                git_branch: 'Branche Git',
                flagsEnabled: 'Drapeaux activés',
                flags_enabled: 'Drapeaux activés',
                crashTraps: 'Pièges de crash',
                kind: 'Type de lab',
                kindCourse: 'Cours',
                kindChallenge: 'Défi',
                crash_traps: 'Pièges de crash',
                portExposureAllowed: 'Exposition publique de ports',
                port_exposure_allowed: 'Exposition publique de ports',
                machine: 'Où le lab s\'exécute',
                machineIncus: 'Dans un conteneur',
                machineLocal: 'Dans le navigateur de l\'apprenant',
                machineByAccount: 'Selon l\'abonnement de l\'apprenant',
                introText: 'Texte d\'introduction',
                intro_text: 'Texte d\'introduction',
                finishText: 'Texte de fin',
                finish_text: 'Texte de fin',
                createdById: 'Créé par',
                created_by_id: 'Créé par',
                createdAt: 'Date de création',
                created_at: 'Date de création',
                updatedAt: 'Date de modification',
                updated_at: 'Date de modification',
                difficultyBeginner: 'Débutant',
                difficultyIntermediate: 'Intermédiaire',
                difficultyAdvanced: 'Avancé',
                sourceTypeGit: 'Git',
                sourceTypeUpload: 'Upload',
                sourceTypeBuiltin: 'Intégré',
                sourceTypeSeed: 'Seed',
                os_type: 'Type d\'OS',
                osTypeDeb: 'Debian (apt)',
                osTypeRpm: 'RPM (dnf/yum)',
                osTypeApk: 'Alpine (apk)',
                osTypePacman: 'Arch (pacman)',
                isPublic: 'Public (disponible pour tous les utilisateurs)',
                is_public: 'Public',
                requiredFeatures: 'Fonctionnalités requises',
                hostname: 'Nom d\'hôte du conteneur',
                hostnameHelp: 'Nom d\'hôte personnalisé affiché dans le terminal (ex. webserver)',
                organization_id: 'Organisation',
                allowed_flag_paths: 'Chemins de drapeaux autorisés',
                allowedFlagPathsHelp: 'Liste de chemins autorisés pour le déploiement des drapeaux, séparés par des virgules (ex. /tmp/,/home/). Laisser vide pour les valeurs par défaut.',
                objectives: 'Objectifs',
                prerequisites: 'Prérequis'
            }
        }
    })

    // Scenarios archive through the framework routes (ocf-core#489).
    base.archivable.value = true

    // Where a scenario runs is a choice only while machines in the browser
    // are switched on (local_machines); otherwise every run is a container's.
    const localMachinesEnabled = useFeatureFlags().createReactiveFlag('local_machines')

    const fieldList = computed(() => buildFieldList([
        field('id').hidden().readonly(),
        field('name', t('scenarios.name')).input().visible().creatable().required(),
        field('title', t('scenarios.title')).input().visible().creatable().updatable().required(),
        field('description', t('scenarios.description')).textarea().visible().creatable().updatable(),
        field('objectives', t('scenarios.objectives')).textarea().visible().creatable().updatable(),
        field('prerequisites', t('scenarios.prerequisites')).textarea().visible().creatable().updatable(),
        field('difficulty', t('scenarios.difficulty')).select().visible().creatable().updatable().withOptions([
            { value: 'beginner', text: t('scenarios.difficultyBeginner') },
            { value: 'intermediate', text: t('scenarios.difficultyIntermediate') },
            { value: 'advanced', text: t('scenarios.difficultyAdvanced') }
        ]),
        field('estimated_time_minutes', t('scenarios.estimatedTimeMinutes')).input().visible().creatable().updatable(),
        field('os_type', t('scenarios.os_type')).select().visible().creatable().updatable().required().withOptions([
            { value: 'deb', text: t('scenarios.osTypeDeb') },
            { value: 'rpm', text: t('scenarios.osTypeRpm') },
            { value: 'apk', text: t('scenarios.osTypeApk') },
            { value: 'pacman', text: t('scenarios.osTypePacman') }
        ]),
        field('instance_type', t('scenarios.machineSize'))
            .searchableSelect()
            .visible()
            .creatable()
            .updatable()
            .required()
            .withOptionsLoader(async () => {
                try {
                    const response = await axios.get('/terminals/catalog-sizes')
                    const sizes: any[] = response.data || []
                    return sizes.map((s: any) => ({ value: s.key, text: `${s.name} (${s.memory} RAM, ${formatMcpuAsVcpu(effectiveCpuMcpu(s))} vCPU)`, id: s.key }))
                } catch {
                    return []
                }
            })
            .withItemValue('value')
            .withItemText('text'),
        field('required_features', t('scenarios.requiredFeatures'))
            .checkboxGroup()
            .visible()
            .creatable()
            .updatable()
            .withOptionsLoader(async () => {
                try {
                    const response = await axios.get('/terminals/catalog-features')
                    const features: any[] = response.data || []
                    return features.map(f => ({ value: f.key, text: f.name }))
                } catch {
                    return []
                }
            }),
        field('hostname', t('scenarios.hostname')).input().visible().creatable().updatable(),
        field('source_type', t('scenarios.sourceType')).select().visible().creatable().updatable().withOptions([
            { value: 'git', text: t('scenarios.sourceTypeGit') },
            { value: 'upload', text: t('scenarios.sourceTypeUpload') },
            { value: 'builtin', text: t('scenarios.sourceTypeBuiltin') },
            { value: 'seed', text: t('scenarios.sourceTypeSeed') }
        ]),
        field('git_repository', t('scenarios.gitRepository')).input().visible().creatable().updatable(),
        field('git_branch', t('scenarios.gitBranch')).input().visible().creatable().updatable(),
        field('is_public', t('scenarios.isPublic')).checkbox().visible().creatable().updatable(),
        field('flags_enabled', t('scenarios.flagsEnabled')).checkbox().visible().creatable().updatable(),
        field('crash_traps', t('scenarios.crashTraps')).checkbox().visible().creatable().updatable(),
        field('kind', t('scenarios.kind')).select().visible().creatable().updatable().withOptions([
            { value: 'course', text: t('scenarios.kindCourse') },
            { value: 'challenge', text: t('scenarios.kindChallenge') }
        ]),
        field('port_exposure_allowed', t('scenarios.portExposureAllowed')).checkbox().visible().creatable().updatable(),
        ...(localMachinesEnabled.value ? [
            field('machine', t('scenarios.machine')).select().visible().creatable().updatable().withOptions([
                { value: 'incus', text: t('scenarios.machineIncus') },
                { value: 'local', text: t('scenarios.machineLocal') },
                { value: 'by_account', text: t('scenarios.machineByAccount') }
            ])
        ] : []),
        field('allowed_flag_paths', t('scenarios.allowed_flag_paths')).input().visible().creatable().updatable()
            .hint(t('scenarios.allowedFlagPathsHelp')),
        field('intro_text', t('scenarios.introText')).textarea().hidden(),
        field('finish_text', t('scenarios.finishText')).textarea().hidden(),
        field('created_by_id', t('scenarios.createdById')).input().visible().readonly(),
        field('created_at', t('scenarios.createdAt')).input().visible().readonly(),
        field('updated_at', t('scenarios.updatedAt')).input().visible().readonly()
    ]))

    /**
     * Every scenario the editor may open, with its steps (the step list panel
     * shows them for each scenario), across all pages: a single GET stops at
     * the backend's default page size of 20, and the picker silently lost the
     * rest.
     *
     * Archived scenarios are left out — restoring one is the org Scenarios
     * tab's and the admin list's job — whatever the admin list's toggle,
     * which lives on this same store, says. The flag is scoped to this one
     * load so the toggle is left exactly as it was.
     */
    const loadActiveEntities = async () => {
        const previous = base.includeArchived.value
        base.includeArchived.value = false
        try {
            const all = await base.fetchAllEntities('/scenarios', { include: 'steps' })
            base.entities.splice(0, base.entities.length, ...all)
            return all
        } finally {
            base.includeArchived.value = previous
        }
    }

    /**
     * The scenarios list follows the organization picked in the top menu, as
     * the class groups list does: the backend turns `organization_id` into an
     * exact-match WHERE on top of the visibility scope. Without an active
     * organization, or when every organization is asked for, the call stays
     * unscoped: scenarios that belong to no organization are only reachable so.
     */
    const allOrganizations = ref(false)
    // The labs list shows the course labs; the challenges' admin shows the
    // challenge labs, which belong to no organization (ocf-core requires it).
    const listedKind = ref<LabKind>('course')
    const loadEntitiesWithCursor = async (
        endpoint: string,
        cursor?: string,
        limit: number = 20,
        filters: Record<string, string> = {}
    ) => {
        const currentOrganizationId = useOrganizationsStore().currentOrganization?.id
        const scopedToOrganization = currentOrganizationId && !allOrganizations.value && listedKind.value === 'course'
        const scopedFilters = {
            ...filters,
            kind: listedKind.value,
            ...(scopedToOrganization ? { organization_id: currentOrganizationId } : {})
        }
        return await base.loadEntitiesWithCursor(endpoint, cursor, limit, scopedFilters)
    }

    return { ...base, fieldList, loadActiveEntities, loadEntitiesWithCursor, allOrganizations, listedKind }
})
