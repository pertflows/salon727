"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ExternalLink, Menu, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import { navItemsForRole } from "@/components/dashboard/nav";
import { RoleSwitcher, roleLabel } from "@/components/dashboard/role-switcher";
import { CommandPalette } from "@/components/dashboard/command-palette";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";

export function DashboardTopbar() {
  const pathname = usePathname();
  const db = useDatabase();
  const { role } = useDemoRole();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const items = navItemsForRole(role);
  const activeStylist =
    role.kind === "stylist"
      ? db?.stylists.find((s) => s.id === role.stylistId)
      : undefined;
  const displayName = roleLabel(role, activeStylist?.name);
  const notifications = db?.notifications.slice(0, 8) ?? [];

  return (
    <header className="bg-background/85 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 backdrop-blur-md sm:px-6">
      {/* Mobile nav */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="bg-sidebar text-sidebar-foreground w-72 border-sidebar-border">
          <SheetHeader>
            <SheetTitle>
              <Logo href="/dashboard" tone="light" />
            </SheetTitle>
          </SheetHeader>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard">
            {items.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-muted hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="size-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-sidebar-border space-y-3 border-t px-5 py-4">
            <Link
              href="/"
              className="text-sidebar-muted hover:text-sidebar-foreground flex items-center gap-2 text-xs"
              onClick={() => setMobileOpen(false)}
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              View public website
            </Link>
            <Badge variant="gold" className="w-full justify-center">
              <Sparkles aria-hidden="true" />
              Demo Mode
            </Badge>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex-1">
        <CommandPalette />
      </div>

      <Badge variant="gold" className="hidden md:inline-flex">
        <Sparkles aria-hidden="true" />
        Demo Mode
      </Badge>

      {/* Notifications */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Notifications (${notifications.length})`}
            className="relative"
          >
            <Bell />
            {notifications.length > 0 ? (
              <span
                aria-hidden="true"
                className="bg-rose absolute top-1.5 right-1.5 size-2 rounded-full"
              />
            ) : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-muted-foreground text-xs">
              Mock confirmations & reminders — no real messages sent
            </p>
          </div>
          <ul className="max-h-80 divide-y overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="text-muted-foreground px-4 py-6 text-center text-sm">
                Nothing yet
              </li>
            ) : (
              notifications.map((notification) => (
                <li key={notification.id} className="space-y-1 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium capitalize">
                      {notification.type} · {notification.to}
                    </p>
                    <Badge
                      variant={notification.status === "sent" ? "sage" : "gold"}
                    >
                      {notification.status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground line-clamp-2 text-xs">
                    {notification.message}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {notification.channel.toUpperCase()} ·{" "}
                    {formatDistanceToNow(new Date(notification.at), {
                      addSuffix: true,
                    })}
                  </p>
                </li>
              ))
            )}
          </ul>
        </PopoverContent>
      </Popover>

      <RoleSwitcher />

      {/* Profile */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="focus-visible:ring-ring/50 rounded-full focus-visible:ring-[3px] focus-visible:outline-none"
            aria-label="Account menu"
          >
            <Avatar className="size-9">
              <AvatarFallback className="bg-rose-soft text-rose font-semibold">
                {activeStylist
                  ? activeStylist.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                  : "S7"}
              </AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>
            <p>{displayName}</p>
            <p className="text-muted-foreground text-xs font-normal">
              Signed in via Demo Mode
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/dashboard/settings">Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/">Public website</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
