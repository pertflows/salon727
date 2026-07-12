"use client";

import * as React from "react";
import {
  ArrowDownUp,
  DollarSign,
  History,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import type { InventoryItem } from "@/types";
import { INVENTORY_CATEGORIES } from "@/types";
import {
  inventoryValue,
  isLowStock,
  isOutOfStock,
  suggestedReorderQuantity,
} from "@/lib/inventory";
import { formatCurrency } from "@/lib/utils";
import { useDatabase } from "@/hooks/use-salon";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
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
import { MetricCard } from "@/components/dashboard/metric-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ItemFormDialog } from "@/components/inventory/item-form-dialog";
import { StockAdjustDialog } from "@/components/inventory/stock-adjust-dialog";

type StockFilter = "all" | "low" | "out";

function stockBadge(item: InventoryItem) {
  if (isOutOfStock(item)) return <Badge variant="destructive">Out of stock</Badge>;
  if (isLowStock(item)) return <Badge variant="gold">Low stock</Badge>;
  return <Badge variant="sage">In stock</Badge>;
}

export default function InventoryPage() {
  const db = useDatabase();

  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [stockFilter, setStockFilter] = React.useState<StockFilter>("all");
  const [adjusting, setAdjusting] = React.useState<InventoryItem | null>(null);
  const [editing, setEditing] = React.useState<InventoryItem | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [historyFor, setHistoryFor] = React.useState<InventoryItem | null>(null);

  if (!db) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const activeItems = db.inventoryItems.filter((i) => i.active);
  const lowStock = activeItems.filter(isLowStock);
  const outOfStock = activeItems.filter(isOutOfStock);

  const items = activeItems
    .filter((item) => {
      if (stockFilter === "low" && !isLowStock(item)) return false;
      if (stockFilter === "out" && !isOutOfStock(item)) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (
        search &&
        !`${item.name} ${item.sku} ${item.brand} ${item.vendor}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const movements = historyFor
    ? db.inventoryMovements.filter((m) => m.itemId === historyFor.id)
    : [];

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Backbar supplies and retail stock, with automatic deductions when services complete."
        actions={
          <Button variant="rose" onClick={() => setCreateOpen(true)}>
            <Plus data-icon="inline-start" />
            Add item
          </Button>
        }
      />

      {/* Overview metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active items"
          value={String(activeItems.length)}
          hint={`${db.inventoryMovements.length} movements logged`}
          icon={Package}
          tone="charcoal"
        />
        <MetricCard
          label="Inventory value"
          value={formatCurrency(inventoryValue(activeItems))}
          hint="At unit cost"
          icon={DollarSign}
          tone="sage"
        />
        <MetricCard
          label="Low stock"
          value={String(lowStock.length)}
          hint={lowStock[0] ? `Next: ${lowStock[0].name}` : "All healthy"}
          icon={TriangleAlert}
          tone="gold"
        />
        <MetricCard
          label="Out of stock"
          value={String(outOfStock.length)}
          hint={outOfStock[0]?.name ?? "Nothing missing"}
          icon={PackageX}
          tone="rose"
        />
      </div>

      {/* Low stock alert strip */}
      {lowStock.length + outOfStock.length > 0 && stockFilter === "all" ? (
        <button
          type="button"
          onClick={() => setStockFilter("low")}
          className="border-gold/40 bg-gold-soft/50 hover:bg-gold-soft mb-5 flex w-full items-center gap-2 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors"
        >
          <TriangleAlert className="text-gold size-4 shrink-0" aria-hidden="true" />
          <span>
            <span className="font-medium">
              {lowStock.length + outOfStock.length} items need reordering.
            </span>{" "}
            <span className="text-muted-foreground">
              Click to filter the list.
            </span>
          </span>
        </button>
      ) : null}

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, brand…"
            className="w-60 pl-8"
            aria-label="Search inventory"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger size="sm" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {INVENTORY_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={stockFilter}
          onValueChange={(v) => setStockFilter(v as StockFilter)}
        >
          <SelectTrigger size="sm" aria-label="Filter by stock level">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stock levels</SelectItem>
            <SelectItem value="low">Low stock</SelectItem>
            <SelectItem value="out">Out of stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No items match"
          description="Adjust the filters or add a new inventory item."
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="bg-card hidden rounded-xl border shadow-soft lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">On hand</TableHead>
                  <TableHead className="text-right">Reorder at</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Unit cost</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {item.sku} · {item.brand}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {item.quantityOnHand} {item.unit}s
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right tabular-nums">
                      {item.reorderLevel}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        {stockBadge(item)}
                        {suggestedReorderQuantity(item) > 0 &&
                        (isLowStock(item) || isOutOfStock(item)) ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-muted-foreground cursor-default text-xs">
                                order {suggestedReorderQuantity(item)}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              Suggested quantity to reach the target of{" "}
                              {item.targetStockLevel}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.unitCost, true)}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-36 truncate text-xs">
                      {item.location}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Adjust stock for ${item.name}`}
                              onClick={() => setAdjusting(item)}
                            >
                              <ArrowDownUp />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Adjust stock</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Movement history for ${item.name}`}
                              onClick={() => setHistoryFor(item)}
                            >
                              <History />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>History</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${item.name}`}
                              onClick={() => setEditing(item)}
                            >
                              <Pencil />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 lg:hidden">
            {items.map((item) => (
              <li
                key={item.id}
                className="bg-card rounded-xl border p-4 shadow-soft"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {item.sku} · {item.category}
                    </p>
                  </div>
                  {stockBadge(item)}
                </div>
                <p className="mt-2 text-sm">
                  <span className="font-medium">
                    {item.quantityOnHand} {item.unit}s
                  </span>{" "}
                  <span className="text-muted-foreground">
                    on hand · reorder at {item.reorderLevel}
                  </span>
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setAdjusting(item)}>
                    Adjust
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setHistoryFor(item)}>
                    History
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditing(item)}>
                    Edit
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <StockAdjustDialog
        item={adjusting}
        onOpenChange={(open) => !open && setAdjusting(null)}
      />
      <ItemFormDialog
        open={createOpen || editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditing(null);
          }
        }}
        item={editing ?? undefined}
      />

      {/* Movement history */}
      <Sheet
        open={historyFor !== null}
        onOpenChange={(open) => !open && setHistoryFor(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-serif text-xl">
              {historyFor?.name}
            </SheetTitle>
            <SheetDescription>
              Movement history — restocks, usage, and service deductions.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-2 px-4 pb-6">
            {movements.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                No movements recorded yet.
              </p>
            ) : (
              movements.map((movement) => (
                <div
                  key={movement.id}
                  className="flex items-start justify-between gap-3 rounded-md border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium capitalize">
                      {movement.type.replace("-", " ")}
                    </p>
                    {movement.note ? (
                      <p className="text-muted-foreground truncate text-xs">
                        {movement.note}
                      </p>
                    ) : null}
                    <p className="text-muted-foreground text-xs">
                      {formatDistanceToNow(new Date(movement.at), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <span
                    className={
                      movement.quantityChange >= 0
                        ? "text-sage shrink-0 font-semibold"
                        : "text-destructive shrink-0 font-semibold"
                    }
                  >
                    {movement.quantityChange >= 0 ? "+" : ""}
                    {movement.quantityChange}
                  </span>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
