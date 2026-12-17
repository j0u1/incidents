import { prisma } from "../libs/prisma";
import { requirePermission } from "../libs/requireAuth";
import Elysia, { t } from "elysia";

const bodyFunc = {
  body: t.Object({
    name: t.String(),
    color: t.String(),
    description: t.Optional(t.String()),
  }),
};

export const statuses = new Elysia({ prefix: "/api/statuses" })
  .post(
    "/",
    async ({ body, request, set }) => {
      const guard = await requirePermission(request, set, "statuses");
      if ("error" in guard) return guard.error;

      const status = await prisma.statuses.create({
        data: {
          name: body.name,
          color: body.color,
          description: body.description,
        },
      });
      return status;
    },
    bodyFunc,
  )

  .get("/", async ({ request, set }) => {
    const guard = await requirePermission(request, set, [
      "statuses",
      "problems",
      "stats",
      "settings",
    ]);
    if ("error" in guard) return guard.error;

    const status = await prisma.statuses.findMany();
    return status;
  })

  .get("/:id", async ({ params, request, set }) => {
    const guard = await requirePermission(request, set, [
      "statuses",
      "problems",
      "stats",
      "settings",
    ]);
    if ("error" in guard) return guard.error;

    const status = await prisma.statuses.findUnique({
      where: {
        id: params.id,
      },
    });
    if (!status) {
      set.status = 404;
      return { message: "Не найдено" };
    }
    return status;
  })

  .patch(
    "/:id",
    async ({ params, body, request, set }) => {
      const guard = await requirePermission(request, set, "statuses");
      if ("error" in guard) return guard.error;

      const status = await prisma.statuses.update({
        where: { id: params.id },
        data: body,
      });
      return status;
    },
    bodyFunc,
  )

  .delete("/:id", async ({ params, request, set }) => {
    const guard = await requirePermission(request, set, "statuses");
    if ("error" in guard) return guard.error;

    const status = await prisma.statuses.delete({
      where: { id: params.id },
    });
    return status;
  });
