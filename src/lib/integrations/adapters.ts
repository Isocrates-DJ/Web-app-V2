// Adapter dispatcher. Each IntegrationType maps to its concrete adapter.
// Phase 2 implements only `ga4`; the rest land in subsequent phases — until
// then they fall back to the template adapter so the Connections UI still works.

import { templateAdapter } from "./_template";
import { ga4Adapter } from "./ga4";
import type { Adapter, IntegrationType } from "./types";

const ADAPTERS: Partial<Record<IntegrationType, Adapter>> = {
  ga4: ga4Adapter,
};

export function getAdapter(type: IntegrationType): Adapter | null {
  return ADAPTERS[type] ?? null;
}

// Used by the Connections page to know whether the "Connect" button is wired up.
export function isAdapterImplemented(type: IntegrationType): boolean {
  return ADAPTERS[type] !== undefined;
}

export { templateAdapter };
