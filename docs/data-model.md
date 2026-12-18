# Initial Data Model

## Entities
- Person: canonical identity and contact details.
- AuthUser: staff login identity, email and authentication role.
- StaffProfile: links an AuthUser to a Person, employee number, job title and branch.
- Membership: optional SACCO membership linked to Person; member number, category, branch and status.
- Branch: SACCO branch.
- ParcelStore: store/business record linked to a branch.
- ParcelStoreOwner: links people to parcel stores as owners, with ownership role and dates.
- StoreOperator: links Person to ParcelStore with role and dates.
- ServiceCustomer: service and billing relationship linked to a person, independent of membership.
- TruckOwner: independent truck-owner profile linked to a Person.
- Vehicle: registration number, vehicle details and operating status.
- VehicleOwnership: links vehicle to person/organisation independently of Membership.
- ComplianceRecord: vehicle-linked KeNHA permit, inspection or commercial insurance record.
- ComplianceDocument: private vehicle-linked file metadata, storage key, MIME type, checksum and uploader.
- OCRExtraction: extracted fields, engine/version, confidence where available, review state and corrections.
- Invoice, InvoiceLine and Payment: service charges and settlement records.
- Notification and NotificationAttempt: template, recipient, schedule, provider and delivery result.
- UserRole and Permission: granular access control (planned; initial authentication currently uses administrator/user roles).
- AuditEvent: actor, action, target, timestamp and safe metadata.
- SystemSetting and ConfigurationHistory: typed settings and change history.

## Relationship rules
- A person may have zero or one active membership.
- A person may be a member, service customer, parcel-store owner and/or truck owner independently.
- A person may have multiple parcel-store ownership and operator links.
- A person may own multiple vehicles.
- A vehicle may have multiple compliance records.
- Compliance records may have multiple private document attachments; OCR extractions are stored separately from compliance approval.
- ServiceCustomer is independent of Membership; a non-member can buy SACCO services.
- Membership conversion reuses the same Person.
- Vehicle must not require a Membership foreign key.

## Integrity
- Normalised active vehicle registration numbers must be unique; define transfer/history handling explicitly.
- Membership, service-customer, truck-owner and store codes/numbers must be unique.
- Define secure handling and uniqueness rules for identity numbers before implementation.
- Payment/provider references must be idempotent.
- Store timestamps consistently; display using configured timezone (default Africa/Nairobi).
