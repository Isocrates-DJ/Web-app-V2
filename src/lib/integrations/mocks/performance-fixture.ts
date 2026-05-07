// Phase 1 fixture. Every component on /dashboard/performance reads from here
// until real adapters land in Phase 2+.
//
// All numbers are plausible-but-fake. Time series are generated deterministically
// from a small seed function so the dashboard renders the same shape on every load.

import type { Channel, IntegrationStatus, IntegrationType } from "@/lib/integrations/types";

export interface MockTrendPoint {
  date: string; // YYYY-MM-DD
  value: number;
}

export interface MockMetric {
  key: string;
  code: string; // spec-row prefix, e.g. M-01
  label: string;
  value: number;
  unit?: "count" | "percent" | "rating" | "currency" | "seconds";
  // Percentage delta vs. the previous comparable period. Positive = up.
  deltaPct: number;
  // Whether "up" is good. For bounce rate, deltaPct -5 should render as positive.
  higherIsBetter: boolean;
  trend: MockTrendPoint[];
  source?: IntegrationType;
}

export interface MockChannelCard {
  channel: Channel;
  displayName: string;
  status: IntegrationStatus;
  followers: number;
  followerGrowthPct: number;
  engagementRatePct: number;
  postReach: number;
  topPost: { title: string; engagement: number; url: string } | null;
  trend: MockTrendPoint[];
}

export interface MockTopPage {
  path: string;
  sessions: number;
  bounceRatePct: number;
  avgDurationSec: number;
}

export interface MockTrafficSource {
  source: string;
  sessions: number;
  sharePct: number;
}

export interface MockSearchQuery {
  query: string;
  clicks: number;
  impressions: number;
  ctrPct: number;
  position: number;
}

export interface MockMention {
  id: string;
  source: string;
  domain: string;
  url: string;
  title: string;
  snippet: string;
  sentiment: "positive" | "neutral" | "negative";
  publishedAt: string; // ISO
}

export interface MockReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  publishedAt: string;
}

export interface MockAlert {
  id: string;
  severity: "info" | "warning" | "critical";
  source: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface MockIntegrationStatus {
  type: IntegrationType;
  status: IntegrationStatus;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Deterministic generators
// ─────────────────────────────────────────────────────────────────────────────

// Small linear-congruential generator so the same seed always yields the same series.
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeTrend(seed: number, base: number, drift: number, days = 30): MockTrendPoint[] {
  const rand = seeded(seed);
  const out: MockTrendPoint[] = [];
  let v = base;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - i);
    const noise = (rand() - 0.5) * base * 0.18;
    v = Math.max(0, v + drift + noise);
    out.push({ date: d.toISOString().slice(0, 10), value: Math.round(v) });
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero metrics (Overview)
// ─────────────────────────────────────────────────────────────────────────────

export const HERO_METRICS: MockMetric[] = [
  {
    key: "total_reach",
    code: "M-01",
    label: "Total reach",
    value: 184_220,
    unit: "count",
    deltaPct: 12.4,
    higherIsBetter: true,
    trend: makeTrend(11, 6000, 50),
    source: "meta",
  },
  {
    key: "sessions",
    code: "M-02",
    label: "Website sessions",
    value: 24_318,
    unit: "count",
    deltaPct: 6.1,
    higherIsBetter: true,
    trend: makeTrend(22, 800, 4),
    source: "ga4",
  },
  {
    key: "follower_growth",
    code: "M-03",
    label: "Follower growth",
    value: 1342,
    unit: "count",
    deltaPct: 18.7,
    higherIsBetter: true,
    trend: makeTrend(33, 45, 0.4),
    source: "meta",
  },
  {
    key: "mention_count",
    code: "M-04",
    label: "Brand mentions",
    value: 47,
    unit: "count",
    deltaPct: -8.2,
    higherIsBetter: true,
    trend: makeTrend(44, 1.6, 0),
    source: "mentions_google_news",
  },
  {
    key: "conversions",
    code: "M-05",
    label: "Lead form submits",
    value: 312,
    unit: "count",
    deltaPct: 4.2,
    higherIsBetter: true,
    trend: makeTrend(55, 10, 0.05),
    source: "ga4",
  },
  {
    key: "review_rating",
    code: "M-06",
    label: "Google rating",
    value: 4.7,
    unit: "rating",
    deltaPct: 0.4,
    higherIsBetter: true,
    trend: makeTrend(66, 4.6, 0.002, 14).map((p) => ({ ...p, value: Math.min(5, p.value / 1000) })),
    source: "gbp",
  },
];

// 0–100 composite score. Phase 1: hardcoded; Phase 6: derived from metrics + alerts.
export const HEALTH_SCORE = 78;

// ─────────────────────────────────────────────────────────────────────────────
// Website
// ─────────────────────────────────────────────────────────────────────────────

export const SESSIONS_TREND = makeTrend(101, 800, 4, 60);

export const TOP_PAGES: MockTopPage[] = [
  { path: "/", sessions: 8412, bounceRatePct: 38, avgDurationSec: 95 },
  { path: "/services", sessions: 4220, bounceRatePct: 41, avgDurationSec: 142 },
  { path: "/case-studies/atelier-noord", sessions: 2110, bounceRatePct: 22, avgDurationSec: 218 },
  { path: "/contact", sessions: 1670, bounceRatePct: 51, avgDurationSec: 64 },
  { path: "/about", sessions: 1208, bounceRatePct: 48, avgDurationSec: 88 },
];

export const TRAFFIC_SOURCES: MockTrafficSource[] = [
  { source: "Organic Search", sessions: 11420, sharePct: 47 },
  { source: "Direct", sessions: 5810, sharePct: 24 },
  { source: "Social", sessions: 3640, sharePct: 15 },
  { source: "Referral", sessions: 2080, sharePct: 9 },
  { source: "Email", sessions: 1370, sharePct: 5 },
];

export const SEARCH_QUERIES: MockSearchQuery[] = [
  { query: "premium branding agency netherlands", clicks: 412, impressions: 8120, ctrPct: 5.1, position: 4.2 },
  { query: "dutch web design agency", clicks: 318, impressions: 9810, ctrPct: 3.2, position: 6.8 },
  { query: "ai automation small business", clicks: 244, impressions: 7140, ctrPct: 3.4, position: 7.1 },
  { query: "eleviq", clicks: 188, impressions: 920, ctrPct: 20.4, position: 1.2 },
  { query: "branding studio amsterdam", clicks: 142, impressions: 5210, ctrPct: 2.7, position: 9.4 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Social channels
// ─────────────────────────────────────────────────────────────────────────────

export const CHANNEL_CARDS: MockChannelCard[] = [
  {
    channel: "instagram",
    displayName: "Instagram",
    status: "connected",
    followers: 18420,
    followerGrowthPct: 4.1,
    engagementRatePct: 3.8,
    postReach: 142000,
    topPost: {
      title: "Atelier Noord rebrand reveal — process video",
      engagement: 4180,
      url: "https://instagram.com/p/example",
    },
    trend: makeTrend(201, 18000, 14),
  },
  {
    channel: "linkedin",
    displayName: "LinkedIn",
    status: "connected",
    followers: 6210,
    followerGrowthPct: 8.4,
    engagementRatePct: 5.2,
    postReach: 38000,
    topPost: {
      title: "Why most SME branding fails — and what to do about it",
      engagement: 2104,
      url: "https://linkedin.com/posts/example",
    },
    trend: makeTrend(202, 5800, 12),
  },
  {
    channel: "facebook",
    displayName: "Facebook",
    status: "connected",
    followers: 9210,
    followerGrowthPct: 0.6,
    engagementRatePct: 1.4,
    postReach: 41000,
    topPost: {
      title: "Open studio night — Q2 recap",
      engagement: 412,
      url: "https://facebook.com/example",
    },
    trend: makeTrend(203, 9100, 3),
  },
  {
    channel: "youtube",
    displayName: "YouTube",
    status: "disconnected",
    followers: 0,
    followerGrowthPct: 0,
    engagementRatePct: 0,
    postReach: 0,
    topPost: null,
    trend: [],
  },
  {
    channel: "tiktok",
    displayName: "TikTok",
    status: "disconnected",
    followers: 0,
    followerGrowthPct: 0,
    engagementRatePct: 0,
    postReach: 0,
    topPost: null,
    trend: [],
  },
  {
    channel: "x",
    displayName: "X (Twitter)",
    status: "disconnected",
    followers: 0,
    followerGrowthPct: 0,
    engagementRatePct: 0,
    postReach: 0,
    topPost: null,
    trend: [],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Brand mentions
// ─────────────────────────────────────────────────────────────────────────────

export const MENTIONS_TREND = makeTrend(301, 1.6, 0, 30).map((p) => ({
  ...p,
  value: Math.max(0, Math.round(p.value)),
}));

export const RECENT_MENTIONS: MockMention[] = [
  {
    id: "m1",
    source: "Google News",
    domain: "fd.nl",
    url: "https://fd.nl/example",
    title: "Dutch SMEs increasingly turn to AI automation studios",
    snippet:
      "…featuring Eleviq among a new wave of agencies blending strategic branding with AI-driven operations…",
    sentiment: "positive",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "m2",
    source: "Google News",
    domain: "marketingreport.nl",
    url: "https://marketingreport.nl/example",
    title: "Atelier Noord wins design council award after Eleviq rebrand",
    snippet:
      "The new visual system, developed in partnership with Eleviq, earned recognition for its restraint…",
    sentiment: "positive",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
  },
  {
    id: "m3",
    source: "Google News",
    domain: "techcrunch.com",
    url: "https://techcrunch.com/example",
    title: "Boutique agencies face pressure as AI automation scales",
    snippet: "…critics argue mid-tier studios will struggle to differentiate…",
    sentiment: "neutral",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 60).toISOString(),
  },
  {
    id: "m4",
    source: "Google News",
    domain: "designweek.co.uk",
    url: "https://designweek.co.uk/example",
    title: "Five branding studios redefining the SME playbook",
    snippet: "…Eleviq's spec-sheet aesthetic is a deliberate counter to soft-edge SaaS…",
    sentiment: "positive",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Reputation
// ─────────────────────────────────────────────────────────────────────────────

export const RATING_TREND = makeTrend(401, 4.6, 0.003, 90).map((p, i, arr) => ({
  // Damp the noise so the rating reads as a slow drift, not a stockchart.
  ...p,
  value: Math.min(5, 4.4 + (i / arr.length) * 0.4),
}));

export const RECENT_REVIEWS: MockReview[] = [
  {
    id: "r1",
    author: "Sander v. d. Berg",
    rating: 5,
    text: "Strategic sharpness without bullshit. Rare in this space.",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: "r2",
    author: "Marije Kuipers",
    rating: 5,
    text: "Took our brand from confused to confident in six weeks.",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(),
  },
  {
    id: "r3",
    author: "Tim O.",
    rating: 4,
    text: "Excellent strategic work. Wish the project timeline had been a touch faster.",
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Alerts
// ─────────────────────────────────────────────────────────────────────────────

export const ALERTS: MockAlert[] = [
  {
    id: "a1",
    severity: "warning",
    source: "Meta",
    title: "Instagram engagement down 22% week-over-week",
    body:
      "Engagement rate fell from 4.9% to 3.8% across the last 7 posts. Top-performing format last month (process videos) hasn't shipped this week.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    read: false,
  },
  {
    id: "a2",
    severity: "info",
    source: "Mentions",
    title: "New mention on fd.nl",
    body: "Tier-1 publication referenced Eleviq in a piece on Dutch SME automation studios.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    read: false,
  },
  {
    id: "a3",
    severity: "info",
    source: "GA4",
    title: "Organic search up 14% month-over-month",
    body: "Largest contributing query: \"premium branding agency netherlands\" (+38% clicks).",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    read: true,
  },
  {
    id: "a4",
    severity: "critical",
    source: "GA4",
    title: "Contact form submits dropped to zero yesterday",
    body:
      "No conversion events recorded between 09:00 and 23:00 local. Verify form endpoint and tag firing.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 32).toISOString(),
    read: true,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Integration statuses (Connections page + last-synced strip)
// ─────────────────────────────────────────────────────────────────────────────

export const INTEGRATION_STATUSES: MockIntegrationStatus[] = [
  {
    type: "ga4",
    status: "connected",
    lastSyncedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    lastSyncError: null,
  },
  {
    type: "search_console",
    status: "disconnected",
    lastSyncedAt: null,
    lastSyncError: null,
  },
  {
    type: "gbp",
    status: "connected",
    lastSyncedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    lastSyncError: null,
  },
  {
    type: "meta",
    status: "connected",
    lastSyncedAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    lastSyncError: null,
  },
  {
    type: "linkedin",
    status: "connected",
    lastSyncedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    lastSyncError: null,
  },
  {
    type: "youtube",
    status: "disconnected",
    lastSyncedAt: null,
    lastSyncError: null,
  },
  {
    type: "x",
    status: "disconnected",
    lastSyncedAt: null,
    lastSyncError: null,
  },
  {
    type: "tiktok",
    status: "disconnected",
    lastSyncedAt: null,
    lastSyncError: null,
  },
  {
    type: "mentions_google_news",
    status: "error",
    lastSyncedAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    lastSyncError: "RSS feed timed out (504). Will retry on next cron tick.",
  },
];

export function findIntegrationStatus(type: IntegrationType): MockIntegrationStatus {
  return (
    INTEGRATION_STATUSES.find((s) => s.type === type) ?? {
      type,
      status: "disconnected",
      lastSyncedAt: null,
      lastSyncError: null,
    }
  );
}

// Most-recent sync across all sources — drives the header strip.
export function mostRecentSyncAt(): Date | null {
  const dates = INTEGRATION_STATUSES.filter((s) => s.lastSyncedAt).map((s) =>
    new Date(s.lastSyncedAt as string).getTime(),
  );
  if (dates.length === 0) return null;
  return new Date(Math.max(...dates));
}
