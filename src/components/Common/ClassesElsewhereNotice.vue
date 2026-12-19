<!--
  Says where the user's classes are when the active organization holds none of
  them, with the switch one click away. The organizations store decides that;
  this only shows it.
-->
<template>
  <div v-if="organization" class="alert alert-info labinux-classes-elsewhere" data-test="classes-elsewhere">
    <Presentation :size="16" aria-hidden="true" />
    <span class="labinux-classes-elsewhere-text">
      {{ t('classesElsewhere.message', { organization: organization.display_name || organization.name }) }}
    </span>
    <button
      type="button"
      class="btn btn-primary btn-sm"
      data-test="classes-elsewhere-switch"
      @click="organizationsStore.setCurrentOrganization(organization.id)"
    >
      {{ t('classesElsewhere.switch', { organization: organization.display_name || organization.name }) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { Presentation } from 'lucide-vue-next'
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useOrganizationsStore } from '../../stores/organizations'

const organizationsStore = useOrganizationsStore()
const organization = computed(() => organizationsStore.classesElsewhereOrganization)

const { t } = useTranslations({
  en: {
    classesElsewhere: {
      message: 'Your classes are in {organization}.',
      switch: 'Go to {organization}'
    }
  },
  fr: {
    classesElsewhere: {
      message: 'Vos classes sont dans {organization}.',
      switch: 'Aller dans {organization}'
    }
  }
})
</script>

<style scoped>
.labinux-classes-elsewhere {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex-wrap: wrap;
}

.labinux-classes-elsewhere-text {
  flex: 1;
}
</style>
