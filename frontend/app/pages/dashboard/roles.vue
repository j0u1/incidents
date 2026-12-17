<script setup lang="ts">
import {
  Loader2Icon,
  PenIcon,
  PlusIcon,
  SaveIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "@lucide/vue";
import { createEmptyPermissions, roleFeatureFlags } from "~/config/features";
import { projectName } from "~/data/project";
import type { Role, RolePermissions } from "~/types/Role";

definePageMeta({
  layout: "sidebar",
  pageTitle: "Роли",
  permission: "roles",
});

const seoTitle = "Роли — " + projectName;
useSeoMeta({
  title: seoTitle,
  robots: "noindex, nofollow, noarchive",
});

const { roles, getRoles, createRole, updateRole, deleteRole } = useRoles();
const { isAdmin, hasPermission, refreshAccess } = usePermissions();

await getRoles();

const isSending = ref(false);
const openModal = ref(false);
const error = ref("");
const pageError = ref("");
const isEditing = ref(false);
const editingId = ref("");
const editingIsSystem = ref(false);
const editingIsDefault = ref(false);

const form = reactive<{
  name: string;
  isDefault: boolean;
  permissions: RolePermissions;
}>({
  name: "",
  isDefault: false,
  permissions: createEmptyPermissions(false),
});

const resetForm = () => {
  form.name = "";
  form.isDefault = false;
  form.permissions = createEmptyPermissions(false);
  error.value = "";
};

const openCreate = () => {
  isEditing.value = false;
  editingId.value = "";
  editingIsSystem.value = false;
  editingIsDefault.value = false;
  pageError.value = "";
  resetForm();
  openModal.value = true;
};

const openEdit = (role: Role) => {
  if (role.isSystem && !isAdmin.value) {
    pageError.value = "Только администратор может редактировать системную роль";
    return;
  }
  isEditing.value = true;
  editingId.value = role.id;
  editingIsSystem.value = role.isSystem;
  editingIsDefault.value = role.isDefault;
  form.name = role.name;
  form.isDefault = role.isDefault;
  form.permissions = role.isSystem
    ? createEmptyPermissions(true)
    : {
        ...createEmptyPermissions(false),
        ...role.permissions,
      };
  error.value = "";
  pageError.value = "";
  openModal.value = true;
};

const extractErrorMessage = (err: unknown, fallback: string) => {
  if (err && typeof err === "object") {
    const data = (err as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
};

const syncAccessAfterMutation = async () => {
  await refreshAccess();
  if (!hasPermission("roles")) {
    await navigateTo("/dashboard");
  }
};

const handleSubmit = async () => {
  if (isSending.value) return;

  const trimmedName = form.name.trim();
  if (!trimmedName) {
    error.value = "Пожалуйста, укажите название роли";
    return;
  }
  if (trimmedName.length > 32) {
    error.value = "Название роли не должно превышать 32 символа";
    return;
  }

  isSending.value = true;
  error.value = "";

  try {
    if (isEditing.value) {
      await updateRole(editingId.value, {
        name: trimmedName,
        ...(editingIsSystem.value
          ? {}
          : {
              permissions: { ...form.permissions },
              isDefault: form.isDefault,
            }),
      });
    } else {
      await createRole({
        name: trimmedName,
        permissions: { ...form.permissions },
        isDefault: form.isDefault,
      });
    }
    openModal.value = false;
    await syncAccessAfterMutation();
  } catch (err) {
    error.value = extractErrorMessage(err, "Не удалось сохранить роль");
  } finally {
    isSending.value = false;
  }
};

const handleDelete = async (id: string) => {
  if (isSending.value) return;

  isSending.value = true;
  error.value = "";
  pageError.value = "";

  try {
    await deleteRole(id);
    openModal.value = false;
    await syncAccessAfterMutation();
  } catch (err) {
    const msg = extractErrorMessage(err, "Не удалось удалить роль");
    if (openModal.value) {
      error.value = msg;
    } else {
      pageError.value = msg;
    }
  } finally {
    isSending.value = false;
  }
};

const countEnabledFlags = (permissions: RolePermissions) =>
  roleFeatureFlags.filter((flag) => permissions[flag.key]).length;
</script>

<template>
  <p v-if="pageError" class="text-sm text-red">
    {{ pageError }}
  </p>

  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
    <div
      v-for="role in roles"
      :key="role.id"
      @click="openEdit(role)"
      class="group relative flex flex-col gap-3 p-4 rounded-lg bg-secondary border border-border text-light-gray cursor-pointer hover:border-primary transition-all duration-300"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <ShieldCheckIcon class="size-4.5 text-primary shrink-0" />
          <span class="font-medium text-text truncate">{{ role.name }}</span>
        </div>

        <div
          class="flex items-center gap-2 opacity-0 group-hover:opacity-100 duration-300 transition-all text-light-gray shrink-0"
        >
          <PenIcon
            v-if="!role.isSystem || isAdmin"
            class="size-4.5 hover:text-primary"
            @click.stop="openEdit(role)"
          />
          <TrashIcon
            v-if="!role.isSystem && !role.isDefault"
            class="size-4.5 hover:text-red"
            @click.stop="handleDelete(role.id)"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span
          v-if="role.isSystem"
          class="px-2 py-0.5 rounded-md border border-primary/40 text-primary bg-primary/10"
        >
          Администратор
        </span>
        <span
          v-if="role.isDefault"
          class="px-2 py-0.5 rounded-md border border-green/40 text-green bg-green/10"
        >
          По умолчанию
        </span>
        <span class="text-gray">
          Прав: {{ countEnabledFlags(role.permissions) }} из {{ roleFeatureFlags.length }}
        </span>
        <span v-if="role._count" class="text-gray">
          · Участников: {{ role._count.users }}
        </span>
      </div>
    </div>

    <UIButtonBase
      @click.prevent="openCreate"
      :icon="PlusIcon"
      position="left"
      type="button"
      class="min-h-20"
    >
      Создать роль
    </UIButtonBase>
  </div>

  <UIModal
    v-model:openModal="openModal"
    :title="isEditing ? 'Редактировать роль' : 'Новая роль'"
    maxWidth="max-w-md"
  >
    <form @submit.prevent="handleSubmit" class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <UIInputLabel label="Название роли" required />
        <input
          v-model="form.name"
          type="text"
          maxlength="32"
          placeholder="Например, «Модератор»"
          class="w-full px-3 py-2 rounded border border-border bg-transparent text-light-gray focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div class="flex flex-col gap-2">
        <UIInputLabel label="Права роли (флаги)" />
        <p v-if="editingIsSystem" class="text-xs text-gray">
          Системная роль администратора всегда имеет полный доступ ко всем разделам.
        </p>
        <div class="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
          <label
            v-for="flag in roleFeatureFlags"
            :key="flag.key"
            class="flex items-start gap-3 p-2.5 rounded-lg border border-border bg-bg transition-colors"
            :class="
              editingIsSystem
                ? 'opacity-70 cursor-not-allowed'
                : 'cursor-pointer hover:border-primary/60'
            "
          >
            <input
              type="checkbox"
              v-model="form.permissions[flag.key]"
              :disabled="editingIsSystem"
              class="mt-0.5 size-4 rounded border-border accent-primary cursor-pointer disabled:cursor-not-allowed"
            />
            <div class="flex flex-col gap-0.5">
              <span class="text-sm font-medium text-text">{{ flag.label }}</span>
              <span class="text-xs text-gray">{{ flag.description }}</span>
            </div>
          </label>
        </div>
      </div>

      <label
        v-if="!editingIsSystem"
        class="flex items-center gap-2.5 text-sm text-light-gray select-none"
        :class="editingIsDefault ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'"
      >
        <input
          type="checkbox"
          v-model="form.isDefault"
          :disabled="editingIsDefault"
          class="size-4 rounded border-border accent-primary cursor-pointer disabled:cursor-not-allowed"
        />
        <span>Назначать по умолчанию новым пользователям</span>
      </label>

      <p v-if="error" class="text-sm text-red">
        {{ error }}
      </p>

      <div class="flex gap-2 w-full">
        <UIButtonBase
          type="submit"
          :icon="isSending ? Loader2Icon : isEditing ? SaveIcon : PlusIcon"
          class="w-full"
          :disabled="isSending"
          :class="cn(isSending && '[&>svg]:animate-spin cursor-progress!')"
        >
          {{ isEditing ? "Сохранить" : !isSending ? "Создать" : "Создание роли..." }}
        </UIButtonBase>
        <UIButtonBase
          v-if="isEditing && !editingIsSystem && !editingIsDefault"
          type="button"
          @click.stop="handleDelete(editingId)"
          :icon="TrashIcon"
          :disabled="isSending"
          class="w-full"
        >
          Удалить
        </UIButtonBase>
      </div>
    </form>
  </UIModal>
</template>
