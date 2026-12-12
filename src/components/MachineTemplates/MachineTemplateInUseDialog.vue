<!--
  Asked before a save changes a template that labs use. Freezing is
  preselected: it is the only choice that changes nothing for those labs and
  still saves the edit.
-->
<template>
  <BaseModal
    :visible="true"
    :title="t('templateInUse.title')"
    size="medium"
    :show-default-footer="true"
    :confirm-text="t('templateInUse.save')"
    :cancel-text="t('templateInUse.cancel')"
    @close="emit('cancel')"
    @confirm="emit('choose', mode)"
  >
    <p>{{ t('templateInUse.intro') }}</p>
    <ul class="labinux-mt-inuse-labs" data-testid="template-in-use-labs">
      <li v-for="lab in inUse.labs" :key="lab.id">{{ lab.title }}</li>
      <li v-if="inUse.other_count > 0" class="labinux-mt-inuse-others">
        {{ t('templateInUse.others', { count: inUse.other_count }, inUse.other_count) }}
      </li>
    </ul>

    <fieldset class="labinux-mt-inuse-choices">
      <legend class="form-label">{{ t('templateInUse.question') }}</legend>
      <label
        v-for="choice in choices"
        :key="choice"
        class="radio-label labinux-mt-inuse-choice"
        :class="{ 'labinux-mt-inuse-choice--disabled': choice === 'all' && !canApplyToAll }"
      >
        <input
          v-model="mode"
          type="radio"
          name="template-in-use-mode"
          :value="choice"
          :disabled="choice === 'all' && !canApplyToAll"
          :data-testid="`template-in-use-${choice}`"
        />
        <span>
          <strong>{{ t(`templateInUse.${choice}`) }}</strong>
          <span class="form-text">{{ choice === 'all' && !canApplyToAll ? t('templateInUse.allDenied') : t(`templateInUse.${choice}Hint`) }}</span>
        </span>
      </label>
    </fieldset>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import type { InUseSaveMode, TemplateInUse } from '../../types/machineTemplate'

// canApplyToAll: ocf-core's can_apply_to_all on the template (mode all takes a
// manager or an owner); the caller reads an absent one as allowed.
defineProps<{ inUse: TemplateInUse, canApplyToAll: boolean }>()
const emit = defineEmits<{ choose: [mode: InUseSaveMode], cancel: [] }>()

const choices: InUseSaveMode[] = ['freeze', 'copy', 'all']
const mode = ref<InUseSaveMode>('freeze')

const { t } = useTranslations({
  en: {
    templateInUse: {
      title: 'Labs use this template',
      intro: 'Saving changes the machine of these labs:',
      others: 'and {count} lab in another organization | and {count} labs in other organizations',
      question: 'What should happen to these labs?',
      freeze: 'Freeze the current version for these labs',
      freezeHint: 'These labs keep the machine they have now. New labs get your changes.',
      copy: 'Save as a new template',
      copyHint: 'Your changes go into a copy that belongs to you. This template and its labs do not change.',
      all: 'Change it for every lab',
      allHint: 'The next runs of every lab above get your changes. Runs already started keep their machine.',
      allDenied: 'Only a manager or an owner of the organization can change the machine of every lab.',
      save: 'Save',
      cancel: 'Cancel'
    }
  },
  fr: {
    templateInUse: {
      title: 'Des labs utilisent ce template',
      intro: 'Si vous enregistrez, la machine de ces labs change :',
      others: 'et {count} lab dans une autre organisation | et {count} labs dans d\'autres organisations',
      question: 'Que faire pour ces labs ?',
      freeze: 'Figer la version actuelle pour ces labs',
      freezeHint: 'Ces labs gardent leur machine actuelle. Les nouveaux labs reçoivent vos modifications.',
      copy: 'Enregistrer comme nouveau template',
      copyHint: 'Vos modifications vont dans une copie qui vous appartient. Ce template et ses labs ne changent pas.',
      all: 'Modifier pour tous les labs',
      allHint: 'Les prochaines sessions de tous les labs ci-dessus reçoivent vos modifications. Les sessions déjà lancées gardent leur machine.',
      allDenied: 'Seul un responsable ou un propriétaire de l\'organisation peut changer la machine de tous les labs.',
      save: 'Enregistrer',
      cancel: 'Annuler'
    }
  }
})
</script>

<style scoped>
.labinux-mt-inuse-labs {
  margin: 0 0 var(--spacing-lg);
  padding-left: var(--spacing-lg);
  color: var(--color-text-primary);
}

.labinux-mt-inuse-others {
  color: var(--color-text-secondary);
  font-style: italic;
}

.labinux-mt-inuse-choices {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin: 0;
  padding: 0;
  border: none;
}

.labinux-mt-inuse-choice {
  display: flex;
  gap: var(--spacing-sm);
  align-items: flex-start;
  cursor: pointer;
}

.labinux-mt-inuse-choice--disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.labinux-mt-inuse-choice > span {
  display: flex;
  flex-direction: column;
}
</style>
