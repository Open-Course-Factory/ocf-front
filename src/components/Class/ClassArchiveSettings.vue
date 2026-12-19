<!-- Archiver / Restaurer la classe (board 455, Settings and Archived; decision
     12): one section carries either verb. Restoring brings the groups back too,
     as ocf-core !885 does. -->
<template>
  <section class="labinux-panel" aria-labelledby="class-archive-title">
    <div class="labinux-panel-head">
      <div>
        <h2 id="class-archive-title" class="labinux-panel-title">{{ isArchived ? t('classArchiveSection.restore') : t('classArchiveSection.archive') }}</h2>
        <p class="labinux-panel-intro">{{ body }}</p>
      </div>
      <button v-if="isArchived" type="button" class="labinux-btn" :disabled="isRestoring" data-test="restore-class" @click="restore">
        {{ t('classArchiveSection.restore') }}
      </button>
      <button v-else type="button" class="labinux-btn" data-test="archive-class" @click="isDialogOpen = true">
        {{ t('classArchiveSection.archive') }}
      </button>
    </div>
    <ClassArchiveDialog
      :visible="isDialogOpen"
      :group="group"
      :group-count="groupCount"
      :retention-days="retentionDays"
      @archived="emit('updated')"
      @close="isDialogOpen = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ClassArchiveDialog from '../Groups/ClassArchiveDialog.vue'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { extractErrorMessage } from '../../utils/formatters'
import type { ClassGroup } from '../../types'

const props = defineProps<{ group: ClassGroup, groupCount: number, retentionDays: number | null }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    classArchiveSection: {
      archive: 'Archive the class',
      restore: 'Restore the class',
      archiveBody: 'You will no longer add a learner or a lab to it, but its roster and its results stay readable.',
      archiveGroups: 'Labinux archives its group with it. | Labinux archives its {n} groups with it.',
      restoreBody: 'Once the class is restored, you can add learners and labs to it again.',
      restoreGroups: 'Labinux reopens its group too. | Labinux reopens its {n} groups too.',
      restoreError: 'Labinux could not restore the class.'
    }
  },
  fr: {
    classArchiveSection: {
      archive: 'Archiver la classe',
      restore: 'Restaurer la classe',
      archiveBody: "Vous ne pourrez plus y ajouter d'apprenant ni de lab, mais sa liste et son bilan resteront consultables.",
      archiveGroups: 'Labinux archive son groupe avec elle. | Labinux archive ses {n} groupes avec elle.',
      restoreBody: 'Une fois la classe restaurée, vous pouvez de nouveau y ajouter des apprenants et des labs.',
      restoreGroups: 'Labinux rouvre aussi son groupe. | Labinux rouvre aussi ses {n} groupes.',
      restoreError: "Labinux n'a pas pu restaurer la classe."
    }
  }
})

const groupStore = useClassGroupsStore()
const toast = useToast()
const isDialogOpen = ref(false)
const isRestoring = ref(false)
const isArchived = computed(() => !!props.group.archived_at)

const body = computed(() => {
  const [text, groups] = isArchived.value ? ['restoreBody', 'restoreGroups'] : ['archiveBody', 'archiveGroups']
  const n = props.groupCount
  return n ? `${t(`classArchiveSection.${text}`)} ${t(`classArchiveSection.${groups}`, { n }, n)}` : t(`classArchiveSection.${text}`)
})

async function restore() {
  isRestoring.value = true
  try {
    await groupStore.unarchiveEntity('/class-groups', props.group.id)
    emit('updated')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('classArchiveSection.restoreError')))
  } finally {
    isRestoring.value = false
  }
}
</script>
