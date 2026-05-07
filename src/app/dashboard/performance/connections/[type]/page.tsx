import Link from "next/link";
import { notFound } from "next/navigation";

import { ConnectGA4Form } from "@/components/performance/ConnectGA4Form";
import { SectionHeader } from "@/components/performance/SectionHeader";
import { isAdapterImplemented } from "@/lib/integrations/adapters";
import { getIntegrationMeta } from "@/lib/integrations/registry";
import type { IntegrationType } from "@/lib/integrations/types";

// Dedicated connect page for one integration type. Each adapter that lights up
// in a future phase gets a form rendered conditionally below.

export const dynamic = "force-dynamic";

export default function ConnectPage({ params }: { params: { type: string } }) {
  const meta = getIntegrationMeta(params.type as IntegrationType);
  if (!meta) notFound();

  const implemented = isAdapterImplemented(meta.type);

  return (
    <div className="space-y-10">
      <SectionHeader
        code="07.C"
        label={`Connect · ${meta.displayName}`}
        description={meta.description}
        right={
          <Link
            href="/dashboard/performance/connections"
            className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:text-accent"
          >
            ← Back to connections
          </Link>
        }
      />

      <div className="bg-ink-950/80 backdrop-blur-sm p-8">
        {implemented && meta.type === "ga4" ? (
          <ConnectGA4Form />
        ) : (
          <div className="text-sm text-ink-300">
            <p>
              This integration is part of <strong>{meta.phase.replace("-", " ")}</strong> and isn't wired up yet.
            </p>
            <p className="mt-3 text-ink-400">
              Auth method: <span className="text-ink-200">{meta.authMethod.replace("_", " ")}</span>
              {meta.requiresApproval && " · provider approval required"}
            </p>
            <p className="mt-3">
              Provider docs:{" "}
              <a
                href={meta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-100 underline-offset-4 hover:text-accent hover:underline"
              >
                {meta.docsUrl}
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
