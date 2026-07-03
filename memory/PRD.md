# Amanah Finance - Product Requirements Document

## Overview
Amanah Finance is an **offline-first, single-organization** interest-free (Qard Hasan) loan management mobile application built with Expo (React Native). Designed for community-based Islamic microfinance operations that require zero-internet functionality on a single device.

## Core Principles
- **No authentication** — single-device usage
- **100% offline** — all data stored locally (SQLite on native, in-memory + localStorage on web preview)
- **Islamic finance semantics** — interest-free loans, Islamic greetings in WhatsApp templates
- **Currency: INR** (₹) with Indian formatting (Lakhs, Crores)

## Tech Stack
- Expo SDK 54, React Native 0.81, expo-router
- Storage: `expo-sqlite` (native) / in-memory + localStorage (web)
- PDF: `expo-print` + `expo-sharing`
- WhatsApp: `Linking` deep link (no API required)
- Theme: Custom light/dark system with emerald palette
- Icons: `@expo/vector-icons` (Ionicons)

## Data Model
- **Customer** — customerCode, name, phone, whatsappNumber, address, occupation, photo
- **Loan** — loanNumber, customerId, principalAmount, balanceAmount, issueDate, dueDate, status, purpose, guarantor, agreementLanguage
- **Payment** — receiptNumber, loanId, amount, paymentMethod, remarks
- **Investor** — name, phone, contribution
- **InvestorTransaction** — investment / withdrawal
- **Template** — WhatsApp templates by category
- **Settings** — organization name, phone, address, receipt footer, theme

## Screens
1. **Dashboard** — Total Fund hero, KPIs (today's/monthly collection, active/overdue/closed loans, customers), Quick Actions, Action Needed (overdue)
2. **Customers** — Searchable list, add/edit, profile with loan history, WhatsApp/Call actions
3. **Loans** — Filter chips (All/Active/Overdue/Closed), progress bar, PDF agreement, reminder
4. **Payments** — Record payment with method, auto-generate PDF receipt, WhatsApp confirmation
5. **Investors** — List with fund contribution %, add investment/withdrawal transactions
6. **Templates** — WhatsApp template manager, 10 categories, variable insertion `{customer_name}`, live preview
7. **Bulk WhatsApp** — Send reminders to Today/Week/Overdue/All Active customers
8. **Reports** — Cash report, collection (today/month/all-time), loan register, outstanding
9. **Global Search** — Search customers, loans, receipts by name/phone/number
10. **Settings** — Organization branding, theme (light/dark/system), receipt footer

## WhatsApp Integration
Uses `whatsapp://send?phone=...&text=...` deep link with `https://wa.me/` fallback. Six default templates seeded with variable substitution.

## PDF Generation
- Interest-free loan agreements in English + Malayalam
- Payment receipts with organization branding
- Local generation via `expo-print`, share via `expo-sharing`

## Currency
INR only. `formatCurrency` uses `toLocaleString('en-IN')`. `formatCurrencyShort` uses ₹, K, L (Lakh), Cr (Crore).

## Design
Emerald green brand (#047857 light / #10B981 dark), Plus Jakarta Sans typography, rounded cards with soft shadows, Material 3-inspired premium banking feel.
