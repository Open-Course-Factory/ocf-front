<!--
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
-->

<template>
  <HelpArticle
    :title="t('help.account.permissionsReference.title')"
    :intro="t('help.account.permissionsReference.subtitle')"
  >
    <p v-if="loading" class="ocf-help-status">
      <LoaderCircle :size="20" aria-hidden="true" class="ocf-spin" />
      {{ t('help.account.permissionsReference.loading') }}
    </p>

    <div v-else-if="error" class="ocf-help-callout" role="alert">
      <TriangleAlert :size="20" aria-hidden="true" />
      <p>{{ t('help.account.permissionsReference.error') }}</p>
      <button type="button" class="btn btn-neutral" @click="fetchPermissions">
        <RotateCw :size="16" aria-hidden="true" />
        {{ t('help.account.permissionsReference.retry') }}
      </button>
    </div>

    <template v-else>
      <section class="help-section">
        <h2>{{ t('help.account.permissionsReference.legendTitle') }}</h2>
        <p>{{ t('help.account.permissionsReference.legendDescription') }}</p>
        <ul>
          <li><span class="badge badge-soft-neutral">member</span> {{ t('help.account.permissionsReference.legendMember') }}</li>
          <li><span class="badge badge-soft-danger">admin</span> {{ t('help.account.permissionsReference.legendAdmin') }}</li>
        </ul>

        <h3>{{ t('help.account.permissionsReference.accessRulesTitle') }}</h3>
        <ul>
          <li v-for="rule in ruleLegend" :key="rule.type">
            <span class="badge" :class="accessStyle(rule.type).badge">
              <component :is="accessStyle(rule.type).icon" :size="12" aria-hidden="true" />
              {{ t(`help.account.permissionsReference.${rule.label}`) }}
            </span>
            {{ t(`help.account.permissionsReference.${rule.label}Desc`) }}
          </li>
        </ul>
      </section>

      <section v-for="category in categories" :key="category.name" class="help-section">
        <h2>{{ category.name }} <span class="ocf-help-count">({{ category.routes.length }})</span></h2>
        <div class="ocf-help-table">
          <table class="ocf-data-table">
            <thead>
              <tr>
                <th>{{ t('help.account.permissionsReference.colAction') }}</th>
                <th>{{ t('help.account.permissionsReference.colMethod') }}</th>
                <th>{{ t('help.account.permissionsReference.colPath') }}</th>
                <th>{{ t('help.account.permissionsReference.colRole') }}</th>
                <th>{{ t('help.account.permissionsReference.colAccessRule') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="route in category.routes" :key="`${route.method}-${route.path}`">
                <td>{{ route.description || route.path }}</td>
                <td><span class="badge" :class="methodBadge(route.method)">{{ route.method }}</span></td>
                <td><code>{{ route.path }}</code></td>
                <td>
                  <span class="badge" :class="route.role === 'administrator' ? 'badge-soft-danger' : 'badge-soft-neutral'">{{ route.role }}</span>
                </td>
                <td>
                  <span class="badge" :class="accessStyle(route.access?.type).badge">
                    <component :is="accessStyle(route.access?.type).icon" :size="12" aria-hidden="true" />
                    {{ formatAccessRule(route.access) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="entities.length > 0" class="help-section">
        <h2>{{ t('help.account.permissionsReference.entityCrudTitle') }}</h2>
        <p>{{ t('help.account.permissionsReference.entityCrudDescription') }}</p>
        <div class="ocf-help-table">
          <table class="ocf-data-table">
            <thead>
              <tr>
                <th>{{ t('help.account.permissionsReference.entityColumn') }}</th>
                <th v-for="op in crudColumns" :key="op.key">{{ t(`help.account.permissionsReference.${op.label}`) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entity in entities" :key="entity.entity">
                <td><code>{{ entity.entity }}</code></td>
                <td v-for="op in crudColumns" :key="op.key">
                  <span class="badge" :class="accessStyle(entity[op.key]?.type).badge">
                    <component :is="op.key === 'read' ? accessStyle(entity.read?.type).icon : entityWriteIcon(entity[op.key])" :size="12" aria-hidden="true" />
                    {{ op.key === 'read' ? formatAccessRule(entity.read) : formatEntityWrite(entity[op.key]) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <p v-if="categories.length === 0 && entities.length === 0" class="ocf-help-status">
        {{ t('help.account.permissionsReference.noData') }}
      </p>
    </template>
  </HelpArticle>
</template>

<script setup lang="ts">
import { onMounted, ref, type Component } from 'vue'
import { Building2, Crown, Globe, LoaderCircle, RotateCw, Shield, TriangleAlert, User, UserCheck, Users } from 'lucide-vue-next'
import axios from 'axios'
import { useTranslations } from '../../../composables/useTranslations'
import HelpArticle from './HelpArticle.vue'

const { t } = useTranslations({
  en: {
    help: {
      account: {
        permissionsReference: {
          title: 'API Permissions Reference',
          subtitle: 'Auto-generated reference of all API permissions, roles, and access rules',
          loading: 'Loading permissions reference...',
          error: 'Failed to load permissions reference. The API may be unavailable.',
          retry: 'Retry',
          noData: 'No permissions data available.',
          legendTitle: 'Understanding the Reference',
          legendDescription: 'Each API endpoint is protected by two layers: a platform role (member or admin) that controls HTTP-level access, and a fine-grained access rule that enforces business logic.',
          legendMember: 'All authenticated users (learners, teachers, trainers)',
          legendAdmin: 'Platform administrators only',
          accessRulesTitle: 'Access Rule Types',
          accessSelf: 'Self only',
          accessSelfDesc: 'Users can only access their own resources',
          accessAdminOnly: 'Admin only',
          accessAdminOnlyDesc: 'Restricted to platform administrators',
          accessOwner: 'Entity owner',
          accessOwnerEntity: 'Entity owner ({entity})',
          accessOwnerDesc: 'Only the resource owner can perform this action',
          accessGroup: 'Group role',
          accessGroupRole: 'Group role ({role}+)',
          accessGroupDesc: 'Requires a minimum group role (e.g., owner, manager)',
          accessOrg: 'Org role',
          accessOrgRole: 'Org role ({role}+)',
          accessOrgDesc: 'Requires a minimum organization role (e.g., manager)',
          accessAny: 'Any member',
          accessAnyDesc: 'Any authenticated user can access this endpoint',
          colAction: 'Action',
          colMethod: 'Method',
          colPath: 'Path',
          colRole: 'Role',
          colAccessRule: 'Access Rule',
          entityCrudTitle: 'Entity CRUD Permissions',
          entityCrudDescription: 'Who may call the standard Create, Read, Update, Delete routes of each entity. This table documents the rules; it does not enforce them. These routes are guarded by the platform role, then by each entity\'s hooks (ownership, membership, role caps), and a startup check verifies that every write a member can call has a hook.',
          accessMemberHooks: 'Member, checked by the entity\'s hooks',
          entityColumn: 'Entity',
          colCreate: 'Create',
          colRead: 'Read',
          colUpdate: 'Update',
          colDelete: 'Delete'
        }
      }
    }
  },
  fr: {
    help: {
      account: {
        permissionsReference: {
          title: 'Référence des permissions API',
          subtitle: 'Référence auto-générée de toutes les permissions API, rôles et règles d\'accès',
          loading: 'Chargement de la référence des permissions...',
          error: 'Impossible de charger la référence des permissions. L\'API est peut-être indisponible.',
          retry: 'Réessayer',
          noData: 'Aucune donnée de permissions disponible.',
          legendTitle: 'Comprendre la référence',
          legendDescription: 'Chaque endpoint API est protégé par deux couches : un rôle plateforme (member ou admin) qui contrôle l\'accès HTTP, et une règle d\'accès fine qui applique la logique métier.',
          legendMember: 'Tous les utilisateurs authentifiés (apprenants, enseignants, formateurs)',
          legendAdmin: 'Administrateurs de la plateforme uniquement',
          accessRulesTitle: 'Types de règles d\'accès',
          accessSelf: 'Soi uniquement',
          accessSelfDesc: 'Les utilisateurs ne peuvent accéder qu\'à leurs propres ressources',
          accessAdminOnly: 'Admin uniquement',
          accessAdminOnlyDesc: 'Réservé aux administrateurs de la plateforme',
          accessOwner: 'Propriétaire',
          accessOwnerEntity: 'Propriétaire ({entity})',
          accessOwnerDesc: 'Seul le propriétaire de la ressource peut effectuer cette action',
          accessGroup: 'Rôle de groupe',
          accessGroupRole: 'Rôle de groupe ({role}+)',
          accessGroupDesc: 'Nécessite un rôle de groupe minimum (ex. propriétaire, gestionnaire)',
          accessOrg: 'Rôle d\'organisation',
          accessOrgRole: 'Rôle d\'organisation ({role}+)',
          accessOrgDesc: 'Nécessite un rôle d\'organisation minimum (ex. gestionnaire)',
          accessAny: 'Tout membre',
          accessAnyDesc: 'Tout utilisateur authentifié peut accéder à cet endpoint',
          colAction: 'Action',
          colMethod: 'Méthode',
          colPath: 'Chemin',
          colRole: 'Rôle',
          colAccessRule: 'Règle d\'accès',
          entityCrudTitle: 'Permissions CRUD des entités',
          entityCrudDescription: 'Qui peut appeler les routes standard Créer, Lire, Modifier, Supprimer de chaque entité. Ce tableau documente les règles, il ne les applique pas. Ces routes sont protégées par le rôle de plateforme, puis par les hooks de chaque entité (propriété, appartenance, plafond de rôle), et une vérification au démarrage s\'assure que chaque écriture accessible à un membre a un hook.',
          accessMemberHooks: 'Membre, contrôlé par les hooks de l\'entité',
          entityColumn: 'Entité',
          colCreate: 'Créer',
          colRead: 'Lire',
          colUpdate: 'Modifier',
          colDelete: 'Supprimer'
        }
      }
    }
  }
})

interface AccessRule {
  type: string
  entity?: string
  field?: string
  min_role?: string
}

interface RoutePermission {
  path: string
  method: string
  category: string
  role: string
  access: AccessRule
  description: string
}

interface PermissionCategory {
  name: string
  routes: RoutePermission[]
}

interface EntityCRUDPermissions {
  entity: string
  create: AccessRule
  read: AccessRule
  update: AccessRule
  delete: AccessRule
}

interface PermissionsResponse {
  categories: PermissionCategory[]
  entities: EntityCRUDPermissions[]
}

const loading = ref(true)
const error = ref(false)
const categories = ref<PermissionCategory[]>([])
const entities = ref<EntityCRUDPermissions[]>([])

async function fetchPermissions() {
  loading.value = true
  error.value = false
  try {
    const response = await axios.get<PermissionsResponse>('permissions/reference')
    categories.value = response.data.categories || []
    entities.value = response.data.entities || []
  } catch (err) {
    console.error('Failed to fetch permissions reference:', err)
    error.value = true
  } finally {
    loading.value = false
  }
}

// One look per access rule type: the badge colour and its icon.
const ACCESS_STYLES: Record<string, { badge: string; icon: Component }> = {
  self_scoped: { badge: 'badge-soft-info', icon: User },
  admin_only: { badge: 'badge-soft-danger', icon: Shield },
  entity_owner: { badge: 'badge-soft-warning', icon: Crown },
  group_role: { badge: 'badge-soft-success', icon: Users },
  org_role: { badge: 'badge-soft-success', icon: Building2 },
  any_member: { badge: 'badge-soft-neutral', icon: Globe },
  public: { badge: 'badge-soft-neutral', icon: Globe }
}

function accessStyle(type?: string) {
  return ACCESS_STYLES[type ?? ''] ?? ACCESS_STYLES.any_member
}

const ruleLegend = [
  { type: 'self_scoped', label: 'accessSelf' },
  { type: 'admin_only', label: 'accessAdminOnly' },
  { type: 'entity_owner', label: 'accessOwner' },
  { type: 'group_role', label: 'accessGroup' },
  { type: 'org_role', label: 'accessOrg' },
  { type: 'any_member', label: 'accessAny' }
]

const crudColumns = [
  { key: 'create', label: 'colCreate' },
  { key: 'read', label: 'colRead' },
  { key: 'update', label: 'colUpdate' },
  { key: 'delete', label: 'colDelete' }
] as const

function methodBadge(method: string) {
  return { GET: 'badge-soft-info', POST: 'badge-soft-success', DELETE: 'badge-soft-danger' }[method] ?? 'badge-soft-warning'
}

function formatAccessRule(access: AccessRule): string {
  if (!access || !access.type) return t('help.account.permissionsReference.accessAny')
  switch (access.type) {
    case 'self_scoped':
      return t('help.account.permissionsReference.accessSelf')
    case 'admin_only':
      return t('help.account.permissionsReference.accessAdminOnly')
    case 'entity_owner':
      return access.entity
        ? t('help.account.permissionsReference.accessOwnerEntity', { entity: access.entity })
        : t('help.account.permissionsReference.accessOwner')
    case 'group_role':
      return access.min_role
        ? t('help.account.permissionsReference.accessGroupRole', { role: access.min_role })
        : t('help.account.permissionsReference.accessGroup')
    case 'org_role':
      return access.min_role
        ? t('help.account.permissionsReference.accessOrgRole', { role: access.min_role })
        : t('help.account.permissionsReference.accessOrg')
    case 'any_member':
      return t('help.account.permissionsReference.accessAny')
    case 'public':
      return t('help.account.permissionsReference.accessAny')
    default:
      return access.type
  }
}

// ocf-core labels an entity write `public` whenever the member role has the
// method and no OwnershipConfig covers it (deriveAccessRule). Such a write is
// still guarded by the entity's Before hooks, which ocf-core checks exist at
// startup (MemberWritesWithoutBeforeHook, ocf-core#544) — so it is not open to
// any member.
function formatEntityWrite(access: AccessRule): string {
  return access?.type === 'public'
    ? t('help.account.permissionsReference.accessMemberHooks')
    : formatAccessRule(access)
}

function entityWriteIcon(access: AccessRule): Component {
  return access?.type === 'public' ? UserCheck : accessStyle(access?.type).icon
}

onMounted(async () => {
  await fetchPermissions()
})
</script>
