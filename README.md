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
- TypeScript 7, Tailwind CSS 4 and Lucide icons.
- PostgreSQL and Drizzle ORM (implementation phase).
- Open-source dashboard/UI, spreadsheet and OCR tools.

All production dependencies must be stable, exact-version pinned and licence-reviewed. No canary, beta or experimental packages.

## Repository status
The initial Next.js dashboard shell and project documentation have been committed. Dashboard figures are illustrative sample data. Database connectivity, authentication, business workflows and external integrations are not yet implemented. The Kiranism dashboard starter is selected as the open-source design foundation; the current shell is an early project-specific prototype pending full template adoption.

See [requirements](docs/requirements.md), [architecture](docs/architecture.md), [dependency policy](docs/dependency-policy.md), [data model](docs/data-model.md) and [roadmap](docs/roadmap.md).

## Security
Do not commit secrets, credentials, production data, identity documents or real member information. Use environment variables for secrets. Validate uploaded files, store them privately and enforce role-based access.
