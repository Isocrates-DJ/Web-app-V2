# Eleviq Web App

The client-facing platform for Eleviq. Paying subscribers get chat access to specialist AI agents (business strategy, offers, marketing) powered by the Anthropic API.

Built with **Next.js 14 (App Router) · TypeScript · Tailwind · Prisma + SQLite · Anthropic SDK**.

## What makes it different

Most AI products treat every chat as a blank page. Eleviq is the opposite — it's a **compounding memory platform**:

- **Business Profile** — client fills in their business once (offer, ICP, pricing, stage, positioning). Every agent reads it before answering, on every chat.
- **Decisions Log** — any agent recommendation can be saved as a tracked Decision with status (active / shipped / abandoned). Agents reference recent decisions in future chats across all 3 agents. No more re-explaining your last call.
- **Cross-agent context** — the Marketing agent sees the offer the Offer Architect built. Shared workspace, not silos.

The result: advice that's sharper in month 6 than it was in month 1. This is the core "worth-the-money" hook.

---

## Quick start (5 minutes, first time)

You only need to do this once.

### 1. Install dependencies

```bash
cd "C:/Users/Julian Peters/Desktop/Projecten/ELEVIQ Web App"
npm install
```

### 2. Set up environment variables

Copy the example file:

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:

- **`ANTHROPIC_API_KEY`** — get one at https://console.anthropic.com (add credits)
- **`SESSION_SECRET`** — run this to generate one:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
  Paste the output as the value.

The other variables have sensible defaults.

### 3. Initialize the database

```bash
npm run db:push
```

This creates `prisma/dev.db` (SQLite file) with all the tables.

> **Already ran this before?** Run it again — this version added `BusinessProfile` and `Decision` tables. `db:push` is safe: it applies new columns/tables without dropping existing data.

### 4. Run the app

```bash
npm run dev
```

Open http://localhost:3000 — you'll see the landing page.

- Click **Start free** to create an account
- Log in and try one of the agents
- Free accounts get 5 messages/month; Pro gets 100

---

## Turning a user into Pro (while Stripe is stubbed)

For v1, Stripe is intentionally **not wired up** — so the Pro flag is flipped manually in the database. There are two ways:

**Option A — Prisma Studio (visual):**
```bash
npm run db:studio
```
Opens a web UI at http://localhost:5555. Find the user → set `isPro` to `true` → save.

**Option B — Terminal:**
```bash
npx prisma db execute --stdin <<< "UPDATE User SET isPro = 1 WHERE email = 'someone@example.com';"
```

When you're ready to add Stripe, see `TODO — Stripe` below.

---

## How the agents work

Each agent is a Markdown file with a full system prompt, stored in `src/lib/agents/prompts/`:

- `business-strategy-advisor.md` — the Business Strategy Advisor
- `offer-architect.md` — the Offer Architect
- `marketing-content-strategist.md` — the Marketing & Content Strategist

The config (name, tagline, example starters, card color) lives in `src/lib/agents/index.ts`. To tweak an agent's personality, edit the `.md` file. To add a new agent, drop a new `.md` file and add an entry to the `AGENTS` array.

These prompts are adapted from your Claude-Code skills but stripped of Eleviq-specific context so they advise the *client's* business, not yours. You can edit them freely — they're just Markdown.

---

## Project structure

```
src/
├── app/
│   ├── page.tsx                         # Landing page
│   ├── login/ signup/ pricing/          # Public pages
│   ├── dashboard/
│   │   ├── layout.tsx                   # Auth-gated shell
│   │   ├── page.tsx                     # Agents + usage + profile + decisions overview
│   │   ├── profile/page.tsx             # Business profile form
│   │   ├── decisions/page.tsx           # Decisions log
│   │   └── agents/[slug]/page.tsx       # Chat UI with sidebar history
│   └── api/
│       ├── auth/                        # signup, login, logout
│       ├── chat/[slug]/route.ts         # Streaming Claude chat
│       ├── profile/route.ts             # PUT business profile
│       └── decisions/                   # GET/POST list, PATCH/DELETE one
├── components/                          # NavBar, ChatWindow, ProfileForm, DecisionList, etc.
└── lib/
    ├── db.ts                            # Prisma singleton
    ├── auth.ts                          # bcrypt + JWT cookie sessions
    ├── rate-limit.ts                    # Monthly message quota
    ├── context.ts                       # Builds the profile+decisions system-prompt block
    └── agents/
        ├── index.ts                     # Agent config
        └── prompts/*.md                 # System prompts
```

## How the context injection works

Every chat request builds a runtime system prompt:

```
<base agent prompt, from src/lib/agents/prompts/*.md>

---

## User's business context
<formatted fields from BusinessProfile>

---

## Recent decisions from the user's workspace
<last 5 active Decisions across all agents>
```

See `src/lib/context.ts`. If the user hasn't filled in their profile yet, a nudge is injected telling the agent to ask 2–3 context questions and suggest completing the profile. This keeps the first-time experience useful, not awkward.

---

## Deploying to production

### 1. Swap SQLite for Postgres

Edit `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Set `DATABASE_URL` to a managed Postgres URL. Good free/cheap options:
- [Neon](https://neon.tech) (generous free tier)
- [Supabase](https://supabase.com)
- Vercel Postgres

Run `npm run db:push` to create tables.

### 2. Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Add the same env vars (`ANTHROPIC_API_KEY`, `SESSION_SECRET`, `DATABASE_URL`, etc.) in the Vercel dashboard.

### 3. Point your domain

Add `eleviq.com` (or whatever) in Vercel's Domains settings.

---

## TODO — Stripe integration

This is the next obvious upgrade. The structure is already in place — `User.isPro` is the flag the rest of the app reads. To wire Stripe:

1. `npm install stripe`
2. Create products/prices in the Stripe dashboard (e.g. "Eleviq Pro — €29/mo")
3. Add two routes:
   - `POST /api/stripe/checkout` — creates a Checkout session, redirects the user to Stripe
   - `POST /api/stripe/webhook` — handles `checkout.session.completed` → sets `isPro = true`, and `customer.subscription.deleted` → sets `isPro = false`
4. Replace the `/signup` or `/pricing` CTA buttons for Pro with a call to `/api/stripe/checkout`
5. Add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` to `.env.local`

Keep it dead-simple for v1: one Pro tier, monthly billing. Tiers come later if you actually need them.

---

## TODO — Courses

You mentioned wanting to bundle courses. Two realistic paths:

- **Cheap/fast:** embed a Notion page or a Sanity-hosted markdown site behind a `isPro` gate at `/courses`.
- **Proper:** add a `Course` / `Lesson` model to Prisma + a simple video-per-lesson UI. ~1 session of work when you're ready.

Don't build this until you have a real course to publish — empty courses tab hurts the premium signal.

---

## What's intentionally NOT in v1

- Password reset emails (needs email provider — SendGrid/Postmark — add when first user asks)
- Team accounts / multi-user workspaces (not needed for SME solo buyers)
- Admin dashboard (you have Prisma Studio; that's enough)
- Conversation deletion (low priority — users can start new ones)
- File uploads (can add later if an agent needs document context)

These are deliberate cuts to keep v1 shippable. Add them when a real user asks, not before.
