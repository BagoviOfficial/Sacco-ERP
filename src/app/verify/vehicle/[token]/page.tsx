import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { getDatabase } from "@/db";
import { complianceRecords, vehicles } from "@/db/schema";

export const dynamic = "force-dynamic";

const labels: Record<string,string> = {
  KENHA_PERMIT: "KeNHA permit",
  VEHICLE_INSPECTION: "Vehicle inspection",
  COMMERCIAL_INSURANCE: "Commercial insurance"
};

export default async function PublicVehicleVerification({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound();
  const hash = createHash("sha256").update(token).digest("hex");
  const [vehicle] = await getDatabase().select({
    id: vehicles.id, registrationNumber: vehicles.registrationNumber,
    make: vehicles.make, model: vehicles.model, status: vehicles.status
  }).from(vehicles).where(eq(vehicles.qrTokenHash, hash)).limit(1);
  if (!vehicle) notFound();
  const records = await getDatabase().select({
    kind: complianceRecords.kind, expiryDate: complianceRecords.expiryDate,
    reviewStatus: complianceRecords.reviewStatus
  }).from(complianceRecords).where(eq(complianceRecords.vehicleId, vehicle.id))
    .orderBy(desc(complianceRecords.createdAt)).limit(20);
  return <main style={{maxWidth:720,margin:"48px auto",padding:24,fontFamily:"Arial,sans-serif",color:"#172033"}}>
    <p style={{fontSize:12,letterSpacing:2,color:"#64748b",fontWeight:700}}>SACCO ERP · VEHICLE LOOKUP</p>
    <h1 style={{fontSize:30,marginBottom:6}}>Vehicle compliance card</h1>
    <p style={{color:"#64748b",marginTop:0}}>Public verification summary. This page does not authenticate source documents or replace checks with the issuing authorities.</p>
    <section style={{border:"1px solid #dbe2ea",borderRadius:14,padding:22,marginTop:24}}>
      <h2 style={{fontSize:28,margin:"0 0 8px"}}>{vehicle.registrationNumber}</h2>
      <p>{[vehicle.make,vehicle.model].filter(Boolean).join(" ") || "Vehicle details not recorded"}</p>
      <p><b>Operational status:</b> {vehicle.status.replace("_"," ")}</p>
    </section>
    <h2 style={{fontSize:19,marginTop:30}}>Recorded compliance</h2>
    {records.length===0?<p>No compliance records have been provided.</p>:records.map((r,i)=><section key={i} style={{borderBottom:"1px solid #e2e8f0",padding:"12px 0"}}>
      <b>{labels[r.kind] || r.kind}</b><p style={{margin:"5px 0",color:"#475569"}}>Expiry: {r.expiryDate || "Not recorded"} · Review: {r.reviewStatus.replace("_"," ")}</p>
    </section>)}
    <p style={{fontSize:12,color:"#64748b",marginTop:30}}>For official confirmation, consult the relevant authority or insurer. QR codes may be revoked by the SACCO.</p>
  </main>;
}
