import Elysia, { t } from "elysia";
import { prisma } from "../libs/prisma";
import { requireAuth, requirePermission } from "../libs/requireAuth";
import {
  ADMIN_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  ensureBaseRoles,
  invalidateBaseRolesCache,
  normalizePermissions,
  serializeRole,
} from "../libs/roles";

const permissionsSchema = t.Record(t.String(), t.Boolean());

function isUniqueViolation(err: unknown): boolean {
  return Boolean(
    err && typeof err === "object" && (err as { code?: string }).code === "P2002",
  );
}

export const roles = new Elysia({ prefix: "/api/roles" })
  .get("/me", async ({ request, set }) => {
    const guard = await requireAuth(request, set);
    if ("error" in guard) return guard.error;
    return guard.access;
  })

  .get("/flags", async ({ request, set }) => {
    const guard = await requireAuth(request, set);
    if ("error" in guard) return guard.error;
    return PERMISSION_DEFINITIONS;
  })

  .get("/", async ({ request, set }) => {
    const guard = await requirePermission(request, set, ["roles", "users"]);
    if ("error" in guard) return guard.error;

    await ensureBaseRoles();

    const list = await prisma.role.findMany({
      orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    return list.map(serializeRole);
  })

  .post(
    "/",
    async ({ body, request, set }) => {
      const guard = await requirePermission(request, set, "roles");
      if ("error" in guard) return guard.error;

      const name = body.name.trim();
      if (!name || name.length > 32) {
        set.status = 400;
        return { message: "Название роли должно быть от 1 до 32 символов" };
      }

      const permissions = normalizePermissions(body.permissions, false);
      const isDefault = Boolean(body.isDefault);

      try {
        const created = await prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340191)`;

          const existing = await tx.role.findUnique({ where: { name } });
          if (existing) {
            return null;
          }

          if (isDefault) {
            await tx.role.updateMany({
              where: { isDefault: true },
              data: { isDefault: false },
            });
          }

          return tx.role.create({
            data: {
              name,
              isSystem: false,
              isDefault,
              permissions,
            },
            include: {
              _count: {
                select: { users: true },
              },
            },
          });
        });

        if (!created) {
          set.status = 409;
          return { message: "Роль с таким названием уже существует" };
        }

        if (isDefault) invalidateBaseRolesCache();
        return serializeRole(created);
      } catch (err) {
        if (isUniqueViolation(err)) {
          set.status = 409;
          return { message: "Роль с таким названием уже существует" };
        }
        throw err;
      }
    },
    {
      body: t.Object({
        name: t.String(),
        permissions: permissionsSchema,
        isDefault: t.Optional(t.Boolean()),
      }),
    },
  )

  .patch(
    "/:id",
    async ({ params, body, request, set }) => {
      const guard = await requirePermission(request, set, "roles");
      if ("error" in guard) return guard.error;

      try {
        const outcome = await prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340191)`;

          const current = await tx.role.findUnique({
            where: { id: params.id },
          });

          if (!current) {
            return { status: 404 as const, message: "Роль не найдена" };
          }

          if (current.isSystem && !guard.access.isAdmin) {
            return {
              status: 403 as const,
              message: "Только администратор может изменять системную роль",
            };
          }

          if (current.isSystem && body.isDefault === true) {
            return {
              status: 400 as const,
              message: "Системную роль администратора нельзя назначить ролью по умолчанию",
            };
          }

          if (current.isDefault && body.isDefault === false) {
            return {
              status: 400 as const,
              message:
                "Нельзя снять статус роли по умолчанию, пока не выбрана другая роль по умолчанию",
            };
          }

          const nextName = body.name !== undefined ? body.name.trim() : current.name;
          if (!nextName || nextName.length > 32) {
            return {
              status: 400 as const,
              message: "Название роли должно быть от 1 до 32 символов",
            };
          }

          if (nextName !== current.name) {
            const duplicate = await tx.role.findUnique({ where: { name: nextName } });
            if (duplicate) {
              return { status: 409 as const, message: "Роль с таким названием уже существует" };
            }
          }

          const nextPermissions = current.isSystem
            ? ADMIN_PERMISSIONS
            : body.permissions !== undefined
              ? normalizePermissions(body.permissions, false)
              : normalizePermissions(current.permissions, false);

          const nextIsDefault = current.isSystem
            ? false
            : body.isDefault !== undefined
              ? body.isDefault
              : current.isDefault;

          if (nextIsDefault && !current.isDefault) {
            await tx.role.updateMany({
              where: { isDefault: true, id: { not: current.id } },
              data: { isDefault: false },
            });
          }

          const updated = await tx.role.update({
            where: { id: current.id },
            data: {
              name: nextName,
              permissions: nextPermissions,
              isDefault: nextIsDefault,
            },
            include: {
              _count: {
                select: { users: true },
              },
            },
          });

          return { status: 200 as const, role: updated };
        });

        if (outcome.status !== 200) {
          set.status = outcome.status;
          return { message: outcome.message };
        }

        if (outcome.role.isDefault || body.isDefault !== undefined) {
          invalidateBaseRolesCache();
        }
        return serializeRole(outcome.role);
      } catch (err) {
        if (isUniqueViolation(err)) {
          set.status = 409;
          return { message: "Роль с таким названием уже существует" };
        }
        throw err;
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        permissions: t.Optional(permissionsSchema),
        isDefault: t.Optional(t.Boolean()),
      }),
    },
  )

  .delete("/:id", async ({ params, request, set }) => {
    const guard = await requirePermission(request, set, "roles");
    if ("error" in guard) return guard.error;

    await ensureBaseRoles();

    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340191)`;

      const current = await tx.role.findUnique({
        where: { id: params.id },
      });

      if (!current) {
        return { status: 404 as const, message: "Роль не найдена" };
      }

      if (current.isSystem) {
        return { status: 400 as const, message: "Системную роль администратора нельзя удалить" };
      }

      if (current.isDefault) {
        return {
          status: 400 as const,
          message: "Нельзя удалить роль по умолчанию. Назначьте другую роль по умолчанию",
        };
      }

      const defaultRole = await tx.role.findFirst({
        where: { isDefault: true, id: { not: current.id } },
        select: { id: true },
      });

      if (!defaultRole) {
        return {
          status: 400 as const,
          message: "Отсутствует роль по умолчанию для переназначения пользователей",
        };
      }

      await tx.user.updateMany({
        where: { roleId: current.id },
        data: { roleId: defaultRole.id },
      });

      await tx.role.delete({
        where: { id: current.id },
      });

      return { status: 200 as const, id: current.id };
    });

    if (outcome.status !== 200) {
      set.status = outcome.status;
      return { message: outcome.message };
    }

    return { id: outcome.id };
  });
