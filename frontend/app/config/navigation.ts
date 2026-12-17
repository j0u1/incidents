import {
  Layout,
  Users2,
  TriangleAlert,
  type LucideIcon,
  CircleDotIcon,
  ShieldCheckIcon,
} from "@lucide/vue";
import type { PermissionKey } from "~/types/Role";

export interface NavigationItem {
  title: string;
  path: string;
  icon: LucideIcon;
  permission?: PermissionKey;
  exact?: boolean;
}

const pagesDashboardPath = "/dashboard";
export const navigation: NavigationItem[] = [
  { title: "Обзор", path: pagesDashboardPath, icon: Layout, exact: true },
  {
    title: "Инциденты",
    path: `${pagesDashboardPath}/problems`,
    icon: TriangleAlert,
    permission: "problems",
  },
  {
    title: "Участники",
    path: `${pagesDashboardPath}/users`,
    icon: Users2,
    permission: "users",
  },
  {
    title: "Статусы",
    path: `${pagesDashboardPath}/statuses`,
    icon: CircleDotIcon,
    permission: "statuses",
  },
  {
    title: "Роли",
    path: `${pagesDashboardPath}/roles`,
    icon: ShieldCheckIcon,
    permission: "roles",
  },
];
