import Elysia, { t } from "elysia";
import { prisma } from "../libs/prisma";
import { requirePermission } from "../libs/requireAuth";
import {
  PERMISSION_DEFINITIONS,
  ensureBaseRoles,
  normalizePermissions,
  serializeRole,
} from "../libs/roles";

const userMemberSelect = {
  id: true,
  name: true,
  email: true,
  image: true,
  isAdmin: true,
  roleId: true,
  createdAt: true,
  role: {
    select: {
      id: true,
      name: true,
      isSystem: true,
      isDefault: true,
      permissions: true,
    },
  },
  _count: {
    select: {
      ticketsCreated: true,
      ticketsAssigned: true,
    },
  },
} as const;

export const users = new Elysia({ prefix: "/api/users" })
  .get("/", async ({ request, set }) => {
    const guard = await requirePermission(request, set, "users");
    if ("error" in guard) return guard.error;

    const { adminRoleId, defaultRoleId } = await ensureBaseRoles();

    // Backfill legacy users that do not yet have a role assigned
    await prisma.$transaction([
      prisma.user.updateMany({
        where: { roleId: null, isAdmin: true },
        data: { roleId: adminRoleId },
      }),
      prisma.user.updateMany({
        where: { roleId: null, isAdmin: false },
        data: { roleId: defaultRoleId },
      }),
    ]);

    const list = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: userMemberSelect,
    });

    return list.map((user) => ({
      ...user,
      role: user.role ? serializeRole(user.role) : null,
    }));
  })

  .patch(
    "/:id/role",
    async ({ params, body, request, set }) => {
      const guard = await requirePermission(request, set, "users");
      if ("error" in guard) return guard.error;

      const callerCanManageAllRoles =
        guard.access.isAdmin || Boolean(guard.access.permissions.roles);

      const outcome = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340193)`;

        const targetUser = await tx.user.findUnique({
          where: { id: params.id },
          include: { role: true },
        });

        if (!targetUser) {
          return { status: 404 as const, message: "Пользователь не найден" };
        }

        const targetRole = await tx.role.findUnique({
          where: { id: body.roleId },
        });

        if (!targetRole) {
          return { status: 404 as const, message: "Роль не найдена" };
        }

        const currentlyAdmin = Boolean(targetUser.isAdmin || targetUser.role?.isSystem);

        // Prevent non-admin users with `users` permission from escalating privileges or demoting admins
        if (!callerCanManageAllRoles) {
          if (currentlyAdmin || targetRole.isSystem) {
            return {
              status: 403 as const,
              message: "Недостаточно прав для назначения или изменения роли администратора",
            };
          }

          const targetPermissions = normalizePermissions(targetRole.permissions, false);
          const exceedsCallerPermissions = PERMISSION_DEFINITIONS.some(
            (def) => targetPermissions[def.key] && !guard.access.permissions[def.key],
          );

          if (exceedsCallerPermissions) {
            return {
              status: 403 as const,
              message: "Нельзя назначить роль с правами, которых у вас нет",
            };
          }
        }

        if (currentlyAdmin && !targetRole.isSystem) {
          const otherAdminsCount = await tx.user.count({
            where: {
              id: { not: targetUser.id },
              OR: [{ isAdmin: true }, { role: { isSystem: true } }],
            },
          });

          if (otherAdminsCount === 0) {
            return {
              status: 400 as const,
              message: "В системе должен оставаться хотя бы один администратор",
            };
          }
        }

        const updated = await tx.user.update({
          where: { id: targetUser.id },
          data: {
            roleId: targetRole.id,
            isAdmin: targetRole.isSystem,
          },
          select: userMemberSelect,
        });

        return { status: 200 as const, user: updated };
      });

      if (outcome.status !== 200) {
        set.status = outcome.status;
        return { message: outcome.message };
      }

      return {
        ...outcome.user,
        role: outcome.user.role ? serializeRole(outcome.user.role) : null,
      };
    },
    {
      body: t.Object({
        roleId: t.String(),
      }),
    },
  );
