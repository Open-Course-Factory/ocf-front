<!-- A field of the sign-in and account pages (board 452): the label, the
     input, then one line that says what the field expects; an error takes
     that line's place, in the same box (decision 4). A field without a hint
     has no line, unless it shows an error. -->
<template>
  <div class="labinux-field">
    <div v-if="$slots.aside" class="labinux-auth-field-head">
      <label :for="id" class="labinux-field-label">{{ label }}</label>
      <slot name="aside" />
    </div>
    <label v-else :for="id" class="labinux-field-label">{{ label }}</label>
    <div class="labinux-auth-field-control">
      <input
        :id="id"
        v-model="value"
        :type="shown ? 'text' : type"
        :autocomplete="autocomplete"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedby ?? (hasLine ? messageId : undefined)"
        :data-testid="testid"
        class="labinux-input"
        :class="{ 'labinux-auth-input--mono': mono, 'labinux-auth-input--reveal': reveal }"
      />
      <button
        v-if="reveal"
        type="button"
        class="labinux-auth-reveal"
        :aria-label="t(shown ? 'authField.hide' : 'authField.show')"
        :data-testid="`${testid}-toggle`"
        @click="shown = !shown"
      >
        <component :is="shown ? EyeOff : Eye" :size="18" aria-hidden="true" />
      </button>
    </div>
    <p
      v-if="hasLine"
      :id="messageId"
      class="labinux-field-help labinux-auth-field-line"
      :class="{ 'is-error': error }"
      :style="{ minHeight: `${hintLines * 1.5}em` }"
      :data-testid="`${testid}-message`"
    >
      <CircleAlert v-if="error" :size="16" aria-hidden="true" />{{ error || hint }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { CircleAlert, Eye, EyeOff } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

const props = withDefaults(defineProps<{
  id: string
  label: string
  testid: string
  type?: string
  autocomplete?: string
  /** What the field expects. An empty string still keeps the line's place for an error. */
  hint?: string
  error?: string
  /** Lines the hint may take, so a field beside it lines up. */
  hintLines?: number
  /** The element describing the input, when it is not the line under it (the password checklist). */
  describedby?: string
  /** An eye button that shows the password. */
  reveal?: boolean
  /** Monospace, for a code. */
  mono?: boolean
}>(), { type: 'text', autocomplete: undefined, hint: undefined, error: '', hintLines: 1, describedby: undefined })

const value = defineModel<string>({ required: true })
const shown = ref(false)
const messageId = computed(() => `${props.id}-message`)
const hasLine = computed(() => props.hint !== undefined || !!props.error)

const { t } = useTranslations({
  en: { authField: { show: 'Show the password', hide: 'Hide the password' } },
  fr: { authField: { show: 'Afficher le mot de passe', hide: 'Masquer le mot de passe' } }
})
</script>

<style scoped>
.labinux-auth-field-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
}

.labinux-auth-field-head :slotted(a) {
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.labinux-auth-field-control {
  position: relative;
}

.labinux-auth-input--reveal {
  padding-right: 48px;
}

.labinux-auth-input--mono {
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-control);
}

.labinux-auth-reveal {
  position: absolute;
  top: 2px;
  right: 2px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--color-text-muted);
}

.labinux-auth-reveal:hover {
  color: var(--color-text-primary);
}

.labinux-auth-field-line {
  display: flex;
  gap: 6px;
  margin: 0;
}

.labinux-auth-field-line svg {
  flex: none;
  margin-top: 2px;
}
</style>
