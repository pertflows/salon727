"use client";

import * as React from "react";
import { toast } from "sonner";

import type { Stylist } from "@/types";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export function StylistProfileDialog({
  open,
  onOpenChange,
  stylist,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stylist: Stylist;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <StylistProfileDialogBody
          key={stylist.id}
          onOpenChange={onOpenChange}
          stylist={stylist}
        />
      ) : null}
    </Dialog>
  );
}

/** Mounted fresh each open so the draft initializer resets the form. */
function StylistProfileDialogBody({
  onOpenChange,
  stylist,
}: {
  onOpenChange: (open: boolean) => void;
  stylist: Stylist;
}) {
  const provider = useDataProvider();
  const [draft, setDraft] = React.useState({
    name: stylist.name,
    title: stylist.title,
    bio: stylist.bio,
    email: stylist.email,
    phone: stylist.phone,
    instagram: stylist.instagram ?? "",
    active: stylist.active,
  });

  const handleSave = async () => {
    if (!draft.name.trim() || !draft.title.trim()) {
      toast.error("Name and title are required.");
      return;
    }
    await provider.updateStylist(stylist.id, {
      name: draft.name.trim(),
      title: draft.title.trim(),
      bio: draft.bio,
      email: draft.email,
      phone: draft.phone,
      instagram: draft.instagram || undefined,
      active: draft.active,
    });
    toast.success("Profile updated");
    onOpenChange(false);
  };

  return (
    <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Shown on the public website and booking pages.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sp-name">Name</Label>
              <Input
                id="sp-name"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-title">Title</Label>
              <Input
                id="sp-title"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sp-bio">Bio</Label>
            <Textarea
              id="sp-bio"
              rows={4}
              value={draft.bio}
              onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sp-email">Email</Label>
              <Input
                id="sp-email"
                type="email"
                value={draft.email}
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-phone">Phone</Label>
              <Input
                id="sp-phone"
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="sp-instagram">Instagram</Label>
              <Input
                id="sp-instagram"
                value={draft.instagram}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, instagram: e.target.value }))
                }
                placeholder="@handle"
              />
            </div>
            <label className="mt-6 flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={draft.active}
                onCheckedChange={(checked) =>
                  setDraft((d) => ({ ...d, active: checked }))
                }
              />
              Active (bookable)
            </label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="rose" onClick={handleSave}>
            Save profile
          </Button>
        </DialogFooter>
    </DialogContent>
  );
}
