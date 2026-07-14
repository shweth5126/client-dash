# Edibee Client Dashboard — PRD

## Problem statement (original)
Build a premium multi-role Client Dashboard for **Edibee – Creative Growth Agency**. Must feel like premium SaaS comparable to Linear / Stripe / Notion / Vercel. Single login, role-based UI (Admin, Team Member, Client). Two client types (Business, Creator). No mobile-app patterns — traditional web dashboard with left sidebar + top header + main content. Geist font; honey-yellow accent; rounded 18–20px cards; Lucide icons only (no emojis). Modules: Overview, Projects, Deliverables (Google Drive backed), Content Calendar, Analytics (basic + locked premium), Invoices (PDF upload to backend), Reports, Meta Ads, Brand Assets (special Creator empty state), Packages, Permissions, Users, Settings.

## User personas
- **Admin (Edibee owner / ops)**: full control over clients, packages, users, permissions, deliverables, invoices, analytics, reports.
- **Team member** (editor, writer, designer, social media, brand strategist, cinematographer): scoped access driven by permissions; only sees assigned clients.
- **Business client**: read-only premium dashboard with everything included in their package.
- **Creator client**: read-only experience with a tailored Brand Assets empty state.

## Core requirements (static)
1. JWT email/password auth, no public registration; admin-created users only.
2. Single login page; auto-redirect by role.
3. Client and Team Member access scoped to assigned/own data.
4. Dynamic packages, features and permissions (no hardcoding).
5. Locked / Hidden / No-Data / Empty / Loading states everywhere.
6. Google Drive links for media; only invoice PDFs uploaded to the server.
7. Activity logging for all major actions.
8. Premium look — Geist font, honey #F5A623 accent, white surfaces, soft shadows, 20px radii.

## What's been implemented (Feb 2026)
- **Auth**: JWT bcrypt login, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`. Role guards on every endpoint.
- **Seed data**: idempotent. Creates admin, 2 clients (Aurora business / Arjun creator), 4 packages (Starter / Growth / Scale / Creator Pro), 6 team members, ~14 deliverables, 5 projects, 8 calendar events, 5 invoices, monthly analytics + reports, 2 Meta ad campaigns, brand assets, settings, activity log.
- **Admin**: Dashboard (8 KPIs + recent clients + activity), Clients list + detail (inline edit), Packages (full CRUD + per-permission toggles), Users (per-team-member permission toggles + create user), Deliverables (filter, CRUD, Drive links), Invoices (CRUD + PDF upload), Projects, Calendar, Settings.
- **Client**: Overview (greeting, package usage with feature breakdown, KPIs, activity, upcoming work, current package), Projects, Deliverables (filter + search + Drive open), Calendar, Analytics (Recharts area/bar/pie/line with locked sections), Invoices (banner + download), Reports (browse months + PDF link), Meta Ads (cards + retention chart), Brand Assets (Drive folders + colors + fonts; creator empty state), Profile.
- **Team**: Dashboard with assigned clients + upcoming work; Clients list; shared Deliverables and Calendar (scoped).
- **Design system**: Geist font, honey accent, EdiCard / KPICard / EmptyState / LockedFeature / StatusBadge / Skeleton.
- **Testing**: 25/25 backend pytest pass; full e2e flows for all 4 roles validated.

## Prioritized backlog
### P0 (done)
- Auth, roles, seed, all primary pages.
- Locked / empty / loading states.
- PDF upload for invoices.

### P1 (next)
- Global search wired up to backend (currently the top-bar input is decorative).
- Bulk operations on tables (CSV export, multi-select).
- Object storage migration for invoice PDFs (currently local disk under `/app/backend/uploads`).
- Editable Analytics entry forms in Admin (currently seeded only).
- Reports builder in Admin (add monthly report with sections).
- Per-client permission overrides UI on the client detail page.

### P2 (nice-to-have)
- Email reports / notifications.
- Public Meta API integration for live analytics.
- Approval workflow on deliverables.
- WhatsApp share for deliverables.
- Onboarding/walkthrough for first-time clients.

## API surface (all under `/api`)
auth, users, clients, packages, deliverables, projects, calendar, invoices,
analytics, reports, meta-ads, brand-assets, activities, settings, stats/admin.

## Test credentials
See `/app/memory/test_credentials.md`.
