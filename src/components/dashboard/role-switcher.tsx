"use client";

import { Crown, UserCog, UserRound } from "lucide-react";
import { toast } from "sonner";

import type { DemoRole } from "@/types";
import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

function roleValue(role: DemoRole): string {
  return role.kind === "stylist" ? `stylist:${role.stylistId}` : role.kind;
}

export function roleLabel(role: DemoRole, stylistName?: string): string {
  switch (role.kind) {
    case "owner":
      return "Owner / Admin";
    case "manager":
      return "Salon Manager";
    case "stylist":
      return stylistName ?? "Stylist";
  }
}

/**
 * Demo-only role selector (stands in for authentication). Switching roles
 * changes which navigation, data, and actions are visible.
 */
export function RoleSwitcher() {
  const db = useDatabase();
  const { role, setRole } = useDemoRole();

  const activeStylist =
    role.kind === "stylist"
      ? db?.stylists.find((s) => s.id === role.stylistId)
      : undefined;

  const handleChange = (value: string) => {
    let next: DemoRole;
    if (value === "owner") next = { kind: "owner" };
    else if (value === "manager") next = { kind: "manager" };
    else next = { kind: "stylist", stylistId: value.replace("stylist:", "") };
    setRole(next);
    const name =
      next.kind === "stylist"
        ? db?.stylists.find((s) => s.id === next.stylistId)?.name
        : undefined;
    toast.success(`Viewing as ${roleLabel(next, name)}`, {
      description: "Demo role switched — navigation and data update instantly.",
    });
  };

  const Icon =
    role.kind === "owner" ? Crown : role.kind === "manager" ? UserCog : UserRound;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Icon className="text-rose" />
          <span className="hidden sm:inline">
            {roleLabel(role, activeStylist?.name)}
          </span>
          <span className="sm:hidden">Role</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Demo role</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={roleValue(role)}
          onValueChange={handleChange}
        >
          <DropdownMenuRadioItem value="owner">
            Owner / Administrator
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="manager">
            Salon Manager
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-muted-foreground text-xs">
            View as stylist
          </DropdownMenuLabel>
          {db?.stylists.map((stylist) => (
            <DropdownMenuRadioItem
              key={stylist.id}
              value={`stylist:${stylist.id}`}
            >
              {stylist.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
