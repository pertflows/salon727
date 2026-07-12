"use client";

import * as React from "react";
import { toast } from "sonner";

import type { InventoryCategory, InventoryItem } from "@/types";
import { INVENTORY_CATEGORIES } from "@/types";
import { useDataProvider } from "@/hooks/use-salon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Draft {
  name: string;
  sku: string;
  category: InventoryCategory;
  brand: string;
  vendor: string;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  targetStockLevel: number;
  unitCost: number;
  retailPrice: string;
  location: string;
}

const EMPTY: Draft = {
  name: "",
  sku: "",
  category: "Styling Products",
  brand: "",
  vendor: "",
  unit: "bottle",
  quantityOnHand: 0,
  reorderLevel: 2,
  targetStockLevel: 6,
  unitCost: 10,
  retailPrice: "",
  location: "",
};

export function ItemFormDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: InventoryItem;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ItemFormDialogBody
          key={item?.id ?? "new"}
          onOpenChange={onOpenChange}
          item={item}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each open so the draft initializer resets the form. */
function ItemFormDialogBody({
  onOpenChange,
  item,
}: {
  onOpenChange: (open: boolean) => void;
  item?: InventoryItem;
}) {
  const provider = useDataProvider();
  const [draft, setDraft] = React.useState<Draft>(() =>
    item
      ? {
          name: item.name,
          sku: item.sku,
          category: item.category,
          brand: item.brand,
          vendor: item.vendor,
          unit: item.unit,
          quantityOnHand: item.quantityOnHand,
          reorderLevel: item.reorderLevel,
          targetStockLevel: item.targetStockLevel,
          unitCost: item.unitCost,
          retailPrice: item.retailPrice ? String(item.retailPrice) : "",
          location: item.location,
        }
      : EMPTY
  );

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const handleSave = async () => {
    if (!draft.name.trim() || !draft.sku.trim()) {
      toast.error("Name and SKU are required.");
      return;
    }
    const payload = {
      name: draft.name.trim(),
      sku: draft.sku.trim(),
      category: draft.category,
      brand: draft.brand,
      vendor: draft.vendor,
      unit: draft.unit || "unit",
      quantityOnHand: Math.max(0, draft.quantityOnHand),
      reorderLevel: Math.max(0, draft.reorderLevel),
      targetStockLevel: Math.max(0, draft.targetStockLevel),
      unitCost: Math.max(0, draft.unitCost),
      retailPrice: draft.retailPrice ? Number(draft.retailPrice) : undefined,
      location: draft.location,
      active: true,
    };
    if (item) {
      await provider.updateInventoryItem(item.id, payload);
      toast.success("Item updated");
    } else {
      await provider.createInventoryItem(payload);
      toast.success("Item added to inventory");
    }
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add inventory item"}</DialogTitle>
          <DialogDescription>
            Track backbar supplies and retail products with reorder alerts.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
            <div className="space-y-2">
              <Label htmlFor="itm-name">Name</Label>
              <Input
                id="itm-name"
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-sku">SKU</Label>
              <Input
                id="itm-sku"
                value={draft.sku}
                onChange={(e) => set("sku", e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="itm-category">Category</Label>
              <Select
                value={draft.category}
                onValueChange={(v) => set("category", v as InventoryCategory)}
              >
                <SelectTrigger id="itm-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-brand">Brand</Label>
              <Input
                id="itm-brand"
                value={draft.brand}
                onChange={(e) => set("brand", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-vendor">Vendor</Label>
              <Input
                id="itm-vendor"
                value={draft.vendor}
                onChange={(e) => set("vendor", e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="itm-unit">Unit</Label>
              <Input
                id="itm-unit"
                value={draft.unit}
                onChange={(e) => set("unit", e.target.value)}
                placeholder="tube, bottle…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-qty">On hand</Label>
              <Input
                id="itm-qty"
                type="number"
                min={0}
                value={draft.quantityOnHand}
                onChange={(e) => set("quantityOnHand", Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-reorder">Reorder at</Label>
              <Input
                id="itm-reorder"
                type="number"
                min={0}
                value={draft.reorderLevel}
                onChange={(e) => set("reorderLevel", Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-target">Target</Label>
              <Input
                id="itm-target"
                type="number"
                min={0}
                value={draft.targetStockLevel}
                onChange={(e) => set("targetStockLevel", Number(e.target.value))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="itm-cost">Unit cost ($)</Label>
              <Input
                id="itm-cost"
                type="number"
                min={0}
                step="0.25"
                value={draft.unitCost}
                onChange={(e) => set("unitCost", Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-retail">Retail price ($)</Label>
              <Input
                id="itm-retail"
                type="number"
                min={0}
                value={draft.retailPrice}
                onChange={(e) => set("retailPrice", e.target.value)}
                placeholder="If sold retail"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itm-location">Location</Label>
              <Input
                id="itm-location"
                value={draft.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="Color bar, back room…"
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSave}>
            {item ? "Save changes" : "Add item"}
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
