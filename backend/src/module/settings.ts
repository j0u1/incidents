import { prisma } from "../libs/prisma";
import { requirePermission } from "../libs/requireAuth";
import Elysia, { t } from "elysia";

export const settings = new Elysia({ prefix: "/api/settings" })
  .get("/", async ({ request, set }) => {
    const guard = await requirePermission(request, set, "settings");
    if ("error" in guard) return guard.error;

    const settings = await prisma.settings.upsert({
      where: { id: "global" },
      update: {},
      create: { id: "global" },
      include: { defaultStatus: true },
    });

    return settings;
  })

  .patch(
    "/",
    async ({ body, request, set }) => {
      const guard = await requirePermission(request, set, "settings");
      if ("error" in guard) return guard.error;

      if (body.defaultStatusId !== null) {
        const statusExists = await prisma.statuses.findUnique({
          where: { id: body.defaultStatusId },
          select: { id: true },
        });
        if (!statusExists) {
          set.status = 404;
          return { message: "Статус по умолчанию не найден" };
        }
      }

      const settings = await prisma.settings.upsert({
        where: { id: "global" },
        update: { defaultStatusId: body.defaultStatusId },
        create: { id: "global", defaultStatusId: body.defaultStatusId },
        include: { defaultStatus: true },
      });
      return settings;
    },
    {
      body: t.Object({
        defaultStatusId: t.Nullable(t.String()),
      }),
    },
  );
