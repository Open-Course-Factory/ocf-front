<!--
  The picture of a part of a lab's drawing, one per kind of device: a switch
  with a light per port, a screen with a prompt, a router with its antennas,
  a storage box with its drive bays, a firewall's wall. Drawn in SVG on one
  56×36 grid, so every part scales alike and a light never lands between two
  screen pixels differently from its neighbours. Accents take the machine's
  colour (--machine-color).
-->
<template>
  <svg class="labinux-device-art" :data-art="art" viewBox="0 0 56 36" width="56" height="36" aria-hidden="true">
    <template v-if="art === 'switch'">
      <polygon class="art-lid" points="7,9 49,9 53,13 3,13" />
      <rect class="art-shell" x="3" y="13" width="50" height="13" rx="2" />
      <rect class="art-power" x="6" y="18" width="3" height="3" />
      <rect
        v-for="(isLit, port) in lights"
        :key="port"
        class="labinux-switch-port"
        :class="{ 'is-lit': isLit }"
        :x="PORTS_FROM + port * portStep"
        y="17"
        :width="portStep - 1"
        height="5"
        rx="0.5"
      />
    </template>

    <template v-else-if="art === 'router'">
      <line class="art-antenna" x1="15" y1="15" x2="12" y2="3" />
      <line class="art-antenna" x1="41" y1="15" x2="44" y2="3" />
      <rect class="art-shell" x="5" y="15" width="46" height="14" rx="4" />
      <circle v-for="x in [13, 19, 25]" :key="x" class="art-accent" :cx="x" cy="22" r="1.6" />
      <rect v-for="x in [33, 38, 43]" :key="x" class="art-slot" :x="x" y="20" width="3" height="4" rx="0.5" />
    </template>

    <template v-else-if="art === 'storage'">
      <rect class="art-shell" x="13" y="2" width="30" height="32" rx="3" />
      <template v-for="bay in 4" :key="bay">
        <rect class="art-slot" x="16" :y="bay * 7 - 2" width="24" height="5" rx="1" />
        <circle class="art-accent" cx="36.5" :cy="bay * 7 + 0.5" r="1" />
      </template>
    </template>

    <template v-else-if="art === 'firewall'">
      <rect class="art-accent art-wall" x="6" y="7" width="44" height="23" rx="2" />
      <g class="art-mortar">
        <line x1="6" y1="14.7" x2="50" y2="14.7" />
        <line x1="6" y1="22.3" x2="50" y2="22.3" />
        <line v-for="x in [17, 28, 39]" :key="`a${x}`" :x1="x" y1="7" :x2="x" y2="14.7" />
        <line v-for="x in [11.5, 22.5, 33.5, 44.5]" :key="`b${x}`" :x1="x" y1="14.7" :x2="x" y2="22.3" />
        <line v-for="x in [17, 28, 39]" :key="`c${x}`" :x1="x" y1="22.3" :x2="x" y2="30" />
      </g>
    </template>

    <template v-else>
      <rect class="art-shell" x="11" y="3" width="34" height="24" rx="2" />
      <rect class="art-screen" x="13.5" y="5.5" width="29" height="19" rx="1" />
      <polyline class="art-prompt" points="18,11 21.5,14.5 18,18" />
      <rect class="art-accent art-cursor" x="24" y="17" width="5" height="1.5" />
      <rect class="art-shell" x="26" y="27" width="4" height="4" />
      <rect class="art-shell" x="19" y="31" width="18" height="2.5" rx="1" />
    </template>
  </svg>
</template>

<script setup lang="ts">
/*! LabDeviceArt: the switch and the screen are adapted from unlab
 * (https://github.com/gregbell/unlab). Copyright (c) 2026 Greg Bell, MIT
 * licence. The full MIT licence text: Help, "Third-party software"
 * (/help-public/account/third-party-notices). */
import { computed } from 'vue'

const props = defineProps<{
  // The kind of the part: a machine template's kind (server, client, router,
  // storage, firewall), or 'switch'. An unknown kind is drawn as a screen.
  kind: string
  // For a switch: how many ports to show, and how many of them hold a cable.
  ports?: number
  portsInUse?: number
}>()

const ARTS: Record<string, string> = { switch: 'switch', router: 'router', storage: 'storage', firewall: 'firewall' }
const art = computed(() => ARTS[props.kind] ?? 'screen')

// The ports share the switch's front from x=12 to x=51, each on a whole step.
const PORTS_FROM = 12
const PORTS_ROOM = 39
const lights = computed(() => Array.from({ length: props.ports ?? 0 }, (_, port) => port < (props.portsInUse ?? 0)))
const portStep = computed(() => Math.max(2, Math.floor(PORTS_ROOM / Math.max(1, lights.value.length))))
</script>

<style scoped>
.labinux-device-art {
  display: block;
  color: var(--machine-color, var(--color-primary));
}

.art-shell {
  fill: var(--color-gray-500);
  stroke: var(--color-border-dark);
  stroke-width: 1;
}

.art-lid {
  fill: var(--color-gray-400);
  stroke: var(--color-border-dark);
  stroke-width: 1;
}

.art-screen,
.art-slot,
.labinux-switch-port {
  fill: var(--color-bg-dark);
}

.labinux-switch-port.is-lit {
  fill: var(--color-success);
}

.art-power {
  fill: var(--color-primary);
}

.art-accent {
  fill: currentColor;
}

.art-prompt {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.art-cursor {
  opacity: 0.7;
}

.art-antenna {
  stroke: var(--color-border-dark);
  stroke-width: 2;
  stroke-linecap: round;
}

.art-wall {
  stroke: var(--color-border-dark);
  stroke-width: 1;
}

.art-mortar line {
  stroke: var(--lab-card-bg, var(--color-bg-primary));
  stroke-width: 1.4;
}
</style>
