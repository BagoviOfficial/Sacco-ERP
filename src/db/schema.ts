import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from "drizzle-orm/pg-core";

export const membershipStatus = pgEnum("membership_status", ["PENDING", "ACTIVE", "SUSPENDED", "EXITED"]);
export const vehicleStatus = pgEnum("vehicle_status", ["ACTIVE", "INACTIVE", "SOLD", "UNDER_REPAIR"]);
export const complianceKind = pgEnum("compliance_kind", ["KENHA_PERMIT", "VEHICLE_INSPECTION", "COMMERCIAL_INSURANCE"]);
export const reviewStatus = pgEnum("review_status", ["PENDING_REVIEW", "APPROVED", "REJECTED"]);
export const extractionStatus = pgEnum("extraction_status", ["PENDING_REVIEW", "CONFIRMED", "DISCARDED"]);
export const reminderChannel = pgEnum("reminder_channel", ["SMS", "WHATSAPP"]);
export const reminderStatus = pgEnum("reminder_status", ["PENDING", "SENT", "FAILED"]);

export const branches = pgTable("branches", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 30 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 30 }),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [uniqueIndex("branches_code_uq").on(table.code)]);

export const people = pgTable("people", {
  id: uuid("id").defaultRandom().primaryKey(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  middleName: varchar("middle_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  email: varchar("email", { length: 254 }),
  identityNumberEncrypted: text("identity_number_encrypted"),
  identityNumberLookupHash: varchar("identity_number_lookup_hash", { length: 128 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  index("people_phone_idx").on(table.phone),
  index("people_identity_hash_idx").on(table.identityNumberLookupHash)
]);

export const memberships = pgTable("memberships", {
  id: uuid("id").defaultRandom().primaryKey(),
  personId: uuid("person_id").notNull().references(() => people.id),
  branchId: uuid("branch_id").references(() => branches.id),
  memberNumber: varchar("member_number", { length: 40 }).notNull(),
  membershipCategory: varchar("membership_category", { length: 60 }).notNull().default("ORDINARY"),
  status: membershipStatus("status").notNull().default("PENDING"),
  joinedAt: date("joined_at"),
  endedAt: date("ended_at"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("memberships_person_uq").on(table.personId),
  uniqueIndex("memberships_member_number_uq").on(table.memberNumber),
  index("memberships_branch_idx").on(table.branchId)
]);

export const serviceCustomers = pgTable("service_customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  personId: uuid("person_id").notNull().references(() => people.id),
  customerNumber: varchar("customer_number", { length: 40 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("service_customers_person_uq").on(table.personId),
  uniqueIndex("service_customers_number_uq").on(table.customerNumber)
]);

export const parcelStores = pgTable("parcel_stores", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id").references(() => branches.id),
  storeCode: varchar("store_code", { length: 40 }).notNull(),
  name: varchar("name", { length: 180 }).notNull(),
  address: text("address"),
  phone: varchar("phone", { length: 30 }),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("parcel_stores_code_uq").on(table.storeCode),
  index("parcel_stores_branch_idx").on(table.branchId)
]);

export const parcelStoreOwners = pgTable("parcel_store_owners", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => parcelStores.id),
  personId: uuid("person_id").notNull().references(() => people.id),
  ownershipRole: varchar("ownership_role", { length: 40 }).notNull().default("OWNER"),
  startsAt: date("starts_at"),
  endsAt: date("ends_at"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("parcel_store_owners_store_person_uq").on(table.storeId, table.personId),
  index("parcel_store_owners_person_idx").on(table.personId)
]);

export const storeOperators = pgTable("store_operators", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => parcelStores.id),
  personId: uuid("person_id").notNull().references(() => people.id),
  role: varchar("role", { length: 50 }).notNull().default("OPERATOR"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("store_operators_store_person_uq").on(table.storeId, table.personId)
]);

export const truckOwners = pgTable("truck_owners", {
  id: uuid("id").defaultRandom().primaryKey(),
  personId: uuid("person_id").notNull().references(() => people.id),
  ownerNumber: varchar("owner_number", { length: 40 }).notNull(),
  ownerType: varchar("owner_type", { length: 40 }).notNull().default("INDIVIDUAL"),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("truck_owners_person_uq").on(table.personId),
  uniqueIndex("truck_owners_number_uq").on(table.ownerNumber)
]);

export const vehicles = pgTable("vehicles", {
  id: uuid("id").defaultRandom().primaryKey(),
  registrationNumber: varchar("registration_number", { length: 20 }).notNull(),
  registrationNumberNormalized: varchar("registration_number_normalized", { length: 20 }).notNull(),
  make: varchar("make", { length: 100 }),
  model: varchar("model", { length: 100 }),
  vehicleClass: varchar("vehicle_class", { length: 80 }),
  bodyType: varchar("body_type", { length: 80 }),
  status: vehicleStatus("status").notNull().default("ACTIVE"),
  qrTokenHash: varchar("qr_token_hash", { length: 64 }),
  qrTokenIssuedAt: timestamp("qr_token_issued_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("vehicles_registration_normalized_uq").on(table.registrationNumberNormalized),
  uniqueIndex("vehicles_qr_token_hash_uq").on(table.qrTokenHash)
]);

export const vehicleOwnerships = pgTable("vehicle_ownerships", {
  id: uuid("id").defaultRandom().primaryKey(),
  vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id),
  personId: uuid("person_id").notNull().references(() => people.id),
  ownershipType: varchar("ownership_type", { length: 40 }).notNull().default("REGISTERED_OWNER"),
  ownershipPercentage: numeric("ownership_percentage", { precision: 5, scale: 2 }),
  startsAt: date("starts_at"),
  endsAt: date("ends_at"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  index("vehicle_ownership_vehicle_idx").on(table.vehicleId),
  index("vehicle_ownership_person_idx").on(table.personId)
]);

export const complianceRecords = pgTable("compliance_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id),
  kind: complianceKind("kind").notNull(),
  referenceNumber: varchar("reference_number", { length: 120 }),
  issuer: varchar("issuer", { length: 180 }),
  issueDate: date("issue_date"),
  effectiveDate: date("effective_date"),
  expiryDate: date("expiry_date"),
  reviewStatus: reviewStatus("review_status").notNull().default("PENDING_REVIEW"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  index("compliance_vehicle_idx").on(table.vehicleId),
  index("compliance_expiry_idx").on(table.expiryDate),
  index("compliance_kind_idx").on(table.kind)
]);


export const complianceDocuments = pgTable("compliance_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id),
  complianceRecordId: uuid("compliance_record_id").references(() => complianceRecords.id),
  documentKind: complianceKind("document_kind").notNull(),
  originalFileName: varchar("original_file_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  fileSizeBytes: integer("file_size_bytes").notNull(),
  storageKey: text("storage_key").notNull(),
  sha256: varchar("sha256", { length: 64 }).notNull(),
  uploadedByPersonId: uuid("uploaded_by_person_id").references(() => people.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("compliance_documents_storage_key_uq").on(table.storageKey),
  index("compliance_documents_vehicle_idx").on(table.vehicleId)
]);

export const ocrExtractions = pgTable("ocr_extractions", {
  id: uuid("id").defaultRandom().primaryKey(),
  documentId: uuid("document_id").notNull().references(() => complianceDocuments.id),
  engine: varchar("engine", { length: 80 }).notNull(),
  engineVersion: varchar("engine_version", { length: 40 }),
  extractedText: text("extracted_text"),
  extractedFields: jsonb("extracted_fields").$type<Record<string, string | null>>().notNull(),
  confidence: jsonb("confidence").$type<Record<string, number>>(),
  status: extractionStatus("status").notNull().default("PENDING_REVIEW"),
  reviewedByPersonId: uuid("reviewed_by_person_id").references(() => people.id),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  corrections: jsonb("corrections").$type<Record<string, string | null>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  index("ocr_extractions_document_idx").on(table.documentId),
  index("ocr_extractions_status_idx").on(table.status)
]);


// Better Auth identity tables. The auth identity is separate from SACCO people records;
// staff-to-person linkage can be added through a dedicated staff profile relationship.
export const authUser = pgTable("auth_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("user"),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const authSession = pgTable("auth_session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  impersonatedBy: text("impersonated_by"),
  userId: text("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [index("auth_session_user_idx").on(table.userId)]);

export const authAccount = pgTable("auth_account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [index("auth_account_user_idx").on(table.userId)]);

export const authVerification = pgTable("auth_verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [index("auth_verification_identifier_idx").on(table.identifier)]);

export const staffProfiles = pgTable("staff_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  authUserId: text("auth_user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
  personId: uuid("person_id").notNull().references(() => people.id),
  employeeNumber: varchar("employee_number", { length: 40 }).notNull(),
  branchId: uuid("branch_id").references(() => branches.id),
  jobTitle: varchar("job_title", { length: 100 }),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  accessRole: varchar("access_role", { length: 30 }).notNull().default("READ_ONLY"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("staff_profiles_auth_user_uq").on(table.authUserId),
  uniqueIndex("staff_profiles_person_uq").on(table.personId),
  uniqueIndex("staff_profiles_employee_number_uq").on(table.employeeNumber),
  index("staff_profiles_branch_idx").on(table.branchId)
]);


export const complianceReminders = pgTable("compliance_reminders", {
  id: uuid("id").defaultRandom().primaryKey(),
  complianceRecordId: uuid("compliance_record_id").notNull().references(() => complianceRecords.id),
  channel: reminderChannel("channel").notNull(),
  recipient: varchar("recipient", { length: 120 }).notNull(),
  message: text("message").notNull(),
  scheduledFor: date("scheduled_for").notNull(),
  status: reminderStatus("status").notNull().default("PENDING"),
  providerReference: varchar("provider_reference", { length: 160 }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("compliance_reminders_record_channel_date_uq").on(table.complianceRecordId, table.channel, table.scheduledFor, table.recipient),
  index("compliance_reminders_status_idx").on(table.status, table.scheduledFor)
]);
