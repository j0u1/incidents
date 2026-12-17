<script setup lang="ts">
import { PlusIcon } from "@lucide/vue";

const openModal = ref(false);
const { hasPermission } = usePermissions();

withDefaults(
  defineProps<{
    title?: string;
  }>(),
  {
    title: "Обзор",
  },
);
</script>

<template>
  <div class="flex items-end justify-between px-5 max-h-fit mt-5">
    <h1 class="text-3xl font-medium">{{ title }}</h1>
    <UIButtonBase
      v-if="hasPermission('problems')"
      :icon="PlusIcon"
      @click="openModal = !openModal"
    >
      Добавить инцидент
    </UIButtonBase>
  </div>
  <DashboardHeadingNewInc v-if="hasPermission('problems')" v-model:openModal="openModal" />
</template>
