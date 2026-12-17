<script setup lang="ts">
import { navigation } from "~/config/navigation";
import { LogOutIcon } from "@lucide/vue";
import { NuxtLink } from "#components";

const { signOut } = useAuth();
const { hasPermission } = usePermissions();

const visibleNavigation = computed(() =>
  navigation.filter((item) => hasPermission(item.permission)),
);

const props = withDefaults(
  defineProps<{
    dropDown?: boolean;
    muted?: boolean;
    noText?: boolean;
    position?: "left" | "center" | "right";
  }>(),
  {
    dropDown: false,
    muted: false,
    noText: false,
  },
);
</script>

<template>
  <UIButtonBase
    variant="filled"
    :as="NuxtLink"
    :position="props.position || 'left'"
    v-for="page in visibleNavigation"
    :key="page.path"
    :href="page.path"
    :icon="page.icon"
    :page="page"
    :muted="props?.muted"
    :class="position === 'center' && 'w-full'"
  >
    <span
      class="duration-300 transition-all origin-left"
      :class="noText ? '-ml-2 opacity-0 w-0' : 'opacity-100 w-fit'"
    >
      {{ page.title }}
    </span>
  </UIButtonBase>
  <template v-if="props.dropDown">
    <hr class="border-border w-full" />
    <UIButtonBase variant="filled" position="left" @click="signOut" :icon="LogOutIcon" color="red">
      Выйти
    </UIButtonBase>
  </template>
</template>
