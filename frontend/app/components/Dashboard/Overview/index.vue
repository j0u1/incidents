<script setup lang="ts">
const isGrid = ref(false);
const { hasPermission } = usePermissions();
</script>

<template>
  <DashboardOverviewHead v-model:isGrid="isGrid" />
  <div class="flex flex-col xl:flex-row duration-300 transition-all gap-6">
    <DashboardProblems v-model:isGrid="isGrid" isShort v-if="hasPermission('problems')" />
    <DashboardOverviewStats v-if="hasPermission('stats')" />
  </div>
</template>
