import { betterAuth } from "better-auth";
import { customSession } from "better-auth/plugins";
import "dotenv/config";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";
import { ensureBaseRoles, getUserAccessContext } from "./roles";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  user: {
    additionalFields: {
      isAdmin: {
        type: "boolean",
        defaultValue: false,
      },
      roleId: {
        type: "string",
        required: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const { defaultRoleId } = await ensureBaseRoles();

          return {
            data: {
              ...user,
              isAdmin: false,
              roleId: defaultRoleId,
            },
          };
        },
        after: async (user) => {
          const { adminRoleId } = await ensureBaseRoles();

          await prisma.$transaction(async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(7340192)`;

            const hasAdmin = await tx.user.findFirst({
              where: {
                OR: [{ isAdmin: true }, { role: { isSystem: true } }],
              },
              select: { id: true },
            });

            if (!hasAdmin) {
              const firstUser = await tx.user.findFirst({
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                select: { id: true },
              });

              if (firstUser?.id === user.id) {
                await tx.user.update({
                  where: { id: user.id },
                  data: {
                    isAdmin: true,
                    roleId: adminRoleId,
                  },
                });
              }
            }
          });
        },
      },
    },
  },
  plugins: [
    customSession(async ({ user, session }) => {
      const access = await getUserAccessContext(user.id);
      return {
        user: {
          ...user,
          isAdmin: access.isAdmin,
          roleId: access.role?.id ?? null,
          role: access.role,
          permissions: access.permissions,
        },
        session,
      };
    }),
  ],
  trustedOrigins: [process.env.TRUSTED_URL!],
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    },
  },
});
