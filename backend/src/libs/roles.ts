import { prisma } from "./prisma";

export const PERMISSION_DEFINITIONS = [
  {
    key: "problems",
    label: "Инциденты",
    description: "Доступ к просмотру, созданию и управлению инцидентами",
  },
  {
    key: "statuses",
    label: "Статусы",
    description: "Доступ к просмотру и управлению статусами инцидентов",
  },
  {
    key: "users",
    label: "Участники",
    description: "Доступ к списку участников и назначению им ролей",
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
    description: "Просмотр блока статистики на странице обзора",
  },
] as const;

export type PermissionKey = (typeof PERMISSION_DEFINITIONS)[number]["key"];
export type RolePermissions = Record<PermissionKey, boolean>;

export const ADMIN_ROLE_NAME = "Администратор";
export const DEFAULT_MEMBER_ROLE_NAME = "Участник";

export const ADMIN_PERMISSIONS: RolePermissions = {
  problems: true,
  statuses: true,
  users: true,
  roles: true,
  settings: true,
  stats: true,
};

export const DEFAULT_MEMBER_PERMISSIONS: RolePermissions = {
  problems: true,
  statuses: false,
  users: false,
  roles: false,
  settings: false,
  stats: false,
};

export function normalizePermissions(raw: unknown, forceAdmin = false): RolePermissions {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const result = {} as RolePermissions;

  for (const def of PERMISSION_DEFINITIONS) {
    result[def.key] = forceAdmin ? true : Boolean(source[def.key]);
  }

  return result;
}

export function serializeRole<T extends { isSystem: boolean; permissions: unknown }>(
  role: T,
): Omit<T, "permissions"> & { permissions: RolePermissions } {
  const permissions = normalizePermissions(role.permissions, role.isSystem);
  return {
    ...role,
    permissions,
  };
}

export interface BaseRoleIds {
  adminRoleId: string;
  defaultRoleId: string;
}

let cachedBaseRoles: BaseRoleIds | null = null;
let ensureBaseRolesPromise: Promise<BaseRoleIds> | null = null;

export function invalidateBaseRolesCache() {
  cachedBaseRoles = null;
}

export async function ensureBaseRoles(): Promise<BaseRoleIds> {
  if (cachedBaseRoles) {
    return cachedBaseRoles;
  }

  if (ensureBaseRolesPromise) {
    return ensureBaseRolesPromise;
  }

  ensureBaseRolesPromise = (async () => {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340191)`;

      let adminRole = await tx.role.findFirst({
        where: { isSystem: true },
      });

      if (!adminRole) {
        adminRole = await tx.role.upsert({
          where: { name: ADMIN_ROLE_NAME },
          update: {
            isSystem: true,
            isDefault: false,
            permissions: ADMIN_PERMISSIONS,
          },
          create: {
            name: ADMIN_ROLE_NAME,
            isSystem: true,
            isDefault: false,
            permissions: ADMIN_PERMISSIONS,
          },
        });
      }

      let defaultRole = await tx.role.findFirst({
        where: { isDefault: true },
      });

      if (!defaultRole) {
        const existingMember = await tx.role.findUnique({
          where: { name: DEFAULT_MEMBER_ROLE_NAME },
        });

        if (existingMember && !existingMember.isSystem) {
          defaultRole = await tx.role.update({
            where: { id: existingMember.id },
            data: { isDefault: true },
          });
        } else {
          const fallbackName = existingMember ? `${DEFAULT_MEMBER_ROLE_NAME} (базовая)` : DEFAULT_MEMBER_ROLE_NAME;
          defaultRole = await tx.role.create({
            data: {
              name: fallbackName,
              isSystem: false,
              isDefault: true,
              permissions: DEFAULT_MEMBER_PERMISSIONS,
            },
          });
        }
      }

      return {
        adminRoleId: adminRole.id,
        defaultRoleId: defaultRole.id,
      };
    });

    cachedBaseRoles = result;
    return result;
  })();

  try {
    return await ensureBaseRolesPromise;
  } finally {
    ensureBaseRolesPromise = null;
  }
}

export interface UserAccessContext {
  isAdmin: boolean;
  role: {
    id: string;
    name: string;
    isSystem: boolean;
    isDefault: boolean;
    permissions: RolePermissions;
  } | null;
  permissions: RolePermissions;
}

export async function getUserAccessContext(userId: string): Promise<UserAccessContext> {
  const { adminRoleId, defaultRoleId } = await ensureBaseRoles();

  let user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isAdmin: true,
      roleId: true,
      role: true,
    },
  });

  if (!user) {
    return {
      isAdmin: false,
      role: null,
      permissions: normalizePermissions(null, false),
    };
  }

  // Backfill role for users created before roles were introduced
  if (!user.role) {
    const targetRoleId = user.isAdmin ? adminRoleId : defaultRoleId;
    user = await prisma.user.update({
      where: { id: user.id },
      data: { roleId: targetRoleId },
      select: {
        id: true,
        isAdmin: true,
        roleId: true,
        role: true,
      },
    });
  }

  const role = user.role;
  const isAdmin = Boolean(role?.isSystem || (!role && user.isAdmin));
  const permissions = role
    ? normalizePermissions(role.permissions, role.isSystem)
    : normalizePermissions(null, isAdmin);

  return {
    isAdmin,
    role: role ? serializeRole(role) : null,
    permissions,
  };
}
