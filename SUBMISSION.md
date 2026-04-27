# AdScope · AI-Powered Ad Campaign Analyzer — Submission Package

> AdScope is a full-stack web application that ingests advertising campaign data (Facebook, Google, TikTok), computes core performance metrics, and uses **Anthropic Claude Sonnet 4.5** to generate written, prioritized optimization plans.

---

## 1. Live Working System

### Live URL (Preview — already accessible)
**https://b1f0626f-bdda-486b-921c-778dd6bdc78c.preview.emergentagent.com**

> This URL is publicly reachable, runs on a Kubernetes-backed cloud container (Emergent), and is connected to a MongoDB database that persists users, campaigns, and AI analyses.

### Deployment-ready
The Emergent deployment agent ran a full health check and reported **PASS** — no blockers. To publish to a production domain, click **Deploy** inside the Emergent UI; the resulting URL can replace the preview link above.

### Pre-seeded test account
- **Email**: `smoketest@example.com`
- **Password**: `secret123`

You can also register a fresh account via the **Get Started** button on the landing page.

---

## 2. Written Explanation

### Problem
Performance marketers run campaigns across Facebook, Google, and TikTok and waste hours pulling reports, computing CTR/CPC/CPA/ROAS, and writing optimization briefs by hand. AdScope automates the audit: upload campaign metrics → get a written, prioritized action plan in seconds.

### What it does
| Capability                | Detail                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------- |
| User authentication       | Register / Login / Logout (JWT-based, bcrypt password hashing)                          |
| Campaign data input       | Manual form **and** CSV bulk upload                                                     |
| KPI dashboard             | Aggregate **CTR, CPC, CPA, ROAS** + per-platform breakdown + Spend-vs-Revenue + pie     |
| AI analysis               | Claude Sonnet 4.5 returns structured JSON: summary, underperformers, suggestions, P0/P1/P2 actions |
| Analysis history          | All analyses persisted; revisit, compare, delete                                        |
| **Bonus**: CSV upload     | Validates columns, reports per-row errors, computes metrics on insert                   |
| **Bonus**: comparison chart | Bar chart comparing each campaign's spend vs revenue inside the analysis report       |
| **Bonus**: PDF export     | One-click client-side export via jsPDF                                                  |

### Tech stack & tools
- **Backend**: FastAPI (Python 3.11), `motor` async MongoDB driver, `pyjwt`, `bcrypt`, `emergentintegrations.LlmChat` (talks to Anthropic Claude Sonnet 4.5 via the Emergent Universal LLM Key).
- **Frontend**: React 19, React Router 7, Tailwind CSS, shadcn/ui (sonner toasts), Recharts (charts), Phosphor Icons, Framer Motion (micro-interactions), jsPDF (PDF export), papaparse-friendly CSV upload.
- **Database**: MongoDB collections — `users`, `campaigns`, `analyses`.
- **Design system**: Custom dark "Linear/Vercel" archetype — Cabinet Grotesk + Satoshi + IBM Plex Mono fonts, 1px-grid layouts, animated tracing-beam border around the AI summary card, ASCII-style pulse-line loaders, 4-color chart palette (#3377FF / #8855FF / #00C566 / #FF9900).
- **Hosting**: Emergent platform (Kubernetes-managed cloud container). Backend on `:8001`, frontend on `:3000`, ingress routes `/api/*` to backend.

### Architecture & logic
```
┌────────────┐   HTTPS /api/*     ┌──────────────────┐    motor     ┌──────────┐
│  React UI  │ ─────────────────▶ │  FastAPI server  │ ───────────▶ │ MongoDB  │
│ (Recharts) │ ◀───────────────── │  + JWT middleware│ ◀─────────── │          │
└────────────┘   JSON              │                 │              └──────────┘
                                  │   LlmChat ──────┼──▶ Anthropic Claude Sonnet 4.5
                                  └──────────────────┘     (Emergent Universal Key)
```

#### Backend flow
1. **Auth** — `POST /api/auth/register|login` returns a signed JWT (`HS256`, 7-day expiry). `Authorization: Bearer …` is required for all protected routes.
2. **Campaign create** — On insert we compute `ctr = clicks/impressions·100`, `cpc = spend/clicks`, `cpa = spend/conversions`, `roas = revenue/spend` and persist them so the dashboard renders without recomputation.
3. **CSV bulk upload** — `csv.DictReader` parses the multipart upload, validates required columns, coerces numeric fields, and returns `{inserted, errors[]}` so the UI can surface row-level errors.
4. **AI analysis** — `POST /api/analyses` receives `campaign_ids[]`, fetches them (scoped to the user), aggregates metrics, builds a structured prompt, and asks Claude Sonnet 4.5 to return **JSON only** matching a strict schema:
   ```json
   {
     "summary": "...",
     "underperformers": [{"campaign", "issue", "metric"}],
     "suggestions": [{"category", "title", "detail"}],
     "action_items": [{"priority": "P0|P1|P2", "action", "expected_impact"}]
   }
   ```
   The response is parsed (with a tolerant JSON extractor for stray fences), stored alongside a snapshot of the analyzed campaigns, and returned to the client.
5. **History & deletion** — `GET /api/analyses` and `/api/analyses/{id}` are user-scoped; deletion is hard.

#### Frontend flow
1. `AuthContext` keeps the JWT in `localStorage` (`adscope_token`); axios interceptor injects it on every request.
2. `Protected` wraps app routes; redirects to `/login` if no user. `PublicOnly` redirects authenticated users away from `/login`/`/register`.
3. The dashboard fetches `/api/dashboard/summary` for aggregate KPIs + per-platform stats; charts are rendered with Recharts and hidden Cartesian grid lines per the dark design system.
4. The new-analysis page lets the user pick which campaigns to audit; the request fires while a "pulse-line" loader signals AI activity. On success, the user navigates to a detail page with the full structured report and an **Export PDF** button.

### Security & quality
- Bcrypt-hashed passwords; JWT with secret stored only in `.env`.
- All Mongo reads exclude `_id` (`{"_id": 0}` projection) and use Pydantic response models.
- No third-party data leaks: campaigns and analyses are filtered by `user_id` on every query.
- Backend tested with **24 pytest cases** (auth, CRUD, multi-tenant isolation, CSV validation, live Claude call) — all passing.
- Frontend smoke-tested end-to-end via Playwright, including the AI generation + PDF export flow.

---

## 3. Video Walkthrough Script (≈ 3 minutes)

Use this script when recording the video. Each section maps to a screen of the app.

### 0:00 — Intro (15s)
> "Hi, this is AdScope — an AI-powered ad-campaign analyzer. Marketers upload Facebook, Google, and TikTok campaign data and get a written optimization plan generated by Claude Sonnet 4.5. The whole stack is FastAPI + React + MongoDB."

### 0:15 — Landing page
- Open the live URL.
- Highlight the headline ("Analyze ad performance. Get optimization plans written by AI.") and the three feature tiles.

### 0:25 — Sign up / Sign in (20s)
- Click **Get Started**, fill in name / email / password, hit **Create account**.
- Mention: "Custom JWT auth with bcrypt password hashing — no third-party identity provider needed."

### 0:45 — Add a campaign manually (25s)
- Sidebar → **Campaigns** → **New campaign**.
- Fill: `Spring Sale - US`, platform Facebook, 120000 impressions, 3200 clicks, 180 conversions, $1800 spend, $5400 revenue, dates.
- Save → land on Campaigns list — point out CTR/CPC/CPA/ROAS computed instantly.

### 1:10 — Bulk CSV upload (25s)
- Click **Bulk Upload** → **Download example** → re-upload the same file.
- Show the success toast and the import summary card.
- Mention column validation and per-row error reporting.

### 1:35 — Dashboard (20s)
- Click **Dashboard**.
- Walk through the four KPI cards (CTR, CPC, CPA, ROAS), the Spend-vs-Revenue bar chart, the conversion-mix pie, and the per-platform breakdown table.

### 1:55 — Run AI Analysis (45s)
- Click **Run AI Analysis** (top-right or sidebar).
- Click **Select all**, give it a title (e.g., "Q1 Audit"), click **Generate AI Analysis**.
- While the pulse-line loader is running, mention: "This is a real call to Claude Sonnet 4.5 via the `emergentintegrations` library — usually returns in 8-15 seconds."
- When the report renders, show:
  - The AI Summary card (animated tracing-beam border).
  - The four KPI cards.
  - The campaign-comparison bar chart.
  - The Underperformers section (red).
  - The Optimization Suggestions section (yellow).
  - The Prioritized P0/P1/P2 Action Items.

### 2:40 — PDF export (10s)
- Click **Export PDF** — open the downloaded file briefly to show the formatted report.

### 2:50 — Analysis history (10s)
- Click **AI Analyses** in the sidebar to show the saved report list — mention "every analysis is persisted in MongoDB so the team can revisit and compare over time."

### 3:00 — Outro
> "All seeded data is stored in MongoDB, the LLM analyses are saved server-side for history, and the app is deployed on Emergent. Thanks for watching!"

---

## Repository / file map (for reviewers)
```
/app
├── backend/
│   ├── server.py                # All FastAPI routes & LLM call
│   ├── tests/backend_test.py    # 24 pytest cases
│   └── .env                     # MONGO_URL, JWT_SECRET, EMERGENT_LLM_KEY
├── frontend/src/
│   ├── App.js                   # Routes + AuthContext provider
│   ├── context/AuthContext.js
│   ├── lib/{api,format}.js
│   ├── components/{AppShell,KpiCard}.js
│   └── pages/
│       ├── Landing.js
│       ├── Login.js / Register.js
│       ├── Dashboard.js
│       ├── Campaigns.js / NewCampaign.js / CSVUpload.js
│       └── Analyses.js / NewAnalysis.js / AnalysisDetail.js
├── memory/
│   ├── PRD.md
│   └── test_credentials.md
└── design_guidelines.json       # Source of truth for the UI design system
```

---

## What's intentionally out of scope (for honesty)
- Third-party ad-platform connectors (Meta/Google/TikTok APIs) — input is via form/CSV.
- Daily time-series charts — current MVP shows aggregate / per-campaign comparisons only.
- Team workspaces — single-user accounts only.
- Editing existing campaigns — delete + re-create for now.

These are tracked in `/app/memory/PRD.md` under the P1/P2 backlog.
