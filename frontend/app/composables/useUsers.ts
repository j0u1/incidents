import type { UserMember } from "~/types/User";

export function useUsers() {
  const api = useApi();
  const users = useState<UserMember[]>("users:list", () => []);

  const getUsers = async () => {
    users.value = await api<UserMember[]>("/api/users");
    return users.value;
  };

  const updateUserRole = async (userId: string, roleId: string) => {
    const updated = await api<UserMember>(`/api/users/${userId}/role`, {
      method: "PATCH",
      body: { roleId },
    });
    users.value = users.value.map((u) => (u.id === userId ? updated : u));
    return updated;
  };

  return {
    users,
    getUsers,
    updateUserRole,
  };
}
