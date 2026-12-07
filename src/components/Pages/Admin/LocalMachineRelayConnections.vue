<script setup lang="ts">
import Entity from '../Entity.vue'
import { useLocalMachineRelayConnectionsStore } from '../../../stores/localMachineRelayConnections'

const entityStore = useLocalMachineRelayConnectionsStore()
</script>

<template>
  <div class="wrapper">
    <Entity :entity-name="'local-machine-relay-connections'" :entity-store="entityStore" />
  </div>
</template>
