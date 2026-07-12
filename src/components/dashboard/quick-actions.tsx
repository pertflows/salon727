"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarPlus,
  CalendarX,
  Link2,
  Package,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { useDatabase } from "@/hooks/use-salon";
import { copyBookingLink } from "@/lib/booking-links";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { BlockTimeDialog } from "@/components/dashboard/block-time-dialog";

export function QuickActions({ stylistId }: { stylistId?: string }) {
  const db = useDatabase();
  const [appointmentOpen, setAppointmentOpen] = React.useState(false);
  const [clientOpen, setClientOpen] = React.useState(false);
  const [blockOpen, setBlockOpen] = React.useState(false);

  const copySalonLink = async () => {
    await copyBookingLink();
    toast.success("Salon booking link copied", {
      description: "Share it anywhere — clients can book in under a minute.",
    });
  };

  const copyStylistLink = async (slug: string, name: string) => {
    await copyBookingLink(slug);
    toast.success(`${name.split(" ")[0]}'s booking link copied`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-lg">Quick actions</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="justify-start"
          onClick={() => setAppointmentOpen(true)}
        >
          <CalendarPlus className="text-rose" />
          New appointment
        </Button>
        <Button
          variant="outline"
          className="justify-start"
          onClick={() => setClientOpen(true)}
        >
          <UserPlus className="text-rose" />
          Add client
        </Button>
        <Button variant="outline" className="justify-start" asChild>
          <Link href="/dashboard/inventory">
            <Package className="text-rose" />
            Adjust inventory
          </Link>
        </Button>
        <Button
          variant="outline"
          className="justify-start"
          onClick={copySalonLink}
        >
          <Link2 className="text-rose" />
          Copy salon link
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="justify-start">
              <Link2 className="text-rose" />
              Copy stylist link
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Personal booking links</DropdownMenuLabel>
            {db?.stylists.map((stylist) => (
              <DropdownMenuItem
                key={stylist.id}
                onSelect={() => void copyStylistLink(stylist.slug, stylist.name)}
              >
                {stylist.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="outline"
          className="justify-start"
          onClick={() => setBlockOpen(true)}
        >
          <CalendarX className="text-rose" />
          Block time
        </Button>
      </CardContent>

      <AppointmentFormDialog
        open={appointmentOpen}
        onOpenChange={setAppointmentOpen}
        prefill={stylistId ? { stylistId } : undefined}
      />
      <ClientFormDialog open={clientOpen} onOpenChange={setClientOpen} />
      <BlockTimeDialog
        open={blockOpen}
        onOpenChange={setBlockOpen}
        defaultStylistId={stylistId}
      />
    </Card>
  );
}
