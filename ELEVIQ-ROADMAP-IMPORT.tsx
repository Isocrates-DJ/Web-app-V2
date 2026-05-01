import {
  Divider,
  Grid,
  H1,
  H2,
  Pill,
  Row,
  Stack,
  Stat,
  Table,
  Text,
} from "cursor/canvas";

// Import-first roadmap file.
// This file is safe to upload/import in ELEVIQ and is regenerated from ROADMAP.json.
// Last updated: 2026-04-22

const phases = [
  {
    "id": "fase-0",
    "label": "Fase 0 — LIVE",
    "timeframe": "Gereed",
    "steps": [
      {
        "id": "f0-s1",
        "title": "BusinessDocument model in Prisma schema",
        "agent": "—",
        "model": "—",
        "benefit": "Fundament voor document-context",
        "status": "done",
        "completedAt": "2026-04-21"
      },
      {
        "id": "f0-s2",
        "title": "POST /api/documents — upload + tekst extractie (PDF/DOCX/TXT/MD/TSX/SKILL)",
        "agent": "—",
        "model": "—",
        "benefit": "mammoth + pdf-parse al geïnstalleerd",
        "status": "done",
        "completedAt": "2026-04-21"
      },
      {
        "id": "f0-s3",
        "title": "DELETE /api/documents/[id]",
        "agent": "—",
        "model": "—",
        "benefit": "Gebruiker beheert eigen bibliotheek",
        "status": "done",
        "completedAt": "2026-04-21"
      },
      {
        "id": "f0-s4",
        "title": "buildUserContextBlock() injecteert document-excerpts",
        "agent": "Alle agents",
        "model": "Alle",
        "benefit": "Agents lezen businessplannen automatisch",
        "status": "done",
        "completedAt": "2026-04-21"
      },
      {
        "id": "f0-s5",
        "title": "DocumentUpload component (drag-drop UI) in profielpagina",
        "agent": "—",
        "model": "—",
        "benefit": "Free: 3 docs · Pro: 10 docs",
        "status": "done",
        "completedAt": "2026-04-21"
      },
      {
        "id": "f0-s6",
        "title": "Prompt caching activeren (cache_control) op alle agents",
        "agent": "Alle agents",
        "model": "Alle",
        "benefit": "–85% systeem-promptkosten",
        "status": "done",
        "completedAt": "2026-04-21"
      }
    ]
  },
  {
    "id": "fase-1",
    "label": "Fase 1 — Quick Wins",
    "timeframe": "Week 1–4",
    "steps": [
      {
        "id": "f1-s2",
        "title": "Smart model routing implementeren (Haiku/Sonnet/Opus)",
        "agent": "Content + Sales agents",
        "model": "Haiku 3.5 / Sonnet 4.6",
        "benefit": "–40% API-kosten gemiddeld",
        "status": "done",
        "completedAt": "2026-04-22",
        "codeHint": "Maak src/lib/agents/model-router.ts aan met selectModel(agentSlug, message, userTier)"
      },
      {
        "id": "f1-s3",
        "title": "Response length caps per model",
        "agent": "Alle agents",
        "model": "Alle",
        "benefit": "–15% outputtokens",
        "status": "done",
        "completedAt": "2026-04-22",
        "codeHint": "Voeg max_tokens config object toe aan api/chat/[slug]/route.ts per model"
      },
      {
        "id": "f1-s4",
        "title": "Output Preview splitpane in ChatWindow",
        "agent": "Content Strategist",
        "model": "Sonnet 4.6",
        "benefit": "Hogere Pro conversie",
        "status": "done",
        "completedAt": "2026-04-22",
        "codeHint": "Split ChatWindow in twee kolommen: chat links, gestylede preview rechts"
      },
      {
        "id": "f1-s5",
        "title": "Roadmap auto-update systeem + ELEVIQ Flow v1 (user-facing)",
        "agent": "Flow Runner",
        "model": "Haiku 3.5",
        "benefit": "Gebruikers kunnen eigen stappen automatiseren",
        "status": "done",
        "completedAt": "2026-04-22",
        "codeHint": "Roadmap + RoadmapStep modellen in Prisma + /dashboard/roadmap pagina"
      }
    ]
  },
  {
    "id": "fase-2",
    "label": "Fase 2 — Core Differentiatie",
    "timeframe": "Maand 1–3",
    "steps": [
      {
        "id": "f2-s1",
        "title": "Business Workspace (Prisma model + UI)",
        "agent": "Alle agents",
        "model": "Sonnet 4.6",
        "benefit": "Grootste upgrade-trigger",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Workspace model in prisma/schema.prisma + tabbed layout in dashboard/"
      },
      {
        "id": "f2-s2",
        "title": "AgentMemory tabel + Haiku batch summarizer",
        "agent": "Memory Summarizer",
        "model": "Haiku 3.5",
        "benefit": "Personalisatie × tijd",
        "status": "pending",
        "completedAt": null,
        "codeHint": "AgentMemory model + cron job die na elke 25 berichten samenvat via Haiku"
      },
      {
        "id": "f2-s3",
        "title": "Mobile PWA (next-pwa + bottom-nav)",
        "agent": "Alle agents",
        "model": "Mixed",
        "benefit": "Mobiel gebruik ontsluiten",
        "status": "pending",
        "completedAt": null,
        "codeHint": "npm install next-pwa + public/manifest.json + next.config.mjs aanpassing"
      },
      {
        "id": "f2-s4",
        "title": "isBuilder vlag + Builder tier lanceren (€69/maand)",
        "agent": "—",
        "model": "Opus 4.7 unlocked",
        "benefit": "Hoge-margestroom",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Voeg isBuilder toe aan User model in prisma/schema.prisma + rate-limit.ts aanpassen"
      },
      {
        "id": "f2-s5",
        "title": "ELEVIQ Flow v1 (triggers + webhooks)",
        "agent": "Flow Runner",
        "model": "Haiku 3.5",
        "benefit": "Builder-tier USP + eerste echte automatiseringslaag",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Flow model + FlowRun model + /api/flows routes + basis webhook outbound"
      }
    ]
  },
  {
    "id": "fase-3",
    "label": "Fase 3 — Strategische Features",
    "timeframe": "Maand 3–6",
    "steps": [
      {
        "id": "f3-s1",
        "title": "Project Setup Agent (gestructureerde output → ZIP)",
        "agent": "Project Setup Agent",
        "model": "Sonnet 4.6 + Haiku",
        "benefit": "Uniek in markt",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Nieuwe agent slug + structured JSON output schema + archiver npm voor ZIP"
      },
      {
        "id": "f3-s2",
        "title": "Agent pipelines (multi-agent chaining)",
        "agent": "Alle, automatisch",
        "model": "Haiku route + Sonnet finale",
        "benefit": "Automatisering × kwaliteit",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Flow engine in src/lib/flow-engine.ts: chainAgents() sequential runner"
      },
      {
        "id": "f3-s3",
        "title": "Team workspaces (multi-user)",
        "agent": "Alle agents",
        "model": "Sonnet 4.6",
        "benefit": "Team / agency verkoop",
        "status": "pending",
        "completedAt": null
      },
      {
        "id": "f3-s4",
        "title": "Usage-based billing als uitbreiding op Builder",
        "agent": "—",
        "model": "Per model billed",
        "benefit": "Minder limiet-frustratie + extra omzet op power users",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Metered usage events + Stripe usage records + facturatie per modelmix"
      }
    ]
  },
  {
    "id": "fase-4",
    "label": "Fase 4 — Build Automation Workspace",
    "timeframe": "Maand 4–8",
    "steps": [
      {
        "id": "f4-s1",
        "title": "WorkspaceProject model + execution settings (repo, branch, runtime)",
        "agent": "Flow Runner",
        "model": "Haiku 3.5",
        "benefit": "Roadmap gekoppeld aan echte codebases per workspace",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Voeg WorkspaceProject model toe met repoUrl, branch, executionMode, lastRunStatus"
      },
      {
        "id": "f4-s2",
        "title": "GitHub OAuth/App connectie + repository picker in dashboard",
        "agent": "Project Setup Agent",
        "model": "Sonnet 4.6",
        "benefit": "Gebruiker kan veilig GitHub repos koppelen en selecteren",
        "status": "pending",
        "completedAt": null,
        "codeHint": "GitHub App installatieflow + access token opslag + /api/github/repos endpoint"
      },
      {
        "id": "f4-s3",
        "title": "RoadmapStep uitbreiden met buildCommand, testCommand, targetPath en writePolicy",
        "agent": "Project Setup Agent",
        "model": "Sonnet 4.6",
        "benefit": "Stap-voor-stap controle over wat agent mag wijzigen en uitvoeren",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Prisma migratie + import parser update zodat TSX/JSON deze velden kan invullen"
      },
      {
        "id": "f4-s4",
        "title": "Remote execution runner (clone repo, wijzig bestanden, run tests/build, maak commit/PR)",
        "agent": "Automation Flow Runner",
        "model": "Sonnet 4.6 + Haiku",
        "benefit": "Roadmap kan autonoom code bouwen tot usage limiet bereikt is",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Worker queue + isolated workdir + git commit + gh/REST pull request flow"
      },
      {
        "id": "f4-s5",
        "title": "Usage-aware orchestrator: doorgaan met volgende stap tot budget/usage op is, daarna auto-pauze",
        "agent": "Flow Runner",
        "model": "Haiku 3.5",
        "benefit": "Volautomatische uitvoering met harde kosten- en usage-guardrails",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Controleer canSendMessage/cost budget voor elke stap en emit paused event met reden"
      },
      {
        "id": "f4-s6",
        "title": "Local connector agent voor mapwijzigingen op gebruikerscomputer (opt-in desktop bridge)",
        "agent": "Automation Flow Runner",
        "model": "Sonnet 4.6",
        "benefit": "Vanuit web app direct lokaal project bouwen/bewerken met expliciete toestemming",
        "status": "pending",
        "completedAt": null,
        "codeHint": "Desktop helper service met signed jobs, allowlist mappen, command sandbox en auditlog"
      }
    ]
  }
];

export default function EleviqRoadmapImport() {
  const allSteps = phases.flatMap((p: any) => p.steps);
  const done = allSteps.filter((s: any) => s.status === "done").length;
  const inProgress = allSteps.filter((s: any) => s.status === "in-progress").length;
  const total = allSteps.length;
  const pct = Math.round((done / total) * 100);

  return (
    <Stack gap={24} style={{ padding: "24px 32px", maxWidth: 1000, margin: "0 auto" }}>
      <H1>ELEVIQ — Uitgebreide Product Strategie — Importversie</H1>
      <Text tone="secondary">Compacte roadmap met alleen uitvoerbare stappen + agent/model mapping.</Text>

      <Grid columns={4} gap={16}>
        <Stat value={`${done}/${total}`} label="Voltooid" tone="success" />
        <Stat value={`${pct}%`} label="Progress" tone={pct === 100 ? "success" : "default"} />
        <Stat value={`${inProgress}`} label="In uitvoering" tone={inProgress > 0 ? "warning" : "default"} />
        <Stat value={`${total - done - inProgress}`} label="Open" />
      </Grid>

      <Divider />
      {phases.map((phase: any) => (
        <Stack key={phase.id} gap={10}>
          <Row gap={10}>
            <H2>{phase.label}</H2>
            <Pill>{phase.timeframe}</Pill>
          </Row>
          <Table
            headers={["Status", "Stap", "Agent", "Model", "Voordeel"]}
            rows={phase.steps.map((s: any) => [
              s.status === "done" ? "Gereed" : s.status === "in-progress" ? "Bezig" : "Pending",
              s.title,
              s.agent,
              s.model,
              s.benefit,
            ])}
          />
        </Stack>
      ))}
    </Stack>
  );
}
