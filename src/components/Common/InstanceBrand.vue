<script setup lang="ts">
import { computed } from 'vue'
import { brandingLogoUrl, useBrandingStore } from '../../stores/branding'
import labinuxLogo from '../../assets/brand/labinux-logo.svg'
import labinuxMark from '../../assets/brand/labinux-mark.svg'
import labinuxLogoDark from '../../assets/brand/labinux-logo-dark.svg'
import labinuxMarkDark from '../../assets/brand/labinux-mark-dark.svg'

// 'full': the logo with its name (headers). 'mark': the square mark alone
// (the lab rail). An instance's own logo replaces either.
const props = withDefaults(defineProps<{ variant?: 'full' | 'mark' }>(), { variant: 'full' })

const store = useBrandingStore()
const logoUrl = computed(() => brandingLogoUrl(store.branding))
</script>

<template>
  <!-- Branding is loaded before the app mounts (main.ts), and the logo's
       intrinsic size reserves its box, so nothing shifts once it paints. -->
  <span class="instance-brand" :class="[`instance-brand--${variant}`, { 'instance-brand--own': logoUrl }]">
    <template v-if="logoUrl">
      <img
        :src="logoUrl"
        :width="store.branding.logo_width"
        :height="store.branding.logo_height"
        alt=""
        class="instance-logo"
      />
      <span v-if="variant === 'full'">{{ store.branding.name }}</span>
    </template>
    <!-- No logo of its own: the Labinux one, and its inverted version in dark
         mode. Both are in the page; the theme's data-theme attribute (set for
         "auto" too) shows one, so the toggle switches it at once. -->
    <template v-else-if="props.variant === 'full'">
      <img :src="labinuxLogo" width="127" height="32" :alt="store.branding.name" class="instance-default-logo instance-default--light" />
      <img :src="labinuxLogoDark" width="127" height="32" :alt="store.branding.name" class="instance-default-logo instance-default--dark" />
    </template>
    <template v-else>
      <img :src="labinuxMark" width="40" height="40" :alt="store.branding.name" class="instance-default-mark instance-default--light" />
      <img :src="labinuxMarkDark" width="40" height="40" :alt="store.branding.name" class="instance-default-mark instance-default--dark" />
    </template>
  </span>
</template>

<style scoped>
.instance-brand { display: inline-flex; align-items: center; gap: var(--spacing-sm, 0.5rem); }
.instance-logo { width: auto; max-width: 8rem; height: 2rem; object-fit: contain; }
.instance-brand--mark .instance-logo { max-width: 40px; height: 40px; }
.instance-default-logo { width: auto; height: 32px; }
.instance-default-mark { display: block; width: 40px; height: 40px; }
.instance-default--dark { display: none; }
[data-theme="dark"] .instance-default--light { display: none; }
[data-theme="dark"] .instance-default--dark { display: block; }
</style>
