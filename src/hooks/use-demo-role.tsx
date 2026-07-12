"use client";

import * as React from "react";
import type { DemoRole } from "@/types";

const ROLE_KEY = "salon727.demo-role";
const ROLE_EVENT = "salon727:role-change";
const DEFAULT_ROLE: DemoRole = { kind: "owner" };

function parseStoredRole(raw: string | null): DemoRole | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as { kind?: string; stylistId?: string };
    if (candidate.kind === "owner") return { kind: "owner" };
    if (candidate.kind === "manager") return { kind: "manager" };
    if (candidate.kind === "stylist" && typeof candidate.stylistId === "string") {
      return { kind: "stylist", stylistId: candidate.stylistId };
    }
  } catch {
    // fall through
  }
  return null;
}

// The persisted role is an external system (localStorage), so it is exposed
// through useSyncExternalStore: SSR/hydration render the default role, then
// the stored role appears without hydration mismatches.
let cachedRaw: string | null = null;
let cachedRole: DemoRole = DEFAULT_ROLE;

function getSnapshot(): DemoRole {
  const raw = window.localStorage.getItem(ROLE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedRole = parseStoredRole(raw) ?? DEFAULT_ROLE;
  }
  return cachedRole;
}

function getServerSnapshot(): DemoRole {
  return DEFAULT_ROLE;
}

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(ROLE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(ROLE_EVENT, onStoreChange);
  };
}

function setStoredRole(role: DemoRole): void {
  try {
    window.localStorage.setItem(ROLE_KEY, JSON.stringify(role));
  } catch {
    // Persistence is best-effort in the demo; keep the in-memory role.
    cachedRaw = null;
    cachedRole = role;
  }
  window.dispatchEvent(new Event(ROLE_EVENT));
}

interface DemoRoleContextValue {
  role: DemoRole;
  setRole: (role: DemoRole) => void;
}

const DemoRoleContext = React.createContext<DemoRoleContextValue>({
  role: DEFAULT_ROLE,
  setRole: () => undefined,
});

export function DemoRoleProvider({ children }: { children: React.ReactNode }) {
  const role = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const value = React.useMemo(
    () => ({ role, setRole: setStoredRole }),
    [role]
  );
  return (
    <DemoRoleContext.Provider value={value}>
      {children}
    </DemoRoleContext.Provider>
  );
}

export function useDemoRole(): DemoRoleContextValue {
  return React.useContext(DemoRoleContext);
}
