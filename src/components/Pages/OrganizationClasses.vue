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
      <ClassTree v-else :groups="classes" :name-of="nameOf" :can-manage="canManageGroup" @act="open" />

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
        :group="reloaded(pending.group)"
        :class-group="classOf(pending.group)!"
        :name-of="nameOf"
        @changed="load"
        @close="pending = null"
      />

      <BaseModal
        :visible="pending?.action === 'delete-class' || pending?.action === 'delete-group'"
        role="alertdialog"
        size="small"
        :title="t('organizationClasses.deleteTitle', { name: pending?.group.display_name ?? '' })"
        @close="pending = null"
      >
        <p class="labinux-panel-intro">{{ deleteText }}</p>
        <template #footer>
          <template v-if="blockingGroups">
            <button type="button" class="labinux-btn is-primary" @click="pending = null">{{ t('organizationClasses.close') }}</button>
          </template>
          <template v-else>
            <button type="button" class="labinux-btn" @click="pending = null">{{ t('organizationClasses.cancel') }}</button>
            <button type="button" class="labinux-btn is-danger" :disabled="isBusy" data-testid="delete-confirm" @click="remove">{{ t('organizationClasses.delete') }}</button>
          </template>
        </template>
      </BaseModal>
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import BaseModal from '../Modals/BaseModal.vue'
import EntityModal from '../Modals/EntityModal.vue'
import ClassTree, { type ClassAction } from '../Organizations/ClassTree.vue'
import GroupNameDialog from '../Organizations/GroupNameDialog.vue'
import ChooseLearnersDialog from '../Organizations/ChooseLearnersDialog.vue'
import ClassArchiveDialog from '../Groups/ClassArchiveDialog.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { memberName, useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useUserMembershipsStore } from '../../stores/userMemberships'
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
      deleteTitle: 'Delete {name}?',
      deleteClass: 'Its learners, its labs and its results are deleted. Download its reports first if you need them.',
      deleteGroup: 'Its learners stay in the class. Its own labs and results are deleted.',
      hasGroups: '{name} still has {n} group. Labinux does not delete a class that has groups: delete its group first. | {name} still has {n} groups. Labinux does not delete a class that has groups: delete its groups first.',
      cancel: 'Cancel',
      close: 'Close',
      delete: 'Delete',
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
      deleteTitle: 'Supprimer {name} ?',
      deleteClass: "Ses apprenants, ses labs et ses résultats sont supprimés. Téléchargez d'abord ses rapports si vous en avez besoin.",
      deleteGroup: 'Ses apprenants restent dans la classe. Ses propres labs et résultats sont supprimés.',
      hasGroups: "{name} a encore {n} groupe. Labinux ne supprime pas une classe qui a des groupes : supprimez d'abord son groupe. | {name} a encore {n} groupes. Labinux ne supprime pas une classe qui a des groupes : supprimez d'abord ses groupes.",
      cancel: 'Annuler',
      close: 'Fermer',
      delete: 'Supprimer',
      error: "Labinux n'a pas pu le faire."
    }
  }
})

const { organizationId, organization, canManage, canTeach, isOpen } = useOrganizationPage('classes')
const { classes, current, isLoading, loadFailed, load } = useOrganizationMembers(() => organizationId.value)
const classGroupsStore = useClassGroupsStore()
const memberships = useUserMembershipsStore()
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
// pending holds the group as it was when its menu was used; a dialog that
// stays open across reloads reads its members from the reloaded list.
const reloaded = (group: ClassGroup) => classes.value.find(g => g.id === group.id) ?? group

// ocf-core lets a manager of the organisation change every class, anyone else
// only the classes they run (a group's rights come from its class too).
function canManageGroup(group: ClassGroup) {
  return canManage.value || memberships.canManageGroup(group.id) || (!!group.parent_group_id && memberships.canManageGroup(group.parent_group_id))
}

// Two levels only, and a class with groups is never deleted (ocf-core !885).
const blockingGroups = computed(() => pending.value?.action === 'delete-class' ? groupsOf(pending.value.group).length : 0)
const deleteText = computed(() => {
  if (!pending.value) return ''
  if (blockingGroups.value) return t('organizationClasses.hasGroups', { name: pending.value.group.display_name, n: blockingGroups.value }, blockingGroups.value)
  return t(pending.value.action === 'delete-group' ? 'organizationClasses.deleteGroup' : 'organizationClasses.deleteClass')
})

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

function remove() {
  const target = pending.value
  if (target) run(() => classGroupsStore.deleteEntity('/class-groups', target.group.id))
}

onMounted(load)
</script>
