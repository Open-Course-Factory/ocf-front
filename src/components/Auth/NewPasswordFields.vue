<!-- The one password field of the sign-up, the new password and the forced
     change (board 452, decision 5): the password, the checklist of the rule
     (PASSWORD_RULES), then its confirmation. The checklist ticks itself while
     the person types; after a click on the button (`submitted`), the parts
     still missing turn red, and so does a confirmation that differs. -->
<template>
  <div class="labinux-auth-password" :class="{ 'labinux-auth-password--columns': columns }">
    <div class="labinux-auth-password-main">
      <AuthField
        id="new-password"
        v-model="password"
        :label="label || t('newPassword.label')"
        type="password"
        autocomplete="new-password"
        describedby="password-rules"
        testid="new-password"
        reveal
      />
      <div id="password-rules" class="labinux-auth-rules">
        <span>{{ t('newPassword.intro') }}</span>
        <ul>
          <li
            v-for="rule in rules"
            :key="rule.key"
            :class="`labinux-auth-rule--${rule.state}`"
            :data-state="rule.state"
            data-testid="password-rule"
          >
            <component :is="RULE_ICONS[rule.state]" :size="16" aria-hidden="true" />{{ t(`newPassword.rules.${rule.key}`) }}<span
              v-if="rule.state !== 'pending'"
              class="visually-hidden"
            >{{ t(`newPassword.${rule.state}`) }}</span>
          </li>
        </ul>
      </div>
    </div>
    <AuthField
      id="confirm-password"
      v-model="confirm"
      :label="t('newPassword.confirm')"
      type="password"
      autocomplete="new-password"
      hint=""
      :error="submitted && confirm !== password ? t('newPassword.mismatch') : ''"
      testid="confirm-password"
      reveal
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check, Circle, CircleX } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { PASSWORD_RULES } from '../../utils/passwordConfirmation'
import AuthField from './AuthField.vue'

const props = defineProps<{
  /** After a click on the form's button: show what is missing. */
  submitted: boolean
  /** The sign-up's label ("Mot de passe"); the others say "Nouveau mot de passe". */
  label?: string
  /** The sign-up's wide card: the password and its confirmation side by side. */
  columns?: boolean
}>()

const password = defineModel<string>('password', { required: true })
const confirm = defineModel<string>('confirm', { required: true })

const RULE_ICONS = { met: Check, missing: CircleX, pending: Circle }

const rules = computed(() => PASSWORD_RULES.map(rule => {
  if (rule.met(password.value)) return { key: rule.key, state: 'met' as const }
  return { key: rule.key, state: props.submitted ? 'missing' as const : 'pending' as const }
}))

const { t } = useTranslations({
  en: {
    newPassword: {
      label: 'New password',
      confirm: 'Confirm the password',
      intro: 'The password needs:',
      rules: { length: 'at least 8 characters', uppercase: 'an uppercase letter', digit: 'a digit' },
      met: ', met',
      missing: ', missing',
      mismatch: 'The two passwords are different.'
    }
  },
  fr: {
    newPassword: {
      label: 'Nouveau mot de passe',
      confirm: 'Confirmer le mot de passe',
      intro: 'Le mot de passe doit contenir\u00a0:',
      rules: { length: '8 caractères au moins', uppercase: 'une majuscule', digit: 'un chiffre' },
      met: ', respecté',
      missing: ', manquant',
      mismatch: 'Les deux mots de passe sont différents.'
    }
  }
})
</script>

<style scoped>
/* One column: the three blocks sit in the form's own 16 px rhythm. */
.labinux-auth-password,
.labinux-auth-password-main {
  display: contents;
}

.labinux-auth-password--columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 20px;
}

.labinux-auth-password--columns .labinux-auth-password-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.labinux-auth-rules {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-auth-rules ul {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-auth-rules li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.labinux-auth-rule--met { color: var(--color-success-text); }
.labinux-auth-rule--missing { color: var(--color-danger-text); }

@media (max-width: 560px) {
  .labinux-auth-password--columns {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
