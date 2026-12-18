import {
  date,
  index,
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

export const storeOperators = pgTable("store_operators", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => parcelStores.id),
  personId: uuid("person_id").notNull().references(() => people.id),
  role: varchar("role", { length: 50 }).notNull().default("OPERATOR"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("store_operators_store_person_uq").on(table.storeId, table.personId)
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
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => [
  uniqueIndex("vehicles_registration_normalized_uq").on(table.registrationNumberNormalized)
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
