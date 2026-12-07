<script setup lang="ts">
import Entity from '../Entity.vue'
import { useLocalMachineRelayPoolsStore } from '../../../stores/localMachineRelayPools'

const entityStore = useLocalMachineRelayPoolsStore()
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'local-machine-relay-pools'" :entity-store="entityStore" />
  </div>
</template>
