"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, UserPlus, Users } from "lucide-react";

import { getClientStats, clientFullName } from "@/lib/clients";
import { formatKeyShort } from "@/lib/dates";
import { formatCurrency, initials } from "@/lib/utils";
import { useDatabase } from "@/hooks/use-salon";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ClientDrawer } from "@/components/clients/client-drawer";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";

type ClientSegment = "all" | "vip" | "new" | "returning";

function ClientsPageInner() {
  const db = useDatabase();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState("");
  const [segment, setSegment] = React.useState<ClientSegment>("all");
  const [stylistFilter, setStylistFilter] = React.useState("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    searchParams.get("client")
  );
  const [createOpen, setCreateOpen] = React.useState(
    searchParams.get("new") === "1"
  );

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const rows = db.clients
    .map((client) => ({
      client,
      stats: getClientStats(client, db.appointments),
    }))
    .filter(({ client, stats }) => {
      if (segment === "vip" && !client.tags.includes("VIP")) return false;
      if (segment === "new" && stats.isReturning) return false;
      if (segment === "returning" && !stats.isReturning) return false;
      if (
        stylistFilter !== "all" &&
        client.preferredStylistId !== stylistFilter
      )
        return false;
      if (search) {
        const haystack =
          `${clientFullName(client)} ${client.email} ${client.phone} ${client.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) =>
      clientFullName(a.client).localeCompare(clientFullName(b.client))
    );

  return (
    <>
      <PageHeader
        title="Clients"
        description={`${db.clients.length} guests in the book — profiles, history, and preferences.`}
        actions={
          <Button variant="rose" onClick={() => setCreateOpen(true)}>
            <UserPlus data-icon="inline-start" />
            Add client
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
            placeholder="Search name, email, phone, tag…"
            className="w-64 pl-8"
            aria-label="Search clients"
          />
        </div>
        <Select
          value={segment}
          onValueChange={(v) => setSegment(v as ClientSegment)}
        >
          <SelectTrigger size="sm" aria-label="Filter clients">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            <SelectItem value="vip">VIP</SelectItem>
            <SelectItem value="new">New (first visit)</SelectItem>
            <SelectItem value="returning">Returning</SelectItem>
          </SelectContent>
        </Select>
        <Select value={stylistFilter} onValueChange={setStylistFilter}>
          <SelectTrigger size="sm" aria-label="Filter by preferred stylist">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any preferred stylist</SelectItem>
            {db.stylists.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                Prefers {s.name.split(" ")[0]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No clients match"
          description="Adjust the search or add a new client."
          action={
            <Button variant="rose" size="sm" onClick={() => setCreateOpen(true)}>
              Add client
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="bg-card hidden rounded-xl border shadow-soft md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Preferred stylist</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                  <TableHead className="text-right">Total spend</TableHead>
                  <TableHead>Last visit</TableHead>
                  <TableHead>Tags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ client, stats }) => (
                  <TableRow
                    key={client.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(client.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(client.id);
                      }
                    }}
                  >
                    <TableCell>
                      <span className="flex items-center gap-2.5 font-medium">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-rose-soft text-rose text-xs font-semibold">
                            {initials(clientFullName(client))}
                          </AvatarFallback>
                        </Avatar>
                        {clientFullName(client)}
                        {!stats.isReturning ? (
                          <Badge variant="gold">New</Badge>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {client.email}
                    </TableCell>
                    <TableCell>
                      {client.preferredStylistId
                        ? db.stylists
                            .find((s) => s.id === client.preferredStylistId)
                            ?.name.split(" ")[0]
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {stats.totalVisits}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(stats.totalSpend)}
                    </TableCell>
                    <TableCell>
                      {stats.lastVisit ? formatKeyShort(stats.lastVisit) : "—"}
                    </TableCell>
                    <TableCell>
                      <span className="flex gap-1">
                        {client.tags.slice(0, 2).map((tag) => (
                          <Badge
                            key={tag}
                            variant={tag === "VIP" ? "rose" : "secondary"}
                          >
                            {tag}
                          </Badge>
                        ))}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map(({ client, stats }) => (
              <li key={client.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(client.id)}
                  className="bg-card focus-visible:ring-ring/50 w-full rounded-xl border p-4 text-left shadow-soft focus-visible:ring-[3px] focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{clientFullName(client)}</p>
                    {client.tags.includes("VIP") ? (
                      <Badge variant="rose">VIP</Badge>
                    ) : !stats.isReturning ? (
                      <Badge variant="gold">New</Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {stats.totalVisits} visits ·{" "}
                    {formatCurrency(stats.totalSpend)} ·{" "}
                    {stats.lastVisit
                      ? `last ${formatKeyShort(stats.lastVisit)}`
                      : "no visits yet"}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <ClientDrawer
        clientId={selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
      <ClientFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <ClientsPageInner />
    </Suspense>
  );
}
