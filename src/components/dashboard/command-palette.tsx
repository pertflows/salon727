"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  Link2,
  Search,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { useDatabase } from "@/hooks/use-salon";
import { useDemoRole } from "@/hooks/use-demo-role";
import { navItemsForRole } from "@/components/dashboard/nav";
import { clientFullName } from "@/lib/clients";
import { copyBookingLink } from "@/lib/booking-links";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const db = useDatabase();
  const { role } = useDemoRole();

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="text-muted-foreground w-full max-w-56 justify-start gap-2 sm:max-w-64"
        onClick={() => setOpen(true)}
      >
        <Search />
        <span className="flex-1 text-left">Search…</span>
        <kbd className="bg-secondary pointer-events-none hidden rounded px-1.5 py-0.5 text-[10px] font-medium sm:inline-block">
          ⌘K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search pages, clients, stylists, actions…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Quick actions">
            <CommandItem
              onSelect={() =>
                run(() => router.push("/dashboard/appointments?new=1"))
              }
            >
              <CalendarPlus />
              New appointment
            </CommandItem>
            <CommandItem
              onSelect={() => run(() => router.push("/dashboard/clients?new=1"))}
            >
              <UserPlus />
              Add client
            </CommandItem>
            <CommandItem
              onSelect={() =>
                run(() => {
                  void copyBookingLink();
                  toast.success("Salon booking link copied");
                })
              }
            >
              <Link2 />
              Copy salon booking link
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Go to">
            {navItemsForRole(role).map((item) => (
              <CommandItem
                key={item.href}
                onSelect={() => run(() => router.push(item.href))}
              >
                <item.icon />
                {item.label}
                <CommandShortcut>Page</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
          {db && db.clients.length > 0 ? (
            <>
              <CommandSeparator />
              <CommandGroup heading="Clients">
                {db.clients.slice(0, 30).map((client) => (
                  <CommandItem
                    key={client.id}
                    value={`client ${clientFullName(client)}`}
                    onSelect={() =>
                      run(() =>
                        router.push(`/dashboard/clients?client=${client.id}`)
                      )
                    }
                  >
                    {clientFullName(client)}
                    <CommandShortcut>Client</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading="Stylists">
                {db.stylists.map((stylist) => (
                  <CommandItem
                    key={stylist.id}
                    value={`stylist ${stylist.name}`}
                    onSelect={() =>
                      run(() =>
                        router.push(`/dashboard/stylists?stylist=${stylist.id}`)
                      )
                    }
                  >
                    {stylist.name}
                    <CommandShortcut>Stylist</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}
