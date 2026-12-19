<!-- The classes of an organisation as a tree (board 457, Classes; decision 9):
     a class opens its groups under it. Each row says who runs it, its dates,
     its learners and its state; its menu offers what ocf-core !885 allows. -->
<template>
  <section class="labinux-panel labinux-class-tree" :aria-label="t('classTree.label')">
    <div class="labinux-table-scroll">
      <table class="labinux-panel-table labinux-class-tree-table">
        <thead>
          <tr>
            <th scope="col">{{ t('classTree.class') }}</th>
            <th scope="col">{{ t('classTree.staff') }}</th>
            <th scope="col">{{ t('classTree.dates') }}</th>
            <th scope="col" class="is-number">{{ t('classTree.learners') }}</th>
            <th scope="col">{{ t('classTree.state') }}</th>
            <th scope="col"><span class="ocf-sr-only">{{ t('classTree.actions') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.group.id" :class="{ 'is-group': row.isGroup }" data-testid="class-row">
            <td>
              <div class="labinux-class-tree-name">
                <button
                  v-if="row.groups.length"
                  type="button"
                  class="labinux-icon-btn is-small"
                  :aria-expanded="isOpen(row.group.id)"
                  :aria-label="t(isOpen(row.group.id) ? 'classTree.fold' : 'classTree.unfold', { name: row.group.display_name })"
                  data-testid="class-fold"
                  @click="toggle(row.group.id)"
                >
                  <ChevronRight :size="18" aria-hidden="true" :class="{ 'is-open': isOpen(row.group.id) }" />
                </button>
                <!-- Reserved: names line up whether a class has groups or not. -->
                <span v-else class="labinux-class-tree-spacer" aria-hidden="true"></span>
                <router-link :to="`/classes/${row.group.id}`" class="labinux-class-tree-link">{{ row.group.display_name }}</router-link>
                <span v-if="row.groups.length" class="labinux-class-tree-count">{{ t('classTree.groups', { n: row.groups.length }, row.groups.length) }}</span>
              </div>
            </td>
            <td>{{ staffOf(row.group) }}</td>
            <td>{{ row.isGroup ? '' : periodLabel(row.group) }}</td>
            <td class="is-number" data-testid="class-learners">{{ learnersOf(row.group) }}</td>
            <td><ClassPhasePill v-if="!row.isGroup" :group="row.group" /></td>
            <td class="is-action">
              <DropdownMenu v-if="canManage(row.group)" class="labinux-menu is-wide">
                <template #trigger="{ open }">
                  <button type="button" class="labinux-icon-btn" aria-haspopup="menu" :aria-expanded="open" :aria-label="t('classTree.more', { name: row.group.display_name })">
                    <EllipsisVertical :size="20" aria-hidden="true" />
                  </button>
                </template>
                <button v-for="item in menuOf(row)" :key="item.action" type="button" role="menuitem" class="labinux-menu-item" :class="{ 'is-danger': item.danger }" @click="emit('act', item.action, row.group)">
                  {{ t(`classTree.menu.${item.action}`) }}
                </button>
              </DropdownMenu>
              <span v-else class="labinux-icon-btn is-placeholder" aria-hidden="true"></span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight, EllipsisVertical } from 'lucide-vue-next'
import DropdownMenu from '../Common/DropdownMenu.vue'
import ClassPhasePill from './ClassPhasePill.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useClassPeriodLabel } from '../../composables/useClassPeriodLabel'
import type { ClassGroup } from '../../types/group'

export type ClassAction = 'add-group' | 'archive' | 'restore' | 'delete-class' | 'rename' | 'choose-learners' | 'delete-group'

interface TreeRow { group: ClassGroup, isGroup: boolean, groups: ClassGroup[] }

const props = defineProps<{
  /** Every class and group of the organisation, as GET /organizations/:id/groups?includes=Members gives them. */
  groups: ClassGroup[]
  nameOf: (userId: string) => string
  /** Whether the person may change this class or group: ocf-core answers 403 otherwise. */
  canManage: (group: ClassGroup) => boolean
  /** ocf-core's delete rule: the creator, the organisation's managers, an administrator. */
  canDelete: (group: ClassGroup) => boolean
}>()
const emit = defineEmits<{ act: [action: ClassAction, group: ClassGroup] }>()

const { t } = useTranslations({
  en: {
    classTree: {
      label: "The organization's classes",
      class: 'Class',
      staff: 'Instructors',
      dates: 'Dates',
      learners: 'Learners',
      state: 'State',
      actions: 'Actions',
      groups: '{n} group | {n} groups',
      unfold: 'Show the groups of {name}',
      fold: 'Hide the groups of {name}',
      more: 'More actions on {name}',
      menu: {
        'add-group': 'Add a group',
        archive: 'Archive the class',
        restore: 'Restore the class',
        'delete-class': 'Delete the class',
        rename: 'Rename the group',
        'choose-learners': 'Choose learners',
        'delete-group': 'Delete the group'
      }
    }
  },
  fr: {
    classTree: {
      label: "Classes de l'organisation",
      class: 'Classe',
      staff: 'Intervenants',
      dates: 'Dates',
      learners: 'Apprenants',
      state: 'État',
      actions: 'Actions',
      groups: '{n} groupe | {n} groupes',
      unfold: 'Afficher les groupes de {name}',
      fold: 'Masquer les groupes de {name}',
      more: 'Autres actions sur {name}',
      menu: {
        'add-group': 'Ajouter un groupe',
        archive: 'Archiver la classe',
        restore: 'Restaurer la classe',
        'delete-class': 'Supprimer la classe',
        rename: 'Renommer le groupe',
        'choose-learners': 'Choisir les apprenants',
        'delete-group': 'Supprimer le groupe'
      }
    }
  }
})

const { periodLabel } = useClassPeriodLabel()
const open = ref(new Set<string>())
const isOpen = (id: string) => open.value.has(id)
function toggle(id: string) {
  const next = new Set(open.value)
  if (!next.delete(id)) next.add(id)
  open.value = next
}

const byName = (a: ClassGroup, b: ClassGroup) => a.display_name.localeCompare(b.display_name)

// Two levels only (ocf-core !885): a class holds groups, a group holds none.
// Running classes first, archived ones after.
const rows = computed<TreeRow[]>(() => {
  const classes = props.groups.filter(g => !g.parent_group_id)
    .sort((a, b) => Number(!!a.archived_at) - Number(!!b.archived_at) || byName(a, b))
  return classes.flatMap(group => {
    const groups = props.groups.filter(g => g.parent_group_id === group.id).sort(byName)
    const row: TreeRow = { group, isGroup: false, groups }
    return isOpen(group.id) ? [row, ...groups.map(g => ({ group: g, isGroup: true, groups: [] }))] : [row]
  })
})

const STAFF_ROLES = ['owner', 'manager']
const staffOf = (group: ClassGroup) =>
  [...new Set([group.owner_user_id, ...(group.members ?? []).filter(m => STAFF_ROLES.includes(m.role)).map(m => m.user_id)])]
    .filter(Boolean).map(props.nameOf).join(', ')
const learnersOf = (group: ClassGroup) => (group.members ?? []).filter(m => m.role === 'member').length

function menuOf(row: TreeRow): Array<{ action: ClassAction, danger?: boolean }> {
  const remove = props.canDelete(row.group) ? [{ action: (row.isGroup ? 'delete-group' : 'delete-class') as ClassAction, danger: true }] : []
  if (row.isGroup) return [{ action: 'rename' }, { action: 'choose-learners' }, ...remove]
  if (row.group.archived_at) return [{ action: 'restore' }, ...remove]
  return [{ action: 'add-group' }, { action: 'archive' }, ...remove]
}
</script>

<style scoped>
.labinux-class-tree {
  padding: 8px 24px;
}

.labinux-class-tree-table {
  min-width: 640px;
}

.labinux-class-tree-name {
  display: flex;
  align-items: center;
  gap: 4px;
}

.labinux-class-tree-spacer {
  flex: none;
  width: 32px;
}

.labinux-class-tree-link {
  font-weight: var(--font-weight-semibold);
}

.is-group .labinux-class-tree-link {
  font-weight: var(--font-weight-medium);
}

.labinux-class-tree-count {
  margin-left: 8px;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.is-open {
  transform: rotate(90deg);
}
</style>
