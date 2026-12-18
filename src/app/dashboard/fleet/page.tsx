import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, desc, eq, isNull } from "drizzle-orm";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { complianceDocuments, complianceRecords, ocrExtractions, people, truckOwners, vehicleOwnerships, vehicles } from "@/db/schema";
import FleetWorkspace from "./fleet-workspace";
import DocumentWorkspace from "./document-workspace";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const db = getDatabase();
  const [fleet, owners, records, documents, ownershipHistory, extractions] = await Promise.all([
    db.select({
      id: vehicles.id, registrationNumber: vehicles.registrationNumber, make: vehicles.make,
      model: vehicles.model, vehicleClass: vehicles.vehicleClass, bodyType: vehicles.bodyType,
      status: vehicles.status, ownerId: truckOwners.id, ownerNumber: truckOwners.ownerNumber,
      ownerFirstName: people.firstName, ownerLastName: people.lastName, ownerPhone: people.phone
    }).from(vehicles).leftJoin(vehicleOwnerships, eq(vehicleOwnerships.vehicleId, vehicles.id))
      .leftJoin(people, eq(vehicleOwnerships.personId, people.id))
      .leftJoin(truckOwners, eq(truckOwners.personId, people.id))
      .where(isNull(vehicleOwnerships.endsAt)).orderBy(desc(vehicles.createdAt)).limit(200),
    db.select({
      id: truckOwners.id, ownerNumber: truckOwners.ownerNumber,
      firstName: people.firstName, lastName: people.lastName, phone: people.phone
    }).from(truckOwners).innerJoin(people, eq(truckOwners.personId, people.id))
      .where(eq(truckOwners.status, "ACTIVE")).orderBy(asc(truckOwners.ownerNumber)),
    db.select({
      id: complianceRecords.id, vehicleId: complianceRecords.vehicleId,
      registrationNumber: vehicles.registrationNumber, kind: complianceRecords.kind,
      referenceNumber: complianceRecords.referenceNumber, issuer: complianceRecords.issuer,
      issueDate: complianceRecords.issueDate, effectiveDate: complianceRecords.effectiveDate,
      expiryDate: complianceRecords.expiryDate, reviewStatus: complianceRecords.reviewStatus
    }).from(complianceRecords).innerJoin(vehicles, eq(complianceRecords.vehicleId, vehicles.id))
      .orderBy(desc(complianceRecords.createdAt)).limit(300),
    db.select({
      id: complianceDocuments.id, vehicleId: complianceDocuments.vehicleId,
      registrationNumber: vehicles.registrationNumber, documentKind: complianceDocuments.documentKind,
      originalFileName: complianceDocuments.originalFileName, mimeType: complianceDocuments.mimeType,
      fileSizeBytes: complianceDocuments.fileSizeBytes, sha256: complianceDocuments.sha256,
      createdAt: complianceDocuments.createdAt
    }).from(complianceDocuments).innerJoin(vehicles, eq(complianceDocuments.vehicleId, vehicles.id))
      .orderBy(desc(complianceDocuments.createdAt)).limit(300),
    db.select({
      id: vehicleOwnerships.id, vehicleId: vehicleOwnerships.vehicleId,
      registrationNumber: vehicles.registrationNumber, firstName: people.firstName,
      lastName: people.lastName, phone: people.phone, startsAt: vehicleOwnerships.startsAt,
      endsAt: vehicleOwnerships.endsAt, ownershipType: vehicleOwnerships.ownershipType
    }).from(vehicleOwnerships).innerJoin(vehicles, eq(vehicleOwnerships.vehicleId, vehicles.id))
      .innerJoin(people, eq(vehicleOwnerships.personId, people.id))
      .orderBy(desc(vehicleOwnerships.createdAt)).limit(500),
    db.select({
      id: ocrExtractions.id, documentId: ocrExtractions.documentId,
      registrationNumber: vehicles.registrationNumber, documentKind: complianceDocuments.documentKind,
      originalFileName: complianceDocuments.originalFileName, extractedText: ocrExtractions.extractedText,
      extractedFields: ocrExtractions.extractedFields, status: ocrExtractions.status,
      createdAt: ocrExtractions.createdAt
    }).from(ocrExtractions).innerJoin(complianceDocuments, eq(ocrExtractions.documentId, complianceDocuments.id))
      .innerJoin(vehicles, eq(complianceDocuments.vehicleId, vehicles.id))
      .orderBy(desc(ocrExtractions.createdAt)).limit(200),

  ]);
  return <>
    <FleetWorkspace fleet={fleet} owners={owners} records={records} ownershipHistory={ownershipHistory}/>
    <DocumentWorkspace fleet={fleet.map(v=>({id:v.id,registrationNumber:v.registrationNumber}))} documents={documents} extractions={extractions}/>
  </>;
}
