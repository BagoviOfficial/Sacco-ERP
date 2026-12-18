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

## Technology direction
Next.js 16 Active LTS, React 19, TypeScript, Node.js 24 LTS, PostgreSQL, Drizzle ORM, Zod and open-source UI, spreadsheet and OCR tools. Production dependencies must be stable, pinned and licence-reviewed. No canary, beta or experimental packages.

## Repository status
The initial Next.js dashboard foundation and project documentation have been committed. Dashboard figures are illustrative sample data; business modules, database connectivity, authentication and integrations are not yet implemented.

See:
- [Requirements](docs/requirements.md)
- [Architecture decisions](docs/architecture.md)
- [Open-source dependency policy](docs/dependency-policy.md)
- [Implementation roadmap](docs/roadmap.md)

## Security
Do not commit secrets, credentials, production data, identity documents or real member information. Use environment variables for secrets. Validate uploaded files, store them privately and enforce role-based access.
