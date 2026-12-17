import type { Role, RolePermissions } from "~/types/Role";

export function useRoles() {
  const api = useApi();
  const roles = useState<Role[]>("roles:list", () => []);

  const getRoles = async () => {
    roles.value = await api<Role[]>("/api/roles");
    return roles.value;
  };

  const createRole = async (payload: {
    name: string;
    permissions: RolePermissions;
    isDefault?: boolean;
  }) => {
    const created = await api<Role>("/api/roles", {
      method: "POST",
      body: payload,
    });
    await getRoles();
    return created;
  };

  const updateRole = async (
    id: string,
    payload: {
      name?: string;
      permissions?: RolePermissions;
      isDefault?: boolean;
    },
  ) => {
    const updated = await api<Role>(`/api/roles/${id}`, {
      method: "PATCH",
      body: payload,
    });
    await getRoles();
    return updated;
  };

  const deleteRole = async (id: string) => {
    await api(`/api/roles/${id}`, {
      method: "DELETE",
    });
    roles.value = roles.value.filter((r) => r.id !== id);
  };

  return {
    roles,
    getRoles,
    createRole,
    updateRole,
    deleteRole,
  };
}
