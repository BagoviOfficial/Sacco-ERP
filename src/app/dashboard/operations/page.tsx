import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { requirePermission } from "@/lib/operations";
import { getDatabase } from "@/db";
import { branches, parcelStoreOwners, parcelStores, people, serviceCustomers, truckOwners } from "@/db/schema";
import OperationsWorkspace from "./operations-workspace";

export const dynamic = "force-dynamic";

export default async function OperationsPage() {
  const session = await requirePermission("operations:read");
  if (!session) redirect("/dashboard/access-denied");
  const db = getDatabase();
  const [stores, customers, owners, branchOptions] = await Promise.all([
    db.select({
      id: parcelStores.id, storeCode: parcelStores.storeCode, name: parcelStores.name,
      address: parcelStores.address, phone: parcelStores.phone, status: parcelStores.status,
      branchName: branches.name, ownerFirstName: people.firstName, ownerLastName: people.lastName
    }).from(parcelStores).leftJoin(branches, eq(parcelStores.branchId, branches.id))
      .leftJoin(parcelStoreOwners, eq(parcelStoreOwners.storeId, parcelStores.id))
      .leftJoin(people, eq(parcelStoreOwners.personId, people.id)).orderBy(desc(parcelStores.createdAt)).limit(100),
    db.select({
      id: serviceCustomers.id, customerNumber: serviceCustomers.customerNumber,
      status: serviceCustomers.status, firstName: people.firstName, lastName: people.lastName,
      phone: people.phone, email: people.email
    }).from(serviceCustomers).innerJoin(people, eq(serviceCustomers.personId, people.id))
      .orderBy(desc(serviceCustomers.createdAt)).limit(100),
    db.select({
      id: truckOwners.id, ownerNumber: truckOwners.ownerNumber, ownerType: truckOwners.ownerType,
      status: truckOwners.status, firstName: people.firstName, lastName: people.lastName,
      phone: people.phone, email: people.email
    }).from(truckOwners).innerJoin(people, eq(truckOwners.personId, people.id))
      .orderBy(desc(truckOwners.createdAt)).limit(100),
    db.select({ id: branches.id, code: branches.code, name: branches.name }).from(branches).orderBy(branches.name)
  ]);
  return <OperationsWorkspace stores={stores} customers={customers} owners={owners} branches={branchOptions}/>;
}
