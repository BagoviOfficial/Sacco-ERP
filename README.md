# SACCO ERP

**Transport SACCO Management & Enterprise Resource Planning System**  
Developed by **BAGOVI TECHNOLOGIES**.

SACCO ERP is a new, independent Next.js implementation of the capabilities previously specified for NHTSMSv2. It is maintained in this repository and does not replace or modify the NHTSMSv2 repository.

## Product principles

- **KISS:** keep the architecture and business logic straightforward.
- **Open source first:** use actively maintained open-source modules with compatible licences; record and review dependencies before adoption.
- **Reuse before build:** prefer established libraries and extensions over custom infrastructure.
- **Human approval:** document OCR extracts information; it does not authenticate documents or approve legal compliance.
- **Data integrity:** a person may be a SACCO member, a parcel-store operator, a truck owner, a service customer, or several of these independently.

## Core modules

1. Dashboard and administration
2. People, membership and member subscriptions
3. Parcel stores and branch operations
4. External service customers and truck owners
5. Fleet and vehicle ownership
6. Compliance: KeNHA permits, vehicle inspections and commercial truck insurance
7. Compliance document upload and OCR-assisted field extraction
8. Billing, invoices and payment records (including M-Pesa integration)
9. SMS and WhatsApp notifications
10. QR vehicle compliance cards
11. Staff, roles and permissions
12. Reports, PDF/Excel exports and bulk member import
13. Dynamic system configuration and audit history

## Important domain rules

- Membership is optional and is not a prerequisite for purchasing SACCO services.
- Truck ownership is independent of SACCO membership.
- Members may operate parcel stores without owning vehicles.
- A person can hold multiple roles (for example, member + truck owner + parcel-store operator).
- An external truck owner can later become a member without creating a duplicate person/customer record.
- Vehicle compliance records belong to vehicles, not to membership records.
- OCR extracts only useful fields such as registration numbers, policy/permit numbers, issue dates and expiry dates. Staff review and approve extracted data.

## Technology direction

- Next.js App Router, TypeScript and React
- Node.js Active LTS
- PostgreSQL
- A maintained open-source ORM and validation library
- Open-source dashboard/UI components
- Open-source spreadsheet processing for XLSX import/export
- Open-source OCR and PDF text extraction, with scanned-document OCR as a fallback
- Provider adapters for M-Pesa, SMS and WhatsApp

Exact dependency versions are to be pinned and reviewed at implementation time. Stable releases only; no canary, beta or experimental dependencies in production.

## Development status

This repository is the independent SACCO ERP project. The initial project specification and architecture are being established before the business modules are implemented.

See:
- [Project requirements](docs/requirements.md)
- [Architecture decisions](docs/architecture.md)
- [Open-source dependency policy](docs/dependency-policy.md)
- [Data model](docs/data-model.md)
- [Implementation roadmap](docs/roadmap.md)

## Security and privacy

Do not commit secrets, credentials, production data, identity documents or real member information. Use environment variables for secrets. Restrict uploaded files, validate their type and size, store them outside public web paths, and enforce role-based access to documents and personal data.

## Licence

Project source licensing will be declared by the repository owner before public distribution. Third-party dependencies retain their own licences and notices.
