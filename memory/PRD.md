# AdScope · AI-Powered Ad Campaign Analyzer — PRD

## Original Problem Statement
Build a web application that accepts advertising campaign data and uses AI to analyze performance and generate actionable optimization recommendations. Required: User auth (register/login/logout), Campaign data input (form + CSV upload, fields: name/platform/impressions/clicks/conversions/spend/date range), Dashboard with CTR/CPC/CPA/ROAS, AI-powered written analysis (summary + underperformers + optimization suggestions + prioritized actions), Analysis history. Bonus: CSV bulk upload, comparison charts, PDF export.

## User Choices
- Stack: FastAPI + React + MongoDB + JWT auth
- LLM: Anthropic Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) via Emergent Universal LLM Key
- All bonus features included (CSV upload, comparison charts, PDF export)
- Design: Modern dark Linear/Vercel-style analytics dashboard

## Architecture
- **Backend** (`/app/backend/server.py`) — FastAPI, motor (async MongoDB), JWT (`pyjwt`), bcrypt, `emergentintegrations.LlmChat` with Anthropic provider.
- **Frontend** (`/app/frontend/src`) — React 19, React Router 7, Recharts, Tailwind, shadcn/ui (sonner toaster), Phosphor icons, jsPDF, Framer Motion.
- **Auth** — JWT in `localStorage` (`adscope_token`), Bearer header via axios interceptor.
- **Data model** — `users`, `campaigns` (with computed ctr/cpc/cpa/roas), `analyses` (with snapshot of campaigns + parsed AI sections).

## Personas
- Performance-marketing manager auditing multi-platform spend.
- Solo founder optimizing self-managed ad accounts.
- Agency analyst preparing client reports.

## Implemented (2026-02)
- JWT auth: register / login / me / logout (frontend AuthContext)
- Campaigns: create, list, get, delete, CSV bulk upload (with column validation + per-row error reporting)
- Dashboard: aggregate KPIs (CTR/CPC/CPA/ROAS) + per-platform breakdown table + Spend-vs-Revenue bar chart + Conversion-mix pie
- AI Analyses: Claude Sonnet 4.5 generates structured JSON (summary, underperformers, suggestions, prioritized P0/P1/P2 actions)
- Analysis detail page: AI summary in animated "tracing beam" card, KPI cards, campaign comparison bar chart, underperformers, suggestions, prioritized action items, PDF export via jsPDF
- Analysis history list with delete
- Filtering + search on campaigns table; deletion
- Landing page, dark Linear/Vercel design system with Cabinet Grotesk + Satoshi + IBM Plex Mono fonts

## Backlog
- **P1**: Campaign edit, before/after comparison view between two analyses, date-range time-series charts (we currently store start/end but don't plot daily trends).
- **P2**: Replace native `<select>` in NewCampaign with shadcn Select for visual consistency. Team workspaces. Direct API connectors (Meta/Google Ads/TikTok). Email scheduled audits. Dark↔light theme toggle.

## Test Credentials
- See `/app/memory/test_credentials.md`
- Pre-seeded: `smoketest@example.com` / `secret123`
