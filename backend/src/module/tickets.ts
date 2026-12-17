import Elysia, { t } from "elysia";
import { prisma } from "../libs/prisma";
import { requirePermission } from "../libs/requireAuth";

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
  image: true,
  isAdmin: true,
};

export const tickets = new Elysia({ prefix: "/api/tickets" })
  .post(
    "/",
    async ({ body, request, set }) => {
      const guard = await requirePermission(request, set, "problems");
      if ("error" in guard) return guard.error;

      const ticket = await prisma.tickets.create({
        data: {
          title: body.title,
          description: body.description,
          date: new Date(),
          createdById: guard.userId,
          statusId:
            body.statusId ??
            (await prisma.settings.findUnique({ where: { id: "global" } }))?.defaultStatusId,
        },
      });

      return ticket;
    },
    {
      body: t.Object({
        title: t.String(),
        description: t.Optional(t.String()),
        statusId: t.Optional(t.String()),
      }),
    },
  )

  .get("/", async ({ request, set }) => {
    const guard = await requirePermission(request, set, "problems");
    if ("error" in guard) return guard.error;

    const tickets = await prisma.tickets.findMany({
      include: {
        status: true,
        category: true,
        createdBy: { select: userSummarySelect },
        assigmentTo: { select: userSummarySelect },
      },
    });
    return tickets;
  })

  .get("/:id", async ({ params, request, set }) => {
    const guard = await requirePermission(request, set, "problems");
    if ("error" in guard) return guard.error;

    const ticket = await prisma.tickets.findUnique({
      where: { id: params.id },
      include: {
        status: true,
        category: true,
        createdBy: { select: userSummarySelect },
        assigmentTo: { select: userSummarySelect },
      },
    });
    return ticket;
  })

  .patch(
    "/:id",
    async ({ params, body, request, set }) => {
      const guard = await requirePermission(request, set, "problems");
      if ("error" in guard) return guard.error;

      const ticket = await prisma.tickets.update({
        where: { id: params.id },
        data: {
          title: body.title,
          description: body.description,
          ...(body.statusId && {
            status: { connect: { id: body.statusId } },
          }),
        },
        include: {
          status: true,
          category: true,
          createdBy: { select: { id: true, name: true, email: true, image: true } },
        },
      });

      return ticket;
    },
    {
      body: t.Object({
        title: t.Optional(t.String()),
        description: t.Optional(t.String()),
        statusId: t.Optional(t.String()),
      }),
    },
  )

  .delete("/:id", async ({ params, request, set }) => {
    const guard = await requirePermission(request, set, "problems");
    if ("error" in guard) return guard.error;

    const ticket = await prisma.tickets.delete({
      where: { id: params.id },
    });
    return ticket;
  });
