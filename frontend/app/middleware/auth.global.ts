import { defineNuxtRouteMiddleware } from "nuxt/app";
import type { PermissionKey, RolePermissions } from "~/types/Role";

const PUBLIC_ROUTES = ["/"];
const AUTH_ROUTES = ["/login", "/register"];

export default defineNuxtRouteMiddleware(async (to) => {
  const authClient = useAuth();
  const session = await authClient.getSession();

  if (!session.data && !PUBLIC_ROUTES.includes(to.path) && !AUTH_ROUTES.includes(to.path)) {
    return navigateTo("/");
  }

  if (session.data && AUTH_ROUTES.includes(to.path)) {
    return navigateTo("/dashboard");
  }

  const requiredPermission = to.meta.permission as PermissionKey | undefined;
  if (session.data && requiredPermission) {
    const user = session.data.user as {
      isAdmin?: boolean;
      role?: { isSystem?: boolean } | null;
      permissions?: Partial<RolePermissions>;
    };

    const allowed =
      user.permissions !== undefined
        ? Boolean(user.permissions[requiredPermission])
        : Boolean(user.isAdmin || user.role?.isSystem);

    if (!allowed) {
      return navigateTo("/dashboard");
    }
  }
});
