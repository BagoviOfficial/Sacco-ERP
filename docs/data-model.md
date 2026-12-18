# Data Model

## Identity and membership
- `people` is the canonical person record.
- `memberships` links a person to SACCO membership; service access does not imply membership.
- `service_customers` records non-member customers.
- `truck_owners` records independent truck-owner profiles and links to a person.

## Parcel operations
- `parcel_stores` records outlets and optional branch allocation.
- `parcel_store_owners` links one or more people to a store.
- `store_operators` supports future operator assignment.

## Fleet and compliance
- `vehicles` stores a unique normalised registration number, make/model, class, body type, operational status and a hashed, revocable public QR token.
- `vehicle_ownerships` links vehicles to people over effective date ranges; ownership transfers close the previous period and create a new current period.
- `compliance_records` stores KeNHA permit, vehicle inspection and commercial insurance references, issuers, issue/effective/expiry dates, notes and review status. New records default to pending review.
- `compliance_documents` stores metadata, SHA-256 integrity hashes and a private storage key. File bytes are kept in a persistent directory outside the public web root; the database stores the metadata only.
- `ocr_extractions` stores text and draft field extraction. Image OCR runs in the browser with Tesseract.js; PDF OCR is not enabled. Extracted values remain pending human review.
- `compliance_reminders` is an idempotent SMS/WhatsApp outbox keyed by compliance record, channel and scheduled date. The cron endpoint creates pending messages for approved documents expiring in seven days. It does not dispatch messages until a provider adapter and delivery worker are configured.

## Authentication
- Better Auth identity tables are separate from SACCO people records.
- Staff profiles link authenticated users to people and branches.
- The current operational APIs require an authenticated session but do not yet enforce fine-grained staff roles. This must be addressed before production use.
