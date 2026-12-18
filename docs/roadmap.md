# Implementation Roadmap

0. Foundation: Next.js, TypeScript, linting, CI, PostgreSQL schema, initial Drizzle migration, package lock and secure environment configuration committed; dashboard starter adoption remains open.
1. Identity and administration: Better Auth sign-in and protected dashboard foundation committed; staff-profile schema added; continue with staff administration, role permissions, branches, audit and system settings.
2. SACCO operations: single-member registration/list and two-stage bulk Excel member import implemented; parcel-store registration and ownership, independent service-customer registration and independent truck-owner registration/list implemented. Continue with store operator management, organisational owners and membership conversion.
3. Fleet and compliance: vehicle registration and truck-owner linkage, duplicate-normalised registration checks, vehicle status, KeNHA permit / inspection / commercial insurance metadata capture and pending-review compliance register implemented. Continue with document storage, OCR-assisted capture, QR compliance cards, ownership transfer and reminder automation.
4. Finance and communications: invoices, payments, M-Pesa, SMS, WhatsApp and expiry reminders.
5. Productivity: XLSX exports, reports and dashboards.
6. Hardening: tests, access-control review, backups, migration rehearsal, performance, accessibility and deployment.

Complete and test one vertical workflow at a time. Do not present mock data as implemented functionality.
