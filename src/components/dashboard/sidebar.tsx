"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/shared/logo";
import { useDemoRole } from "@/hooks/use-demo-role";
import { navItemsForRole } from "@/components/dashboard/nav";

export function DashboardSidebar() {
  const pathname = usePathname();
  const { role } = useDemoRole();
  const items = navItemsForRole(role);

  return (
    <aside className="bg-sidebar text-sidebar-foreground fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-sidebar-border lg:flex">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" tone="light" />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
        {items.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-3 border-t border-sidebar-border px-5 py-4">
        <Link
          href="/"
          className="text-sidebar-muted hover:text-sidebar-foreground flex items-center gap-2 text-xs transition-colors"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          View public website
        </Link>
        <Badge variant="gold" className="w-full justify-center">
          <Sparkles aria-hidden="true" />
          Demo Mode — sample data
        </Badge>
      </div>
    </aside>
  );
}
