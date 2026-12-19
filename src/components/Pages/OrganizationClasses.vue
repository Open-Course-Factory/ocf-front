<!-- Classes (board 457; decisions 6 and 9): the organisation's classes as a
     tree with their groups, and what each menu does, the way ocf-core !885
     takes it. -->
<template>
  <PageFrame>
    <template v-if="isOpen">
      <PageHeader :title="t('organizationClasses.title')" :intro="t('organizationClasses.intro')">
        <button v-if="canTeach" type="button" class="labinux-btn is-primary" data-testid="classes-new" @click="isCreateOpen = true">
          {{ t('organizationClasses.new') }}
        </button>
      </PageHeader>

      <p v-if="loadFailed" class="labinux-notice is-danger" role="alert">{{ t('organizationClasses.loadError') }}</p>
      <section v-else-if="!classes.length && !isLoading" class="labinux-panel" data-testid="classes-empty">
        <p class="labinux-panel-intro">{{ t('organizationClasses.empty') }}</p>
      </section>
      <ClassTree v-else :groups="classes" :name-of="nameOf" :can-manage="canManageGroup" :can-delete="canDeleteGroup" @act="open" />

      <EntityModal
        v-if="isCreateOpen"
        :visible="isCreateOpen"
        :entity="null"
        :entity-store="classGroupsStore"
        entity-name="class-groups"
        :title="t('organizationClasses.new')"
        :fixed-values="{ organization_id: organizationId, parent_group_id: '' }"
        @submit="createClass"
        @close="isCreateOpen = false"
      />

      <GroupNameDialog
        :visible="pending?.action === 'add-group' || pending?.action === 'rename'"
        :title="pending?.action === 'rename' ? t('organizationClasses.renameTitle') : t('organizationClasses.addTitle', { name: pending?.group.display_name ?? '' })"
        :initial-name="pending?.action === 'rename' ? pending.group.display_name : ''"
        :is-saving="isBusy"
        @close="pending = null"
        @save="saveGroupName"
      />

      <ClassArchiveDialog
        v-if="pending?.action === 'archive'"
        :visible="true"
        :group="pending.group"
        :retention-days="organization?.retention_days ?? null"
        :group-count="groupsOf(pending.group).length"
        @close="pending = null"
        @archived="done"
      />

      <ChooseLearnersDialog
        v-if="pending?.action === 'choose-learners' && classOf(pending.group)"
        :visible="true"
        :group="pending.group"
        :class-group="classOf(pending.group)!"
        :name-of="nameOf"
        @changed="load"
        @close="pending = null"
      />

      <ClassDeleteDialog
        v-if="pending?.action === 'delete-class' || pending?.action === 'delete-group'"
        :visible="true"
        :group="pending.group"
        :group-count="blockingGroups"
        :class-name="classOf(pending.group)?.display_name"
        @deleted="done"
        @close="pending = null"
      />
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import EntityModal from '../Modals/EntityModal.vue'
import ClassTree, { type ClassAction } from '../Organizations/ClassTree.vue'
import GroupNameDialog from '../Organizations/GroupNameDialog.vue'
import ChooseLearnersDialog from '../Organizations/ChooseLearnersDialog.vue'
import ClassDeleteDialog from '../Organizations/ClassDeleteDialog.vue'
import ClassArchiveDialog from '../Groups/ClassArchiveDialog.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { memberName, useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useUserMembershipsStore } from '../../stores/userMemberships'
import { useCurrentUserStore } from '../../stores/currentUser'
import { extractErrorMessage } from '../../utils/formatters'
import type { ClassGroup } from '../../types/group'

const { t } = useTranslations({
  en: {
    organizationClasses: {
      title: 'Classes',
      intro: 'Each class has its pages: preparation, learners, live follow-up and results. A class can be split into groups, for the practical sessions for instance.',
      new: 'New class',
      empty: 'The organization has no class yet.',
      loadError: 'Labinux could not load the classes.',
      addTitle: 'Add a group to {name}',
      renameTitle: 'Rename the group',
      error: 'Labinux could not do it.'
    }
  },
  fr: {
    organizationClasses: {
      title: 'Classes',
      intro: 'Chaque classe a sa page : préparation, apprenants, suivi en direct et bilan. Une classe peut se diviser en groupes, par exemple pour les TP.',
      new: 'Nouvelle classe',
      empty: "L'organisation n'a pas encore de classe.",
      loadError: "Labinux n'a pas pu charger les classes.",
      addTitle: 'Ajouter un groupe à {name}',
      renameTitle: 'Renommer le groupe',
      error: "Labinux n'a pas pu le faire."
    }
  }
})

const { organizationId, organization, canManage, canTeach, isOpen } = useOrganizationPage('classes')
const { classes, current, isLoading, loadFailed, load } = useOrganizationMembers(() => organizationId.value)
const classGroupsStore = useClassGroupsStore()
const memberships = useUserMembershipsStore()
const currentUser = useCurrentUserStore()
const toast = useToast()

const isCreateOpen = ref(false)
const pending = ref<{ action: ClassAction, group: ClassGroup } | null>(null)
const isBusy = ref(false)

function nameOf(userId: string) {
  const member = current.value.find(m => m.user_id === userId)
  return member ? memberName(member) : ''
}
const classOf = (group: ClassGroup) => classes.value.find(c => c.id === group.parent_group_id)
const groupsOf = (group: ClassGroup) => classes.value.filter(g => g.parent_group_id === group.id)

// ocf-core lets a manager of the organisation change every class, anyone else
// only the classes they run (a group's rights come from its class too).
// Mirrors ocf-core's authorizeDelete: the group's creator or the organisation's managers.
function canDeleteGroup(group: ClassGroup) {
  return canManage.value || (!!currentUser.userId && group.owner_user_id === currentUser.userId)
}

function canManageGroup(group: ClassGroup) {
  return canManage.value || memberships.canManageGroup(group.id) || (!!group.parent_group_id && memberships.canManageGroup(group.parent_group_id))
}

// Two levels only, and a class with groups is never deleted (ocf-core !885).
const blockingGroups = computed(() => pending.value?.action === 'delete-class' ? groupsOf(pending.value.group).length : 0)

/** Runs a change, then reads the classes again; says whether it went through. */
async function run(action: () => Promise<unknown>): Promise<boolean> {
  isBusy.value = true
  try {
    await action()
    await done()
    return true
  } catch (err) {
    toast.error(extractErrorMessage(err, t('organizationClasses.error')))
    return false
  } finally {
    isBusy.value = false
  }
}

async function done() {
  pending.value = null
  await load()
}

function open(action: ClassAction, group: ClassGroup) {
  if (action === 'restore') {
    run(() => classGroupsStore.unarchiveEntity('/class-groups', group.id))
    return
  }
  pending.value = { action, group }
}

// The form stays open on a refusal, with what was typed.
async function createClass(data: Record<string, string>) {
  if (await run(() => classGroupsStore.createEntity('/class-groups', data))) isCreateOpen.value = false
}

function saveGroupName(name: string) {
  const target = pending.value
  if (!target) return
  run(() => target.action === 'rename'
    ? classGroupsStore.updateEntity('/class-groups', target.group.id, { display_name: name })
    : classGroupsStore.createEntity('/class-groups', { display_name: name, organization_id: organizationId.value, parent_group_id: target.group.id }))
}


onMounted(load)
</script>
