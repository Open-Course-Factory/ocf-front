<!-- Apprenants du groupe (board 455, Group; decision 15): a group's learners are
     chosen among its class's, and may be in several of its groups. -->
<template>
  <section class="labinux-panel" aria-labelledby="group-learners-title">
    <div class="labinux-panel-head">
      <div>
        <h2 id="group-learners-title" class="labinux-panel-title">{{ t('groupLearners.title') }}</h2>
        <p class="labinux-panel-intro">{{ isLoaded ? t('groupLearners.body', { n: choice.groupLearnerCount.value, total: choice.classLearnerCount.value, class: className }) : t('groupLearners.rule') }}</p>
      </div>
      <button v-if="!group.archived_at" type="button" class="labinux-btn" data-test="group-choose-learners" @click="openChoice">{{ t('groupLearners.choose') }}</button>
    </div>
    <ChooseLearnersDialog
      v-if="choice.isOpen.value"
      :visible="true"
      :group="choice.groupWithMembers.value"
      :class-group="choice.classOfGroup.value"
      :name-of="choice.nameOf"
      @close="close"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ChooseLearnersDialog from '../Organizations/ChooseLearnersDialog.vue'
import { useGroupLearnerChoice } from '../../composables/useGroupLearnerChoice'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import type { ClassGroup } from '../../types'

const props = defineProps<{ group: ClassGroup }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    groupLearners: {
      title: 'Learners of the group',
      body: 'The group holds {n} of the {total} learners of {class}. You choose them among the class\'s learners, and a learner can be in several groups.',
      rule: 'You choose the group\'s learners among the class\'s learners, and a learner can be in several groups.',
      choose: 'Choose learners',
      error: "Labinux could not read the class's learners."
    }
  },
  fr: {
    groupLearners: {
      title: 'Apprenants du groupe',
      body: 'Le groupe compte {n} des {total} apprenants de {class}. Vous les choisissez parmi ceux de la classe, et un apprenant peut être dans plusieurs groupes.',
      rule: 'Vous choisissez les apprenants du groupe parmi ceux de la classe, et un apprenant peut être dans plusieurs groupes.',
      error: "Labinux n'a pas pu lire les apprenants de la classe.",
      choose: 'Choisir les apprenants'
    }
  }
})

const choice = useGroupLearnerChoice(() => props.group)
const className = computed(() => props.group.parent_group?.display_name ?? '')
const toast = useToast()
const isLoaded = ref(false)

async function refresh() {
  try {
    await choice.load()
    isLoaded.value = true
  } catch {
    toast.error(t('groupLearners.error'))
  }
}

async function close() {
  choice.isOpen.value = false
  await refresh()
  emit('updated')
}

async function openChoice() {
  await refresh()
  if (isLoaded.value) choice.isOpen.value = true
}

onMounted(refresh)
</script>
