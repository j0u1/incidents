import { auth } from "./auth";
import { getUserAccessContext, type PermissionKey, type UserAccessContext } from "./roles";

interface StatusSetter {
  status?: number | string;
}

export interface AuthGuardSuccess {
  userId: string;
  access: UserAccessContext;
}

function extractSessionAccess(user: unknown): UserAccessContext | null {
  if (!user || typeof user !== "object") return null;
  const candidate = user as Partial<UserAccessContext> & { permissions?: unknown };
  if (candidate.permissions && typeof candidate.permissions === "object") {
    return {
      isAdmin: Boolean(candidate.isAdmin),
      role: candidate.role ?? null,
      permissions: candidate.permissions as UserAccessContext["permissions"],
    };
  }
  return null;
}

export async function requireAuth(
  request: Request,
  set: StatusSetter,
): Promise<AuthGuardSuccess | { error: { message: string } }> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    set.status = 401;
    return { error: { message: "Не авторизован" } };
  }

  const access =
    extractSessionAccess(session.user) ?? (await getUserAccessContext(session.user.id));

  return {
    userId: session.user.id,
    access,
  };
}

export async function requirePermission(
  request: Request,
  set: StatusSetter,
  required: PermissionKey | PermissionKey[],
): Promise<AuthGuardSuccess | { error: { message: string } }> {
  const result = await requireAuth(request, set);
  if ("error" in result) {
    return result;
  }

  const keys = Array.isArray(required) ? required : [required];
  const allowed =
    keys.some((key) => Boolean(result.access.permissions[key])) ||
    (!result.access.role && result.access.isAdmin);

  if (!allowed) {
    set.status = 403;
    return { error: { message: "Нет доступа" } };
  }

  return result;
}
