import type { PermissionKey, RoleFlagMeta, RolePermissions } from "~/types/Role";

export const features = {
  auth: true, // ни к чему не привязано
  register: false, // закрытие регистрации
};

export const roleFeatureFlags: RoleFlagMeta[] = [
  {
    key: "problems",
    label: "Инциденты",
    description: "Просмотр, создание, редактирование и удаление инцидентов",
  },
  {
    key: "statuses",
    label: "Статусы",
    description: "Просмотр и настройка статусов инцидентов",
  },
  {
    key: "users",
    label: "Участники",
    description: "Просмотр списка участников и назначение им ролей",
  },
  {
    key: "roles",
    label: "Роли",
    description: "Создание, настройка и удаление ролей",
  },
  {
    key: "settings",
    label: "Настройки",
    description: "Доступ к общим настройкам системы",
  },
  {
    key: "stats",
    label: "Статистика",
    description: "Отображение блока статистики на обзоре",
  },
];

export function createEmptyPermissions(defaultValue = false): RolePermissions {
  return {
    problems: defaultValue,
    statuses: defaultValue,
    users: defaultValue,
    roles: defaultValue,
    settings: defaultValue,
    stats: defaultValue,
  };
}

export function isPermissionKey(value: string): value is PermissionKey {
  return roleFeatureFlags.some((flag) => flag.key === value);
}
