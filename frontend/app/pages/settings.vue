<script setup lang="ts">
import { Loader2Icon, SaveIcon } from "@lucide/vue";
import { projectName } from "~/data/project";

definePageMeta({
  layout: "sidebar",
  pageTitle: "Настройки",
  permission: "settings",
});

const seoTitle = "Настройки — " + projectName;
const seoDescription = "Настройки " + projectName + " сервиса инциденты";
const { getStatuses, statuses } = useStatuses();
const { getSettings, updateSettings } = useSettings();

const [, currentSettings] = await Promise.all([getStatuses(), getSettings()]);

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
    ", dashboard, обзор, инцидентов, инциденты, решения, задачи, мониторинг, Настройки, настройки",
});

const form = reactive({
  status: currentSettings?.defaultStatusId ?? "",
});

const isSaving = ref(false);
const message = ref("");
const error = ref("");

const handleSave = async () => {
  if (isSaving.value) return;
  isSaving.value = true;
  message.value = "";
  error.value = "";

  try {
    await updateSettings({
      defaultStatusId: form.status || null,
    });
    message.value = "Настройки сохранены";
  } catch (err) {
    if (err && typeof err === "object") {
      const data = (err as { data?: { message?: string } }).data;
      error.value = data?.message || "Не удалось сохранить настройки";
    } else {
      error.value = "Не удалось сохранить настройки";
    }
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <form @submit.prevent="handleSave" class="grid gap-4 max-w-sm">
    <div class="grid gap-2">
      <UIInputLabel label="Статус по-умолчанию" />
      <select
        v-model="form.status"
        class="w-full px-3 py-2 rounded border border-border bg-secondary text-light-gray focus:outline-none focus:ring-2 focus:ring-primary"
      >
        <option value="">Без статуса</option>
        <option
          v-for="status in statuses"
          :key="status.id"
          :value="status.id"
        >
          {{ status.name }}
        </option>
      </select>
    </div>

    <p v-if="error" class="text-sm text-red">{{ error }}</p>
    <p v-if="message" class="text-sm text-green">{{ message }}</p>

    <UIButtonBase
      type="submit"
      :icon="isSaving ? Loader2Icon : SaveIcon"
      :disabled="isSaving"
      :class="cn(isSaving && '[&>svg]:animate-spin cursor-progress!')"
      variant="filled"
    >
      {{ isSaving ? "Сохранение..." : "Сохранить" }}
    </UIButtonBase>
  </form>
</template>
