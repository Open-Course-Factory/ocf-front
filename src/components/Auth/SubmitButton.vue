<!-- The button that sends a form of the account pages. It stays active, so a
     click can say what is missing (decision 6 of #452); while waiting it
     keeps its size, a spinner inside, and its form ignores a second click. -->
<template>
  <button
    type="submit"
    class="btn btn-primary labinux-auth-action"
    :aria-busy="busy || undefined"
    :aria-disabled="busy || undefined"
    :data-testid="testid"
  >
    <Loader2 v-if="busy" :size="18" class="ocf-spin" aria-hidden="true" />
    {{ label }}
  </button>
</template>

<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'

defineProps<{ busy: boolean; label: string; testid: string }>()
</script>
