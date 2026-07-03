# Amanah Finance — PRD

## Overview
Offline-first, single-organization interest-free (Qard Hasan) loan management mobile app built with Expo/React Native. No login. All data lives on-device (SQLite on native, localStorage on web preview). Cross-platform (Android, iOS, web).

## Tech Stack
- **Frontend**: Expo SDK 54, React Native 0.81, expo-router (file-based)
- **Storage**: expo-sqlite (native) with parallel web fallback (`src/db/index.web.ts`) using in-memory + localStorage — same repository API
- **PDF**: expo-print + expo-sharing (Agreements + Receipts, English + Malayalam)
- **WhatsApp**: `Linking.openURL('whatsapp://send?phone=…&text=…')` deep link with `wa.me` fallback
- **Theme**: Custom light/dark provider with Emerald-green Islamic finance palette (`src/theme/`)

## Modules Delivered
1. **Dashboard** — KPI hero card (Total Fund, Cash Available, Outstanding), stat grid, Quick Actions, Action Needed list
2. **Customers** — CRUD, search, profile with statement + loans + Call / WhatsApp deep-link
3. **Loans** — Chip-filtered list (All/Active/Overdue/Closed), detail with progress bar + payment history, auto loan number, PDF agreement, reminder WhatsApp
4. **Payments** — Record with method chips, auto-updates balance, auto-generates receipt PDF, sends "Payment Received" WhatsApp
5. **Investors** — List with % contribution, add investment / withdraw modal, transaction ledger
6. **WhatsApp Templates** — 6 seeded Islamic-tone templates with variables + live preview
7. **Bulk WhatsApp** — Filter (Today/Week/Overdue/All Active), multi-select, sequential send
8. **Reports** — Cash Report, Collection totals, Loan Register, Outstanding Report
9. **Global Search** — Customers + Loans + Receipts
10. **Settings** — Organization branding, receipt footer, theme toggle (Light/Dark/System)

## Data Model
customers, loans, payments, investors, investor_transactions, settings (kv), templates

## Seed Data
3 customers, 2 investors (₹8L fund), 3 loans (1 overdue), 2 payments, 6 WhatsApp templates.

## Future-Ready
Repository pattern isolates storage → cloud sync/multi-user drop-in later.
