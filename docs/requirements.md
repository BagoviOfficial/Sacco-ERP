# SACCO ERP Requirements

## Core business rules
- Person identity is independent of SACCO membership.
- Membership is optional and is not required to buy SACCO services.
- A member may operate a parcel store without owning a vehicle.
- A truck owner may be a non-member and may own multiple vehicles.
- A truck owner may later join the SACCO; reuse the existing person/customer record.
- A person may simultaneously be a member, truck owner, parcel-store operator and service customer.
- Vehicle ownership and compliance records must not depend on membership.

## Modules
1. Dashboard and administration.
2. People, membership, member numbers, subscriptions and branch assignment.
3. Parcel-store registration, operators and branch association.
4. External service customers and truck owners.
5. Fleet and vehicle ownership.
6. Compliance: KeNHA permits, vehicle inspections and commercial truck insurance.
7. OCR-assisted document field extraction.
8. Billing, invoices, payments, M-Pesa, bank and manual payment records.
9. SMS and WhatsApp notifications and expiry reminders.
10. QR vehicle compliance cards.
11. Staff, roles, permissions and branches.
12. Reports, PDF/Excel exports and bulk member registration.
13. Dynamic system configuration and audit history.

## Bulk member registration
Provide a downloadable XLSX template. An administrator completes it offline, uploads it, sees validation and duplicate results, previews the import, confirms valid records and downloads a row-level error report. Imports must be idempotent and must not silently overwrite existing data.

## Compliance document OCR
Accept PDF and image uploads. Extract only useful fields: vehicle registration number, document/policy/permit number, issuer, issue/effective date and expiry date. OCR is data capture only: it does not authenticate a document, detect fraud or establish legal validity. Staff must review and approve extracted values. Preserve the original file and correction history.

## Non-functional requirements
KISS modular monolith, responsive UI, private document storage, server-side validation and authorisation, database constraints, backups, migrations, audit logs and no secrets or real personal data in source control.
