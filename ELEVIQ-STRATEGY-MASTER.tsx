import { Callout, Divider, Grid, H1, H2, H3, Pill, Stack, Stat, Table, Text } from "cursor/canvas";

// Master strategy file for ELEVIQ.
// This file is intentionally NOT overwritten by roadmap status updates.
// Last reviewed: 2026-04-22

export default function EleviqStrategyMaster() {
  return (
    <Stack gap={24} style={{ padding: "24px 32px", maxWidth: 1040, margin: "0 auto" }}>
      <H1>ELEVIQ — Uitgebreide Product Strategie (Master)</H1>
      <Text tone="secondary">
        Volledige strategische versie met model routing, kostefficiëntie, abonnementsmarges en ELEVIQ Flow.
        Deze master blijft inhoudelijk rijk en wordt niet uitgekleed door status-updates.
      </Text>

      <Grid columns={4} gap={16}>
        <Stat value="€0" label="Free plan" />
        <Stat value="€24 / maand" label="Pro plan" tone="success" />
        <Stat value="€69 / maand" label="Builder plan" tone="success" />
        <Stat value={`10/25`} label="Roadmap stappen gedaan" tone={pct >= 50 ? "warning" : "default"} />
      </Grid>

      <Divider />

      <H2>1) Agent Model Routing</H2>
      <Text>
        Elke agent heeft een expliciet toegewezen Claude-model met duidelijke redenering op kosten/kwaliteit.
      </Text>
      <Table
        headers={["Model", "Toepassing", "Reden"]}
        rows={[
          [
            "Haiku 3.5",
            "Marketing drafts, Sales scripts, Memory summarization, Flow automation",
            "Goedkoopste model voor hoge volumes en operationele taken",
          ],
          [
            "Sonnet 4.6",
            "Business Strategy, Finance, Offer Architect",
            "Standaard kwaliteitsniveau voor kernadvies",
          ],
          [
            "Opus 4.7",
            "Alleen Builder-tier, op expliciet verzoek",
            "Diepe analyses met hoogste denkkwaliteit",
          ],
        ]}
      />

      <H2>2) Kostefficiëntie — 3 snelle wins</H2>
      <Table
        headers={["Optimalisatie", "Impact", "Status/Actie"]}
        rows={[
          [
            "Prompt caching (cache_control)",
            "–85% op herhaalde system prompt tokens",
            "Direct actief houden op alle agents",
          ],
          [
            "Smart routing (Haiku/Sonnet/Opus)",
            "–40% gemiddelde API-kosten",
            "Modelkeuze per taak + tier",
          ],
          [
            "Response length caps per model",
            "–15% output tokens",
            "Caps per modeltype afdwingen in API routes",
          ],
        ]}
      />

      <H2>3) Abonnementen met marges</H2>
      <Table
        headers={["Tier", "Prijs", "Berichten", "API-kosten (gem.)", "Marge"]}
        rows={[
          ["Free", "€0", "25 / maand", "~$0.19 / user", "Conversie-investering"],
          ["Pro", "€24", "400 / maand", "~$2.92 / user", "~89%"],
          ["Builder", "€69", "1500 / maand", "~$18.25 / user", "~75%"],
        ]}
      />

      <H2>4) ELEVIQ Flow — Automatiseringslaag</H2>
      <Text>
        No-code workflow builder in de app (Builder-tier): triggers op beslissingen/playbooks/conversaties,
        acties naar Notion/Slack/Trello/webhooks, en agent pipelines die serieel samenwerken.
      </Text>
      <Callout tone="info">
        Voorbeeld pipeline: Strategy → Content → Offer in één geautomatiseerde run
        (doelprijs rond ~$0.058 per pipeline-run onder normale tokenbelasting).
      </Callout>

      <Divider />
      <H3>First action (directe cash-optimalisatie)</H3>
      <Text>
        Zet in .env.local: FREE_MONTHLY_MESSAGE_LIMIT=25 en PRO_MONTHLY_MESSAGE_LIMIT=400,
        activeer daarna prompt caching. Dat levert direct besparing op zonder UI-wijzigingen.
      </Text>

      <H3>Bestandsstrategie</H3>
      <Text>
        Gebruik ELEVIQ-ROADMAP-IMPORT.tsx als compacte importfile voor de app.
        Gebruik dit masterbestand voor volledige context (strategie, pricing, kosten, architectuur, keuzes).
      </Text>
      <Stack gap={8}>
        <Pill tone="success">Masterbestand: inhoudelijk uitgebreid</Pill>
        <Pill>Importbestand: compact en uitvoerbaar</Pill>
      </Stack>
    </Stack>
  );
}
