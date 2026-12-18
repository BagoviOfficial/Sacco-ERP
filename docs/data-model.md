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
- `vehicles` stores a unique normalised registration number, make/model, class, body type and operational status.
- `vehicle_ownerships` links vehicles to people over effective date ranges; current ownership rows have no end date. The initial registration workflow links the selected truck owner's person record.
- `compliance_records` stores KeNHA permit, vehicle inspection and commercial insurance references, issuers, issue/effective/expiry dates, notes and review status. New records default to pending review.
- `compliance_documents` and `ocr_extractions` provide the schema foundation for private document storage and human-reviewed OCR; upload and OCR workflows are not yet implemented.

## Authentication
- Better Auth identity tables are separate from SACCO people records.
- Staff profiles link authenticated users to people and branches.
