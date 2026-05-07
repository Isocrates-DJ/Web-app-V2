import type { IntegrationStatus } from "@/lib/integrations/types";

const STATUS_CLASSES: Record<IntegrationStatus, string> = {
  connected: "bg-state-success",
  disconnected: "bg-white/15",
  error: "bg-state-error",
  pending: "bg-accent",
};

// 8px square, no rounding — matches the spec-sheet visual language.
export function StatusDot({ status }: { status: IntegrationStatus }) {
  return <span aria-hidden className={`inline-block h-2 w-2 ${STATUS_CLASSES[status]}`} />;
}
