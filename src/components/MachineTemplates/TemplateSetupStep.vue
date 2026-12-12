<!--
  Step 5: what the learner's shell looks like, and the setup script. The test
  boot sits beside it, in the editor's test panel.
-->
<template>
  <div>
    <div class="form-row">
      <div class="form-group">
        <label for="template-hostname">{{ t('machineTemplates.hostname') }}</label>
        <input id="template-hostname" v-model="draft.hostname" type="text" maxlength="63" class="form-control" placeholder="lab" />
      </div>
      <div class="form-group">
        <label for="template-shell-prompt">{{ t('machineTemplates.shellPrompt') }}</label>
        <input id="template-shell-prompt" v-model="draft.shell_prompt" type="text" class="form-control" />
        <span class="form-text">{{ t('machineTemplates.shellPromptHint') }}</span>
      </div>
    </div>

    <div class="form-group">
      <label for="template-setup-script">{{ t('machineTemplates.setupScript') }}</label>
      <textarea
        id="template-setup-script"
        v-model="draft.setup_script"
        class="form-control labinux-mt-script"
        rows="14"
        spellcheck="false"
        data-testid="template-setup-script"
      ></textarea>
      <span class="form-text">{{ t('machineTemplates.setupScriptHint') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{ draft: MachineTemplate }>()
const { t } = useMachineTemplateI18n()
const draft = computed(() => props.draft)
</script>

<style scoped>
.labinux-mt-script {
  font-family: var(--font-family-code);
  font-size: var(--font-size-sm);
  tab-size: 4;
}
</style>
