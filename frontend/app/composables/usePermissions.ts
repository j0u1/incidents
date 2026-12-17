import { createEmptyPermissions } from "~/config/features";
import type { PermissionKey, Role, RolePermissions, UserAccess } from "~/types/Role";

interface SessionUserWithAccess {
  id?: string;
  isAdmin?: boolean;
  role?: Role | null;
  permissions?: Partial<RolePermissions>;
}

export function usePermissions() {
  const authClient = useAuth();
  const session = authClient.useSession();
  const api = useApi();

  const overrideAccess = useState<{ userId: string; access: UserAccess } | null>(
    "permissions:override",
    () => null,
  );

  const sessionUser = computed(
    () => (session.value.data?.user ?? null) as SessionUserWithAccess | null,
  );

  const activeOverride = computed(() => {
    const userId = sessionUser.value?.id;
    if (!userId || !overrideAccess.value) return null;
    return overrideAccess.value.userId === userId ? overrideAccess.value.access : null;
  });

  const isAdmin = computed(() => {
    if (activeOverride.value) return activeOverride.value.isAdmin;
    const user = sessionUser.value;
    return Boolean(user?.isAdmin || user?.role?.isSystem);
  });

  const currentRole = computed<Role | null>(() => {
    if (activeOverride.value) return activeOverride.value.role;
    return sessionUser.value?.role ?? null;
  });

  const permissions = computed<RolePermissions>(() => {
    if (activeOverride.value) return activeOverride.value.permissions;

    const user = sessionUser.value;
    if (!user) return createEmptyPermissions(false);

    if (user.permissions) {
      return {
        ...createEmptyPermissions(false),
        ...user.permissions,
      };
    }

    if (user.isAdmin && !user.role) {
      return createEmptyPermissions(true);
    }

    return createEmptyPermissions(false);
  });

  const hasPermission = (key?: PermissionKey) => {
    if (!key) return true;
    return Boolean(permissions.value[key]);
  };

  const refreshAccess = async () => {
    const userId = session.value.data?.user?.id;
    if (!userId) {
      overrideAccess.value = null;
      return null;
    }
    const data = await api<UserAccess>("/api/roles/me");
    overrideAccess.value = { userId, access: data };
    return data;
  };

  return {
    isAdmin,
    currentRole,
    permissions,
    hasPermission,
    refreshAccess,
  };
}
