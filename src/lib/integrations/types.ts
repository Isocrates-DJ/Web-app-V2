// Shared types for the multi-source performance dashboard.
// Each provider (GA4, Meta, Search Console, ...) implements `Adapter`.

export type IntegrationType =
  | "ga4"
  | "search_console"
  | "gbp" // Google Business Profile
  | "meta" // Facebook + Instagram via Graph API
  | "linkedin"
  | "youtube"
  | "x"
  | "tiktok"
  | "mentions_google_news";

export type IntegrationCategory = "website" | "search" | "social" | "reviews" | "mentions";

export type IntegrationStatus = "connected" | "disconnected" | "error" | "pending";

export type AuthMethod = "oauth" | "service_account" | "api_key" | "none";

export type Channel =
  | "overall"
  | "facebook"
  | "instagram"
  | "linkedin"
  | "x"
  | "tiktok"
  | "youtube";

// Canonical metric keys. Each adapter normalizes its native fields onto this set.
// New keys are added here so the rules engine and UI can reason about them centrally.
export type MetricKey =
  // website
  | "sessions"
  | "users"
  | "pageviews"
  | "bounce_rate"
  | "avg_session_duration"
  | "conversions"
  // search
  | "search_clicks"
  | "search_impressions"
  | "search_ctr"
  | "search_position"
  // social
  | "followers"
  | "follower_growth"
  | "post_reach"
  | "engagement_rate"
  // reviews
  | "review_rating"
  | "review_count"
  // mentions
  | "mention_count"
  | "mention_sentiment_score";

export interface NormalizedMetric {
  metricKey: MetricKey;
  channel?: Channel;
  value: number;
  unit?: "count" | "percent" | "rating" | "currency" | "seconds";
  dimensions?: Record<string, string | number | null>;
  periodStart: Date;
  periodEnd: Date;
}

export interface NormalizedMention {
  source: string;
  externalId?: string;
  url: string;
  domain?: string;
  title: string;
  snippet?: string;
  author?: string;
  sentiment?: "positive" | "neutral" | "negative";
  publishedAt: Date;
}

export interface SyncContext {
  integrationId: string;
  workspaceId: string;
  // Decrypted credentials from `Integration.credentialsEncrypted`. `null` for service-account/RSS adapters.
  credentials: Record<string, unknown> | null;
  // Free-form per-source config (propertyId, accountId, ...) — mirror of `Integration.settings`.
  settings: Record<string, unknown>;
  // Caller-defined window. Adapters should respect this; they may bucket internally.
  since: Date;
  until: Date;
}

export interface SyncResult {
  metrics: NormalizedMetric[];
  mentions: NormalizedMention[];
  // Optional human-readable note surfaced as `Integration.lastSyncError = null` info, e.g. partial sync.
  warning?: string;
}

export interface ConnectStartContext {
  workspaceId: string;
  redirectUri: string;
}

export interface ConnectFinishContext {
  workspaceId: string;
  // OAuth code, or the API-key payload submitted from the form.
  payload: Record<string, unknown>;
  redirectUri: string;
}

export interface ConnectStartResult {
  // Where the browser should be sent next (OAuth consent URL, or the same page if no redirect needed).
  redirectTo?: string;
  // Encrypted state to round-trip through OAuth.
  state?: string;
}

export interface ConnectFinishResult {
  credentials: Record<string, unknown>;
  settings?: Record<string, unknown>;
}

export interface Adapter {
  type: IntegrationType;
  category: IntegrationCategory;
  displayName: string;
  // One-line caption shown on the Connections tile.
  description: string;
  authMethod: AuthMethod;
  defaultSyncIntervalMinutes: number;
  // Link to the provider's API docs — surfaced in the UI when a sync errors.
  docsUrl: string;
  // Whether this source contributes per-channel rows (drives the Social compare toggle).
  channels?: Channel[];

  startConnect(ctx: ConnectStartContext): Promise<ConnectStartResult>;
  finishConnect(ctx: ConnectFinishContext): Promise<ConnectFinishResult>;
  validate(ctx: SyncContext): Promise<{ ok: boolean; error?: string }>;
  sync(ctx: SyncContext): Promise<SyncResult>;
  disconnect(ctx: SyncContext): Promise<void>;
}
