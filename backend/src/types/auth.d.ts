import type { auth } from "../libs/auth";
import type { RolePermissions } from "../libs/roles";

declare module "better-auth" {
  interface Session {
    user: typeof auth.$Infer.Session.user & {
      isAdmin: boolean;
      roleId: string | null;
      role: {
        id: string;
        name: string;
        isSystem: boolean;
        isDefault: boolean;
        permissions: RolePermissions;
      } | null;
      permissions: RolePermissions;
    };
  }
}
