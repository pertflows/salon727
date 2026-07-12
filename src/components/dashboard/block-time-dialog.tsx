"use client";

import * as React from "react";
import { toast } from "sonner";

import { useDatabase, useDataProvider } from "@/hooks/use-salon";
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
import { todayKey } from "@/lib/dates";

/** Block out time off for a stylist — removes those days from booking. */
export function BlockTimeDialog({
  open,
  onOpenChange,
  defaultStylistId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultStylistId?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <BlockTimeDialogBody
          onOpenChange={onOpenChange}
          defaultStylistId={defaultStylistId}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each time the dialog opens, so state initializers reset it. */
function BlockTimeDialogBody({
  onOpenChange,
  defaultStylistId,
}: {
  onOpenChange: (open: boolean) => void;
  defaultStylistId?: string;
}) {
  const db = useDatabase();
  const provider = useDataProvider();

  const [stylistId, setStylistId] = React.useState(defaultStylistId ?? "");
  const [startDate, setStartDate] = React.useState(todayKey());
  const [endDate, setEndDate] = React.useState(todayKey());
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async () => {
    if (!stylistId) {
      setError("Choose a stylist.");
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setError("Enter a valid date range.");
      return;
    }
    await provider.addTimeOff({
      stylistId,
      startDate,
      endDate,
      reason: reason || undefined,
    });
    const stylist = db?.stylists.find((s) => s.id === stylistId);
    toast.success("Time blocked", {
      description: `${stylist?.name ?? "Stylist"} is unavailable ${startDate}${
        endDate !== startDate ? ` through ${endDate}` : ""
      }. Existing bookings are unaffected.`,
    });
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Block time</DialogTitle>
          <DialogDescription>
            Blocked days disappear from online booking immediately.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="block-stylist">Stylist</Label>
            <Select value={stylistId} onValueChange={setStylistId}>
              <SelectTrigger id="block-stylist" className="w-full">
                <SelectValue placeholder="Choose a stylist" />
              </SelectTrigger>
              <SelectContent>
                {db?.stylists.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="block-start">From</Label>
              <Input
                id="block-start"
                type="date"
                value={startDate}
                min={todayKey()}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="block-end">Through</Label>
              <Input
                id="block-end"
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="block-reason">Reason (optional)</Label>
            <Input
              id="block-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Vacation, training, personal day…"
            />
          </div>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSubmit}>
            Block time
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
