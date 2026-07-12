import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Package,
  Scissors,
  Settings,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { DemoRole } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles allowed to see this item. */
  roles: Array<DemoRole["kind"]>;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["owner", "manager", "stylist"] },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays, roles: ["owner", "manager", "stylist"] },
  { href: "/dashboard/appointments", label: "Appointments", icon: ClipboardList, roles: ["owner", "manager", "stylist"] },
  { href: "/dashboard/clients", label: "Clients", icon: Users, roles: ["owner", "manager", "stylist"] },
  { href: "/dashboard/stylists", label: "Stylists", icon: UsersRound, roles: ["owner", "manager"] },
  { href: "/dashboard/services", label: "Services", icon: Scissors, roles: ["owner", "manager"] },
  { href: "/dashboard/inventory", label: "Inventory", icon: Package, roles: ["owner", "manager"] },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3, roles: ["owner", "manager"] },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["owner"] },
];

export function navItemsForRole(role: DemoRole): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role.kind));
}
