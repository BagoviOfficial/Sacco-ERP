import { NextResponse } from "next/server";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { getDatabase } from "@/db";
import { complianceRecords, complianceReminders, people, vehicleOwnerships, vehicles } from "@/db/schema";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const target = new Date();
  target.setUTCDate(target.getUTCDate() + 7);
  const targetDate = target.toISOString().slice(0, 10);
  const rows = await getDatabase().select({
    id: complianceRecords.id, registrationNumber: vehicles.registrationNumber,
    kind: complianceRecords.kind, expiryDate: complianceRecords.expiryDate, phone: people.phone
  }).from(complianceRecords).innerJoin(vehicles, eq(complianceRecords.vehicleId, vehicles.id))
    .innerJoin(vehicleOwnerships, eq(vehicleOwnerships.vehicleId, vehicles.id))
    .innerJoin(people, eq(vehicleOwnerships.personId, people.id))
    .where(and(eq(complianceRecords.expiryDate, targetDate), eq(complianceRecords.reviewStatus, "APPROVED"),
      eq(vehicles.status, "ACTIVE"), isNull(vehicleOwnerships.endsAt), isNotNull(people.phone)));
  let queued = 0;
  for (const row of rows) {
    const kind = row.kind === "KENHA_PERMIT" ? "KeNHA permit" : row.kind === "VEHICLE_INSPECTION" ? "vehicle inspection" : "commercial insurance";
    const message = `Reminder: ${kind} for vehicle ${row.registrationNumber} expires on ${row.expiryDate}. Please arrange renewal.`;
    const result = await getDatabase().insert(complianceReminders).values([
      { complianceRecordId: row.id, channel: "SMS", recipient: row.phone!, message, scheduledFor: new Date().toISOString().slice(0,10) },
      { complianceRecordId: row.id, channel: "WHATSAPP", recipient: row.phone!, message, scheduledFor: new Date().toISOString().slice(0,10) }
    ]).onConflictDoNothing().returning({ id: complianceReminders.id });
    queued += result.length;
  }
  return NextResponse.json({ targetExpiryDate: targetDate, queued, message: "Reminder outbox populated. No SMS or WhatsApp messages were dispatched." });
}
