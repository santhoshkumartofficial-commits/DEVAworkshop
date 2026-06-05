# G. DEVA ANTHONI VEHICLES — Workshop Management

## Problem Statement
Vehicle workshop management web app for *G. DEVA ANTHONI VEHICLES* (Tinkering · Painting · Body Building for Leyland & Tata heavy commercial vehicles). The user originally requested Django + MySQL; platform stack is **FastAPI + React + MongoDB** (non-negotiable).

## Personas
- **Admin** — full CRUD, can delete records, sees all reports.
- **Staff** — operational entry (vehicles, complaints, bills, attendance), no delete.

## Architecture
```
/app/backend/server.py        # FastAPI + Motor + JWT (all routes /api/*)
/app/backend/tests/           # pytest suite (20 cases)
/app/frontend/src/
  ├─ App.js                   # router
  ├─ lib/api.js               # axios + dav_token Bearer
  ├─ contexts/AuthContext.jsx
  ├─ components/{Layout,PageHeader,ProtectedRoute,StatusBadge,Sidebar,ui/*}
  └─ pages/                   # 12 pages
```
- Auth: JWT (HS256) — token stored in `localStorage` under key `dav_token`.
- On backend startup: `seed_users()` + `seed_demo_data()` populate admin/staff + 5 employees, 4 vehicles, 6 parts, 4 complaints, 2 bills, 5 expenses.

## Implemented (Feb 2026)
- ✅ Auth (admin / staff roles, JWT, role-gated delete)
- ✅ Dashboard (counts + monthly income/expense + recent complaints)
- ✅ Employees CRUD
- ✅ Attendance (Present/Absent/Half-Day, upsert per employee+date)
- ✅ Vehicles CRUD + search + history endpoint
- ✅ Complaints CRUD + mechanic assignment + status workflow
- ✅ Spare Parts CRUD + auto-decrement on bill creation
- ✅ Bills: line items (services + parts), labour, advance, payment, bill# `DAV-YYYY-NNNN`
- ✅ BillView: branded invoice + Print/Save-PDF (window.print) + WhatsApp share (wa.me)
- ✅ Expenses CRUD (Fuel/Salary/Spare Purchase/Workshop/Electricity)
- ✅ Reports (daily/weekly/monthly: income, expense, spare usage, expense-by-type)
- ✅ Pytest backend suite (20/20 passing)
- ✅ End-to-end Playwright verification of all critical flows

## Backlog (P1)
- Export reports to CSV/Excel
- Rate-limit / brute-force protection on `/api/auth/login`
- Refactor `server.py` (760 lines) into routers (auth, employees, vehicles, bills, etc.)
- Use part_id (not name) when decrementing stock on bill creation
- Add charts (income vs expense trend) to dashboard

## Backlog (P2)
- Optional richer seed (more vehicles/bills in current month for demo) — user opted to skip for now
- Multi-language (Tamil) UI toggle
- Customer SMS reminders on pending bills
- Photo upload per complaint (damage proof)

## Test Credentials
See `/app/memory/test_credentials.md`.

## Last Test Run
`/app/test_reports/iteration_1.json` — 100% pass (backend 20/20, frontend all flows).
