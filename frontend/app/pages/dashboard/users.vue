<script lang="ts" setup>
import { ShieldCheckIcon } from "@lucide/vue";
import { roleFeatureFlags } from "~/config/features";
import { padding } from "~/data/dynamicStyles";
import { projectName } from "~/data/project";
import type { Role } from "~/types/Role";

definePageMeta({
  layout: "sidebar",
  pageTitle: "Участники",
  permission: "users",
});

const seoTitle = "Участники — " + projectName;
const seoDescription =
  "Раздел " +
  projectName +
  " с участниками команды, ролями и статистикой по инцидентам.";

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogType: "website",
  ogSiteName: projectName,
  ogLocale: "ru_RU",
  twitterCard: "summary",
  twitterTitle: seoTitle,
  twitterDescription: seoDescription,
  robots: "noindex, nofollow, noarchive",
  keywords:
    projectName +
    ", участники, команда, сотрудники, пользователи, роли, ответственность, загрузка, dashboard, team",
});

useHead({
  htmlAttrs: {
    lang: "ru",
  },
  meta: [{ name: "theme-color", content: "#101012" }],
});

const authClient = useAuth();
const session = authClient.useSession();
const { isAdmin, permissions, hasPermission, refreshAccess } = usePermissions();
const { users, getUsers, updateUserRole } = useUsers();
const { roles, getRoles } = useRoles();

await Promise.all([getUsers(), getRoles()]);

const updatingUserId = ref<string | null>(null);
const errorMessage = ref("");

const canManageAllRoles = computed(() => isAdmin.value || hasPermission("roles"));

const canAssignRole = (role: Role) => {
  if (canManageAllRoles.value) return true;
  if (role.isSystem) return false;
  return !roleFeatureFlags.some(
    (flag) => role.permissions[flag.key] && !permissions.value[flag.key],
  );
};

const handleRoleChange = async (userId: string, event: Event) => {
  const select = event.target as HTMLSelectElement;
  const roleId = select.value;
  if (!roleId) return;

  updatingUserId.value = userId;
  errorMessage.value = "";

  try {
    await updateUserRole(userId, roleId);
    if (session.value.data?.user?.id === userId) {
      await refreshAccess();
      if (!hasPermission("users")) {
        await navigateTo("/dashboard");
      }
    }
  } catch (err) {
    const fallback = "Не удалось изменить роль пользователя";
    if (err && typeof err === "object") {
      const data = (err as { data?: { message?: string } }).data;
      errorMessage.value = data?.message || fallback;
    } else {
      errorMessage.value = fallback;
    }
    try {
      await getUsers();
    } catch {
      // ignore secondary refresh error if access was revoked
    }
  } finally {
    updatingUserId.value = null;
  }
};

const getInitial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <p v-if="errorMessage" class="text-sm text-red">
      {{ errorMessage }}
    </p>

    <div
      v-if="users.length === 0"
      class="flex items-center justify-center text-gray border border-border p-4 py-14 rounded-lg"
    >
      Пользователей пока нет
    </div>

    <div
      v-for="user in users"
      :key="user.id"
      class="border rounded-lg border-border w-full flex flex-col lg:flex-row justify-between gap-4 bg-bg"
      :class="padding"
    >
      <div class="flex gap-4 items-center">
        <UIAvatar v-if="user.image" :src="user.image" class="size-14 shrink-0" />
        <div
          v-else
          class="select-none bg-primary size-14 text-black font-medium text-xl flex items-center justify-center rounded-full shrink-0"
        >
          {{ getInitial(user.name) }}
        </div>

        <div class="flex flex-col gap-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2.5">
            <h3 class="text-light-gray font-medium truncate">{{ user.name }}</h3>
            <span
              v-if="session.data?.user?.id === user.id"
              class="text-xs px-2 py-0.5 rounded-md border border-primary/40 text-primary bg-primary/10"
            >
              Вы
            </span>
            <span
              v-if="user.role"
              class="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border border-border text-light-gray bg-secondary"
            >
              <ShieldCheckIcon class="size-3.5 text-primary" />
              {{ user.role.name }}
            </span>
          </div>

          <NuxtLink
            class="text-primary hover:brightness-110 duration-300 transition-all text-sm truncate"
            :to="`mailto:${user.email}`"
          >
            {{ user.email }}
          </NuxtLink>

          <p class="text-xs text-gray">
            В команде с: {{ new Date(user.createdAt).toLocaleDateString("ru-RU") }}
          </p>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <label :for="`role-select-${user.id}`" class="text-xs text-gray whitespace-nowrap">
            Роль:
          </label>
          <select
            :id="`role-select-${user.id}`"
            :value="user.roleId ?? ''"
            :disabled="
              updatingUserId === user.id ||
              (!canManageAllRoles && Boolean(user.isAdmin || user.role?.isSystem))
            "
            @change="handleRoleChange(user.id, $event)"
            class="px-3 py-1.5 rounded-lg border border-border bg-secondary text-sm text-light-gray focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
          >
            <option value="" disabled>Выберите роль</option>
            <option
              v-for="role in roles"
              :key="role.id"
              :value="role.id"
              :disabled="!canAssignRole(role)"
            >
              {{ role.name }}
            </option>
          </select>
        </div>

        <div v-if="user._count" class="flex gap-2.5">
          <div class="flex flex-col items-center border border-border rounded-md w-fit px-2 py-1 min-w-20">
            <span class="text-light-gray text-lg">{{ user._count.ticketsCreated }}</span>
            <span class="text-xs text-gray -mt-1">Создано</span>
          </div>
          <div class="flex flex-col items-center border border-border rounded-md w-fit px-2 py-1 min-w-20">
            <span class="text-light-gray text-lg">{{ user._count.ticketsAssigned }}</span>
            <span class="text-xs text-gray -mt-1">Назначено</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
