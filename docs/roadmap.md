# Implementation Roadmap

0. Foundation: Next.js, TypeScript, linting, CI, PostgreSQL schema, initial Drizzle migration, package lock and secure environment configuration committed; dashboard starter adoption remains open.
1. Identity and administration: Better Auth sign-in and protected dashboard foundation committed; staff-profile schema added; continue with staff administration, role permissions, branches, audit and system settings.
2. SACCO operations: single-member registration/list and two-stage bulk Excel member import implemented; parcel-store registration and ownership, independent service-customer registration and independent truck-owner registration/list implemented. Continue with store operator management, organisational owners and membership conversion.
3. Fleet and compliance: vehicle registration and truck-owner linkage, duplicate-normalised registration checks, vehicle status, KeNHA permit / inspection / commercial insurance metadata capture, pending-review compliance register, private document upload/download, image OCR draft extraction, QR verification cards, ownership transfer history and a daily reminder outbox endpoint implemented in code. PDF OCR is not enabled. Reminder delivery through SMS/WhatsApp providers remains pending.
4. Finance and communications: invoices, payments, M-Pesa, SMS and WhatsApp provider adapters, dispatch workers, delivery receipts and retry policies.
5. Productivity: XLSX exports, reports and dashboards.
6. Hardening: tests, role-based access-control review, malware scanning, retention controls, backups, migration rehearsal, persistent storage provisioning, performance, accessibility and deployment.

Complete and test one vertical workflow at a time. Do not present mock data as implemented functionality. A generated reminder outbox is not the same as sending a message.
