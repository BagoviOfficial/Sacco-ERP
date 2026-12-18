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
- PostgreSQL and Drizzle ORM.
- read-excel-file and write-excel-file for XLSX parsing and generation. Both are MIT-licensed packages with active upstream releases; exact versions are pinned in package.json.
- All production dependencies must be stable, exact-version pinned and licence-reviewed. No canary, beta or experimental packages.

## Local development
1. Install Node.js 26 LTS and PostgreSQL.
2. Copy .env.example to .env.local and set DATABASE_URL.
3. Generate BETTER_AUTH_SECRET with openssl rand -base64 32.
4. Install packages with npm install.
5. Apply the committed Drizzle migration with npm run db:migrate. Run npm run db:generate only after changing the schema.
6. Create the first administrator with npm run auth:create-admin -- --email admin@example.com --name "SACCO Administrator". The CLI prompts for a password when omitted.
7. Start the application with npm run dev.

## Member registration
The authenticated membership workspace supports single-member registration and bulk Excel registration. Administrators download the XLSX template, complete it offline, and upload it for validation. The preview identifies invalid rows and duplicates against both the workbook and existing database records. Confirmation revalidates the submitted data and creates all memberships in one database transaction; a failed confirmation does not partially import the batch. New memberships begin in PENDING status. The workbook is limited to 5 MB and 500 member rows. Only the .xlsx format is accepted.

The import supports matching an existing person by exact phone or email when that person has no membership yet. Ambiguous matches and existing members are rejected for manual resolution. Branch assignment is optional and uses an existing branch code.

## Repository status
The project includes the Next.js dashboard, Better Auth sign-in foundation, membership and bulk Excel import, parcel-store and independent customer/owner workflows, fleet registration, compliance metadata, private document upload/download, image-based OCR draft extraction, public QR verification summaries, ownership transfers and an authenticated daily compliance reminder-outbox endpoint. The migration has not yet been applied to a live SACCO database, and these new workflows still require integration testing against PostgreSQL and a persistent document volume. Dashboard figures remain illustrative sample data. SMS/WhatsApp outbox dispatch, PDF OCR, fine-grained staff permissions, document malware scanning and retention automation remain outstanding. The Kiranism dashboard starter is selected as the open-source design foundation; the current shell is an early project-specific prototype pending full template adoption.

See docs/requirements.md, docs/architecture.md, docs/dependency-policy.md, docs/data-model.md and docs/roadmap.md.

## Private document storage and OCR
Configure `DOCUMENT_STORAGE_DIR` to a persistent directory outside the public web root, for example `/var/lib/sacco-erp/documents`. The application creates files with restrictive permissions and records a SHA-256 hash. The default `.private-documents` directory is suitable only for local development; ephemeral serverless filesystems are not suitable for production document storage. Back up the document volume and PostgreSQL together. Accepted formats are PDF, JPEG, PNG and WebP, up to 10 MB per file. OCR runs locally in the user's browser for image files using Tesseract.js; the original file is uploaded to the application, while OCR text is submitted as a separate draft. PDFs can be stored and downloaded but are not OCR-processed.

## Compliance reminders
A daily scheduler can call `POST /api/cron/compliance-reminders` with `Authorization: Bearer $CRON_SECRET`. The endpoint queues SMS and WhatsApp reminders for approved compliance records expiring in seven days. It does not send them. Configure a trusted scheduler, provider credentials, a delivery worker, retries and delivery receipts before relying on notifications.

## Security
Do not commit secrets, credentials, production data, identity documents or real member information. Use environment variables for secrets. Uploaded files are private and require an authenticated session to download. The current operational endpoints still need fine-grained role-based access controls and malware scanning before production use.
