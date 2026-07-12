"use client";

import * as React from "react";
import { toast } from "sonner";

import type { InventoryItem, InventoryMovementType } from "@/types";
import { suggestedReorderQuantity } from "@/lib/inventory";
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

type AdjustType = Exclude<InventoryMovementType, "service-usage">;

const TYPE_LABELS: Record<AdjustType, string> = {
  restock: "Restock (stock in)",
  usage: "Usage (stock out)",
  damage: "Damaged / discarded",
  adjustment: "Manual adjustment",
};

export function StockAdjustDialog({
  item,
  onOpenChange,
}: {
  item: InventoryItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      {item ? (
        <StockAdjustDialogBody
          key={item.id}
          item={item}
          onOpenChange={onOpenChange}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh per item so state initializers reset the form. */
function StockAdjustDialogBody({
  item,
  onOpenChange,
}: {
  item: InventoryItem;
  onOpenChange: (open: boolean) => void;
}) {
  const provider = useDataProvider();
  const suggested = suggestedReorderQuantity(item);
  const [type, setType] = React.useState<AdjustType>("restock");
  const [quantity, setQuantity] = React.useState(suggested > 0 ? suggested : 1);
  const [note, setNote] = React.useState("");

  const signed =
    type === "restock"
      ? Math.abs(quantity)
      : type === "adjustment"
        ? quantity
        : -Math.abs(quantity);

  const resulting = Math.max(0, Math.round((item.quantityOnHand + signed) * 100) / 100);

  const handleSubmit = async () => {
    if (quantity === 0) {
      toast.error("Enter a quantity.");
      return;
    }
    await provider.adjustStock({
      itemId: item.id,
      type,
      quantityChange: signed,
      note: note || TYPE_LABELS[type],
    });
    toast.success("Stock updated", {
      description: `${item.name}: ${item.quantityOnHand} → ${resulting} ${item.unit}s`,
    });
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust stock — {item.name}</DialogTitle>
          <DialogDescription>
            {item.quantityOnHand} {item.unit}s on hand · reorder at{" "}
            {item.reorderLevel} · target {item.targetStockLevel}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adj-type">Adjustment type</Label>
            <Select value={type} onValueChange={(v) => setType(v as AdjustType)}>
              <SelectTrigger id="adj-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(TYPE_LABELS) as AdjustType[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {TYPE_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-quantity">
              Quantity ({item.unit}s)
              {type === "adjustment" ? " — use negative to remove" : ""}
            </Label>
            <Input
              id="adj-quantity"
              type="number"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
            {type === "restock" && suggestedReorderQuantity(item) > 0 ? (
              <p className="text-muted-foreground text-xs">
                Suggested reorder: {suggestedReorderQuantity(item)} {item.unit}s
                (to reach target of {item.targetStockLevel})
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-note">Note (optional)</Label>
            <Input
              id="adj-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="PO number, reason…"
            />
          </div>
          <p className="bg-secondary/60 rounded-md px-3 py-2 text-sm">
            Result:{" "}
            <span className="font-medium">
              {item.quantityOnHand} → {resulting} {item.unit}s
            </span>
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSubmit}>
            Apply adjustment
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
