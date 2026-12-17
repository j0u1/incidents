import type { Role } from "./Role";

export interface UserMember {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isAdmin: boolean;
  roleId: string | null;
  createdAt: string;
  role: Role | null;
  _count?: {
    ticketsCreated: number;
    ticketsAssigned: number;
  };
}
