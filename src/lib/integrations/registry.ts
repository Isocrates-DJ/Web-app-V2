// Central catalogue of every source the dashboard can talk to.
// The Connections page renders from this list. Adapter implementations land in
// individual files (ga4.ts, meta.ts, ...) starting in Phase 2.

import type { AuthMethod, IntegrationCategory, IntegrationType } from "./types";

export interface IntegrationMeta {
  type: IntegrationType;
  category: IntegrationCategory;
  displayName: string;
  description: string;
  authMethod: AuthMethod;
  defaultSyncIntervalMinutes: number;
  docsUrl: string;
  // Roughly when we expect this to be wired up. Surfaced as a meta tag on tiles.
  phase: "phase-2" | "phase-3" | "phase-4" | "phase-5";
  // True when the API requires an application/approval before keys are issued.
  requiresApproval?: boolean;
}

export const INTEGRATIONS: IntegrationMeta[] = [
  {
    type: "ga4",
    category: "website",
    displayName: "Google Analytics 4",
    description: "Sessions, users, pages, traffic sources, conversion events.",
    authMethod: "service_account",
    defaultSyncIntervalMinutes: 360,
    docsUrl: "https://developers.google.com/analytics/devguides/reporting/data/v1",
    phase: "phase-2",
  },
  {
    type: "search_console",
    category: "search",
    displayName: "Google Search Console",
    description: "Top queries, clicks, impressions, CTR, average position.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://developers.google.com/webmaster-tools/search-console-api-original",
    phase: "phase-3",
  },
  {
    type: "gbp",
    category: "reviews",
    displayName: "Google Business Profile",
    description: "Star rating, review count, recent reviews.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://developers.google.com/my-business/content/basic-setup",
    phase: "phase-3",
    requiresApproval: true,
  },
  {
    type: "meta",
    category: "social",
    displayName: "Meta · Facebook + Instagram",
    description: "Followers, reach, impressions, engagement, top posts.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 360,
    docsUrl: "https://developers.facebook.com/docs/graph-api",
    phase: "phase-4",
  },
  {
    type: "linkedin",
    category: "social",
    displayName: "LinkedIn Page",
    description: "Followers, page views, post engagement.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://learn.microsoft.com/en-us/linkedin/marketing/",
    phase: "phase-4",
    requiresApproval: true,
  },
  {
    type: "youtube",
    category: "social",
    displayName: "YouTube",
    description: "Subscribers, views, top videos.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://developers.google.com/youtube/v3",
    phase: "phase-4",
  },
  {
    type: "x",
    category: "social",
    displayName: "X (Twitter)",
    description: "Followers, impressions, top posts. Paid API tier required.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://developer.x.com/en/docs",
    phase: "phase-4",
    requiresApproval: true,
  },
  {
    type: "tiktok",
    category: "social",
    displayName: "TikTok",
    description: "Followers, video views, engagement.",
    authMethod: "oauth",
    defaultSyncIntervalMinutes: 720,
    docsUrl: "https://developers.tiktok.com/doc/login-kit-web",
    phase: "phase-4",
    requiresApproval: true,
  },
  {
    type: "mentions_google_news",
    category: "mentions",
    displayName: "Brand mentions · Google News",
    description: "Free public RSS feed. No key required.",
    authMethod: "none",
    defaultSyncIntervalMinutes: 240,
    docsUrl: "https://news.google.com/",
    phase: "phase-5",
  },
];

export function getIntegrationMeta(type: IntegrationType): IntegrationMeta | undefined {
  return INTEGRATIONS.find((i) => i.type === type);
}
