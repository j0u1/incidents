export type PermissionKey =
  | "problems"
  | "statuses"
  | "users"
  | "roles"
  | "settings"
  | "stats";

export type RolePermissions = Record<PermissionKey, boolean>;

export interface RoleFlagMeta {
  key: PermissionKey;
  label: string;
  description: string;
}

export interface Role {
  id: string;
  name: string;
  isSystem: boolean;
  isDefault: boolean;
  permissions: RolePermissions;
  _count?: {
    users: number;
  };
}

export interface UserAccess {
  isAdmin: boolean;
  role: Role | null;
  permissions: RolePermissions;
}
