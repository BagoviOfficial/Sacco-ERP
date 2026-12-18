# SACCO ERP

**Transport SACCO Management & Enterprise Resource Planning System**  
Developed by **BAGOVI TECHNOLOGIES**.

SACCO ERP is a new, independent Next.js implementation of the capabilities specified for NHTSMSv2. It is maintained in this repository and does not replace or modify the NHTSMSv2 repository.

## Product principles
- **KISS:** straightforward architecture and business logic.
- **Open source first:** use actively maintained open-source modules with compatible licences.
- **Reuse before build:** prefer established libraries and extensions over custom infrastructure.
- **Human approval:** OCR extracts information; it does not authenticate documents or approve legal compliance.
- **Data integrity:** membership, parcel-store operation, vehicle ownership and service access are independent relationships.

## Core modules
Dashboard and administration; people and membership; parcel stores; external service customers and truck owners; fleet; KeNHA, inspection and commercial insurance compliance; OCR-assisted field extraction; billing and payments; M-Pesa; SMS and WhatsApp; QR compliance cards; staff and permissions; reports and bulk Excel import; dynamic configuration and audit history.

## Important business rules
- Membership is optional and is not a prerequisite for purchasing SACCO services.
- A member may operate a parcel store without owning a vehicle.
- Truck owners may be non-members and may later join without duplicate person/customer records.
- Vehicle compliance records belong to vehicles, not memberships.
- OCR extracts fields such as registration numbers, policy numbers and dates. Staff review and approve the extracted information.

## Technology baseline
- Next.js 16 Active LTS and React 19.
- Node.js 26 Active LTS.
- TypeScript 6.0.3, Tailwind CSS 4 and Lucide icons. TypeScript 6 is pinned for compatibility with the current Next.js ESLint peer range; TypeScript 7 will be adopted when the framework toolchain supports it.
- PostgreSQL and Drizzle ORM (implementation phase).
- Open-source dashboard/UI, spreadsheet and OCR tools.

All production dependencies must be stable, exact-version pinned and licence-reviewed. No canary, beta or experimental packages.

## Local development

1. Install Node.js 26 LTS and PostgreSQL.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Generate `BETTER_AUTH_SECRET` with `openssl rand -base64 32`.
4. Install packages with `npm install`.
5. Apply the committed Drizzle migration with `npm run db:migrate`. Run `npm run db:generate` only after changing the schema.
6. Create the first administrator with `npm run auth:create-admin -- --email admin@example.com --name "SACCO Administrator"`. The CLI prompts for a password when omitted.
7. Start the application with `npm run dev`.

Public sign-up is disabled. Administrator accounts must be provisioned deliberately. Keep the database and auth secrets private.

## First operational workflow

The authenticated membership workspace supports single-member registration and a recent-members list. It reuses a person record when the supplied phone/email matches exactly, rejects ambiguous matches and prevents a person from receiving a second membership record. New membership records begin in PENDING status. Bulk Excel registration is the next planned enhancement.

## Repository status
The initial Next.js dashboard shell and project documentation have been committed. Dashboard figures are illustrative sample data. The Better Auth sign-in foundation and protected dashboard route are now implemented in code. The initial PostgreSQL schema, Drizzle migration and npm lockfile are committed. The migration has not yet been applied to a live SACCO database, and authentication still needs an integration test against PostgreSQL. Business workflows and external integrations are not yet implemented. The Kiranism dashboard starter is selected as the open-source design foundation; the current shell is an early project-specific prototype pending full template adoption.

See [requirements](docs/requirements.md), [architecture](docs/architecture.md), [dependency policy](docs/dependency-policy.md), [data model](docs/data-model.md) and [roadmap](docs/roadmap.md).

## Security
Do not commit secrets, credentials, production data, identity documents or real member information. Use environment variables for secrets. Validate uploaded files, store them privately and enforce role-based access.
