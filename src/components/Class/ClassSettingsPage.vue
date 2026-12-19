<!-- Réglages of a class or a group (board 455, Settings, Archived, Group;
     decisions 9, 12-16): one section per subject, each saved on its own, as the
     organisation's Réglages. A group follows its class's dates, places and
     archive, so it has none of those sections. -->
<template>
  <div v-if="group" class="class-settings-page">
    <p v-if="group.archived_at" class="labinux-notice" role="status">{{ archivedNote }}</p>

    <ClassIdentitySettings
      :group="group"
      :owner-name="ownerName"
      :organization-name="organization ? organizationName(organization) : ''"
      :member-count="memberCount"
      :learner-count="teacherGroups.learnerCountOf(group.id)"
      @updated="reload"
    />

    <template v-if="isGroup">
      <GroupLearnersSettings :group="group" @updated="reload" />
    </template>
    <template v-else>
      <ClassDatesSettings :group="group" @updated="reload" />
      <section class="labinux-panel" aria-labelledby="class-groups-title">
        <div class="labinux-panel-head">
          <div>
            <h2 id="class-groups-title" class="labinux-panel-title">{{ t('classSettings.groups') }}</h2>
            <p class="labinux-panel-intro">{{ groupsLine }}</p>
          </div>
          <router-link v-if="organization" :to="organizationPagePath(organization.id, 'classes')" class="labinux-btn">{{ t('classSettings.openClasses') }}</router-link>
        </div>
      </section>
      <ClassArchiveSettings :group="group" :group-count="subgroups.length" :retention-days="organization?.retention_days ?? null" @updated="reload" />
    </template>

    <ClassDeleteSettings
      :group="group"
      :group-count="subgroups.length"
      :class-name="isGroup ? (group.parent_group?.display_name ?? '') : group.display_name"
      :owner-name="ownerName"
      :can-delete="canDeleteClass"
      @deleted="leave"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ClassIdentitySettings from './ClassIdentitySettings.vue'
import ClassDatesSettings from './ClassDatesSettings.vue'
import ClassArchiveSettings from './ClassArchiveSettings.vue'
import ClassDeleteSettings from './ClassDeleteSettings.vue'
import GroupLearnersSettings from './GroupLearnersSettings.vue'
import { useClassContext } from '../../composables/useClassContext'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { organizationPagePath } from '../../router/organizationPages'
import { CLASS_PAGE_NAMES } from '../../router/classPages'
import { organizationName } from '../../utils/organizationName'
import { useNameList } from '../../composables/useNameList'

const { group, subgroups, ownerUser, organization, memberCount, canDeleteClass, reload } = useClassContext()

const { t } = useTranslations({
  en: {
    classSettings: {
      groups: 'Groups',
      openClasses: 'Open the Classes page',
      groupsSome: "{class} has {n} group: {names}. You add, rename or delete a group from the organisation's Classes page. | {class} has {n} groups: {names}. You add, rename or delete a group from the organisation's Classes page.",
      groupsNone: "{class} has no group. To split it, for the practical sessions for instance, add a group from the organisation's Classes page.",
      archivedClass: 'Labinux archived this class on {date}. Its roster and its results stay readable.',
      archivedClassWithGroups: 'Labinux archived this class on {date}, with its groups. Its roster and its results stay readable.',
      archivedGroup: 'Labinux archived this group with the class {class}, on {date}. Restore the class to reopen it.'
    }
  },
  fr: {
    classSettings: {
      groups: 'Groupes',
      openClasses: 'Ouvrir la page Classes',
      groupsSome: "{class} a {n} groupe : {names}. Vous ajoutez, renommez ou supprimez un groupe depuis la page Classes de l'organisation. | {class} a {n} groupes : {names}. Vous ajoutez, renommez ou supprimez un groupe depuis la page Classes de l'organisation.",
      groupsNone: "{class} n'a pas de groupe. Pour la diviser, par exemple pour les TP, ajoutez un groupe depuis la page Classes de l'organisation.",
      archivedClass: 'Labinux a archivé cette classe le {date}. Sa liste et son bilan restent consultables.',
      archivedClassWithGroups: 'Labinux a archivé cette classe le {date}, avec ses groupes. Sa liste et son bilan restent consultables.',
      archivedGroup: 'Labinux a archivé ce groupe avec la classe {class}, le {date}. Restaurez la classe pour le rouvrir.'
    }
  }
})

const router = useRouter()
const { nameList } = useNameList()
const { formatDate } = useFormatters()
const teacherGroups = useTeacherGroupsStore()

const isGroup = computed(() => !!group.value?.parent_group_id)
const ownerName = computed(() => ownerUser.value?.display_name || ownerUser.value?.name || '')

const groupsLine = computed(() => {
  const n = subgroups.value.length
  const name = group.value?.display_name ?? ''
  if (!n) return t('classSettings.groupsNone', { class: name })
  const names = nameList(subgroups.value.map(g => g.display_name))
  return t('classSettings.groupsSome', { class: name, n, names }, n)
})

const archivedNote = computed(() => {
  const current = group.value
  if (!current?.archived_at) return ''
  const date = formatDate(current.archived_at)
  if (isGroup.value) return t('classSettings.archivedGroup', { class: current.parent_group?.display_name ?? '', date })
  return t(subgroups.value.length ? 'classSettings.archivedClassWithGroups' : 'classSettings.archivedClass', { date })
})

// The page belonged to what was just deleted: a group's class, or the console.
function leave() {
  const parentId = group.value?.parent_group_id
  if (parentId) router.push({ name: CLASS_PAGE_NAMES.settings, params: { id: parentId } })
  else router.push('/my-classes')
}
</script>

<style scoped>
.class-settings-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
