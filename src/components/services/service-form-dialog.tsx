"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import type { Service, ServiceCategory } from "@/types";
import { SERVICE_CATEGORIES } from "@/types";
import { useDatabase, useDataProvider } from "@/hooks/use-salon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function ServiceFormDialog({
  open,
  onOpenChange,
  service,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided, edits this service; otherwise creates a new one. */
  service?: Service;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ServiceFormDialogBody
          key={service?.id ?? "new"}
          onOpenChange={onOpenChange}
          service={service}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each open so the draft initializer resets the form. */
function ServiceFormDialogBody({
  onOpenChange,
  service,
}: {
  onOpenChange: (open: boolean) => void;
  service?: Service;
}) {
  const db = useDatabase();
  const provider = useDataProvider();

  const [draft, setDraft] = React.useState(() =>
    service
      ? {
          name: service.name,
          description: service.description,
          category: service.category,
          durationMin: service.durationMin,
          bufferMin: service.bufferMin,
          price: service.price,
          priceType: service.priceType,
          active: service.active,
          assignedStylistIds: [...service.assignedStylistIds],
        }
      : {
          name: "",
          description: "",
          category: "Styling" as ServiceCategory,
          durationMin: 45,
          bufferMin: db?.settings.bookingRules.defaultBufferMin ?? 10,
          price: 50,
          priceType: "fixed" as Service["priceType"],
          active: true,
          assignedStylistIds: db?.stylists.map((s) => s.id) ?? [],
        }
  );

  const durationChanged =
    !!service &&
    (draft.durationMin !== service.durationMin ||
      draft.bufferMin !== service.bufferMin);

  const toggleStylist = (id: string, checked: boolean) => {
    setDraft((d) => ({
      ...d,
      assignedStylistIds: checked
        ? [...d.assignedStylistIds, id]
        : d.assignedStylistIds.filter((s) => s !== id),
    }));
  };

  const handleSave = async () => {
    if (!draft.name.trim()) {
      toast.error("Service name is required.");
      return;
    }
    if (draft.durationMin < 5 || draft.durationMin > 480) {
      toast.error("Duration must be between 5 minutes and 8 hours.");
      return;
    }
    if (draft.assignedStylistIds.length === 0) {
      toast.error("Assign at least one stylist so the service is bookable.");
      return;
    }
    const payload = {
      name: draft.name.trim(),
      description: draft.description,
      category: draft.category,
      durationMin: draft.durationMin,
      bufferMin: Math.max(0, draft.bufferMin),
      price: Math.max(0, draft.price),
      priceType: draft.priceType,
      active: draft.active,
      assignedStylistIds: draft.assignedStylistIds,
    };
    if (service) {
      await provider.updateService(service.id, payload);
      toast.success("Service updated", {
        description: durationChanged
          ? "New duration applies to future bookings only."
          : undefined,
      });
    } else {
      await provider.createService({
        ...payload,
        slug: slugify(draft.name),
        inventoryUsage: [],
      });
      toast.success("Service created");
    }
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{service ? "Edit service" : "Add service"}</DialogTitle>
          <DialogDescription>
            Duration and buffer drive the availability engine — longer services
            automatically show fewer open slots.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
            <div className="space-y-2">
              <Label htmlFor="svc-name">Name</Label>
              <Input
                id="svc-name"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-category">Category</Label>
              <Select
                value={draft.category}
                onValueChange={(v) =>
                  setDraft((d) => ({ ...d, category: v as ServiceCategory }))
                }
              >
                <SelectTrigger id="svc-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="svc-description">Description</Label>
            <Textarea
              id="svc-description"
              rows={2}
              value={draft.description}
              onChange={(e) =>
                setDraft((d) => ({ ...d, description: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="svc-duration">Duration (min)</Label>
              <Input
                id="svc-duration"
                type="number"
                min={5}
                step={5}
                value={draft.durationMin}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, durationMin: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-buffer">Buffer (min)</Label>
              <Input
                id="svc-buffer"
                type="number"
                min={0}
                step={5}
                value={draft.bufferMin}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, bufferMin: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-price">Price ($)</Label>
              <Input
                id="svc-price"
                type="number"
                min={0}
                value={draft.price}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, price: Number(e.target.value) }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="svc-price-type">Pricing</Label>
              <Select
                value={draft.priceType}
                onValueChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    priceType: v as Service["priceType"],
                  }))
                }
              >
                <SelectTrigger id="svc-price-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">Fixed</SelectItem>
                  <SelectItem value="starting-at">Starting at</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {durationChanged ? (
            <p className="border-gold/40 bg-gold-soft/60 text-foreground flex items-start gap-2 rounded-md border px-3 py-2 text-xs leading-relaxed">
              <TriangleAlert className="text-gold mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Changing the duration or buffer changes which time slots are
              offered for future bookings. Existing appointments keep their
              original times — review upcoming bookings if you shortened the
              service.
            </p>
          ) : null}

          <div className="space-y-2">
            <Label>Offered by</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {db?.stylists.map((stylist) => (
                <label
                  key={stylist.id}
                  className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm"
                >
                  <Checkbox
                    checked={draft.assignedStylistIds.includes(stylist.id)}
                    onCheckedChange={(checked) =>
                      toggleStylist(stylist.id, checked === true)
                    }
                  />
                  {stylist.name}
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch
              checked={draft.active}
              onCheckedChange={(checked) =>
                setDraft((d) => ({ ...d, active: checked }))
              }
            />
            Active (bookable online)
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSave}>
            {service ? "Save changes" : "Create service"}
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
