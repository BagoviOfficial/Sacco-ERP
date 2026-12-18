import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, desc, eq, isNull } from "drizzle-orm";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { complianceRecords, people, truckOwners, vehicleOwnerships, vehicles } from "@/db/schema";
import FleetWorkspace from "./fleet-workspace";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const db = getDatabase();
  const [fleet, owners, records] = await Promise.all([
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
      .orderBy(desc(complianceRecords.createdAt)).limit(300)
  ]);
  return <FleetWorkspace fleet={fleet} owners={owners} records={records}/>;
}
