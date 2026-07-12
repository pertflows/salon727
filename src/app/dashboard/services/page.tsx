"use client";

import * as React from "react";
import { Archive, ArchiveRestore, Copy, Pencil, Plus, Scissors, Search } from "lucide-react";
import { toast } from "sonner";

import type { Service } from "@/types";
import { SERVICE_CATEGORIES } from "@/types";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ServiceFormDialog } from "@/components/services/service-form-dialog";

export default function ServicesAdminPage() {
  const db = useDatabase();
  const provider = useDataProvider();

  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [showArchived, setShowArchived] = React.useState(false);
  const [editing, setEditing] = React.useState<Service | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [archiving, setArchiving] = React.useState<Service | null>(null);

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const services = db.services
    .filter((service) => {
      if (!showArchived && !service.active) return false;
      if (categoryFilter !== "all" && service.category !== categoryFilter)
        return false;
      if (
        search &&
        !`${service.name} ${service.description}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) =>
      a.category === b.category
        ? a.name.localeCompare(b.name)
        : a.category.localeCompare(b.category)
    );

  const stylistNames = (service: Service) =>
    db.stylists
      .filter((s) => service.assignedStylistIds.includes(s.id))
      .map((s) => s.name.split(" ")[0])
      .join(", ");

  return (
    <>
      <PageHeader
        title="Services"
        description="Menu, pricing, durations, and stylist assignments — all feeding the booking engine."
        actions={
          <Button variant="rose" onClick={() => setCreateOpen(true)}>
            <Plus data-icon="inline-start" />
            Add service
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services…"
            className="w-56 pl-8"
            aria-label="Search services"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger size="sm" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {SERVICE_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="text-muted-foreground ml-2 flex items-center gap-2 text-sm">
          <Switch checked={showArchived} onCheckedChange={setShowArchived} />
          Show archived
        </label>
      </div>

      {services.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No services found"
          description="Adjust the filters or add a new service to the menu."
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="bg-card hidden rounded-xl border shadow-soft md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Buffer</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>Stylists</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell>
                      <p className="font-medium">{service.name}</p>
                      <p className="text-muted-foreground max-w-64 truncate text-xs">
                        {service.description}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{service.category}</Badge>
                    </TableCell>
                    <TableCell>{formatDuration(service.durationMin)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {service.bufferMin > 0 ? `${service.bufferMin}m` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {service.priceType === "starting-at" ? "from " : ""}
                      {service.price === 0
                        ? "Free"
                        : formatCurrency(service.price)}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-44 truncate text-xs">
                      {stylistNames(service) || "None"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={service.active ? "sage" : "muted"}>
                        {service.active ? "Active" : "Archived"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${service.name}`}
                              onClick={() => setEditing(service)}
                            >
                              <Pencil />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Duplicate ${service.name}`}
                              onClick={async () => {
                                await provider.duplicateService(service.id);
                                toast.success("Service duplicated", {
                                  description:
                                    "The copy starts archived so you can adjust it first.",
                                });
                                setShowArchived(true);
                              }}
                            >
                              <Copy />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Duplicate</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={
                                service.active
                                  ? `Archive ${service.name}`
                                  : `Restore ${service.name}`
                              }
                              onClick={async () => {
                                if (service.active) {
                                  setArchiving(service);
                                } else {
                                  await provider.setServiceActive(
                                    service.id,
                                    true
                                  );
                                  toast.success("Service restored");
                                }
                              }}
                            >
                              {service.active ? <Archive /> : <ArchiveRestore />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {service.active ? "Archive" : "Restore"}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {services.map((service) => (
              <li
                key={service.id}
                className="bg-card rounded-xl border p-4 shadow-soft"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{service.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {formatDuration(service.durationMin)} ·{" "}
                      {service.priceType === "starting-at" ? "from " : ""}
                      {service.price === 0
                        ? "Free"
                        : formatCurrency(service.price)}
                    </p>
                  </div>
                  <Badge variant={service.active ? "sage" : "muted"}>
                    {service.active ? "Active" : "Archived"}
                  </Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(service)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await provider.duplicateService(service.id);
                      toast.success("Service duplicated");
                      setShowArchived(true);
                    }}
                  >
                    Duplicate
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <ServiceFormDialog
        open={createOpen || editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditing(null);
          }
        }}
        service={editing ?? undefined}
      />

      <ConfirmDialog
        open={archiving !== null}
        onOpenChange={(open) => !open && setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        description="Archived services disappear from online booking and staff scheduling. Existing appointments are unaffected, and you can restore it anytime."
        confirmLabel="Archive service"
        destructive
        onConfirm={async () => {
          if (archiving) {
            await provider.setServiceActive(archiving.id, false);
            toast.success("Service archived");
          }
        }}
      />
    </>
  );
}
