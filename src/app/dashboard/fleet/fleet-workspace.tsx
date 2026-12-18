"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileCheck2, Plus, Truck } from "lucide-react";

type Vehicle = { id:string; registrationNumber:string; make:string|null; model:string|null; vehicleClass:string|null; bodyType:string|null; status:string; ownerId:string|null; ownerNumber:string|null; ownerFirstName:string|null; ownerLastName:string|null; ownerPhone:string|null };
type Owner = { id:string; ownerNumber:string; firstName:string; lastName:string; phone:string|null };
type RecordRow = { id:string; vehicleId:string; registrationNumber:string; kind:string; referenceNumber:string|null; issuer:string|null; issueDate:string|null; effectiveDate:string|null; expiryDate:string|null; reviewStatus:string };
const emptyVehicle = { registrationNumber:"", make:"", model:"", vehicleClass:"", bodyType:"", status:"ACTIVE", truckOwnerId:"" };
const emptyRecord = { vehicleId:"", kind:"KENHA_PERMIT", referenceNumber:"", issuer:"", issueDate:"", effectiveDate:"", expiryDate:"", notes:"" };
const kindLabels:Record<string,string> = { KENHA_PERMIT:"KeNHA permit", VEHICLE_INSPECTION:"Vehicle inspection", COMMERCIAL_INSURANCE:"Commercial insurance" };

function dateState(date:string|null) {
  if (!date) return "Not recorded";
  const today = new Date().toISOString().slice(0,10);
  if (date < today) return "Expired";
  const soon = new Date(); soon.setDate(soon.getDate()+30);
  if (date <= soon.toISOString().slice(0,10)) return "Expiring soon";
  return "In date";
}

export default function FleetWorkspace({fleet,owners,records}:{fleet:Vehicle[];owners:Owner[];records:RecordRow[]}) {
  const router=useRouter();
  const [vehicle,setVehicle]=useState(emptyVehicle);
  const [record,setRecord]=useState(emptyRecord);
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>,endpoint:string,payload:unknown) {
    event.preventDefault(); setBusy(endpoint); setError(""); setSuccess("");
    try {
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json();
      if(!response.ok){setError(result.error||"Unable to save the record.");return;}
      setSuccess(endpoint==="/api/vehicles"?"Vehicle registered.":"Compliance record saved for review.");
      if(endpoint==="/api/vehicles") setVehicle(emptyVehicle); else setRecord(emptyRecord);
      router.refresh();
    } catch { setError("Unable to reach the server. Please try again."); }
    finally { setBusy(""); }
  }
  return <main className="fleet-page">
    <div className="members-breadcrumb"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><span>/</span> Fleet & compliance</div>
    <div className="members-title-row"><div><span>FLEET OPERATIONS</span><h1>Fleet & vehicle management</h1><p>Register vehicles, link independent truck owners and track statutory documents.</p></div><div className="member-total"><Truck size={19}/><b>{fleet.length}</b><small>Vehicles recorded</small></div></div>
    <div className="ops-note"><FileCheck2 size={17}/><p><b>Compliance records start as pending review.</b> Recording a document does not verify its authenticity or establish that the vehicle is legally compliant. Verify the source document before approval.</p></div>
    <div className="ops-forms">
      <form className="ops-form-card" onSubmit={e=>submit(e,"/api/vehicles",vehicle)}>
        <div className="ops-form-title"><div><h2>Register a vehicle</h2><p>Registration number is normalised to prevent duplicate entries.</p></div><span><Plus size={16}/></span></div>
        <div className="ops-form-grid">
          <label>Registration number<input required minLength={3} maxLength={20} placeholder="KDA 123A" value={vehicle.registrationNumber} onChange={e=>setVehicle({...vehicle,registrationNumber:e.target.value.toUpperCase()})}/></label>
          <label>Registered truck owner<select required value={vehicle.truckOwnerId} onChange={e=>setVehicle({...vehicle,truckOwnerId:e.target.value})}><option value="">Select owner</option>{owners.map(o=><option key={o.id} value={o.id}>{o.ownerNumber} · {o.firstName} {o.lastName}</option>)}</select></label>
          <label>Make<input value={vehicle.make} onChange={e=>setVehicle({...vehicle,make:e.target.value})}/></label>
          <label>Model<input value={vehicle.model} onChange={e=>setVehicle({...vehicle,model:e.target.value})}/></label>
          <label>Vehicle class<input placeholder="e.g. Heavy commercial" value={vehicle.vehicleClass} onChange={e=>setVehicle({...vehicle,vehicleClass:e.target.value})}/></label>
          <label>Body type<input placeholder="e.g. Trailer, tanker" value={vehicle.bodyType} onChange={e=>setVehicle({...vehicle,bodyType:e.target.value})}/></label>
          <label>Status<select value={vehicle.status} onChange={e=>setVehicle({...vehicle,status:e.target.value})}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="UNDER_REPAIR">Under repair</option><option value="SOLD">Sold</option></select></label>
        </div>
        {error&&busy===""&&<p className="member-message error" role="alert">{error}</p>}
        {success&&<p className="member-message success" role="status">{success}</p>}
        <div className="ops-submit"><small>Truck owners can be members or non-members.</small><button disabled={busy!==""||owners.length===0}>{busy==="/api/vehicles"?"Saving…":"Register vehicle"}</button></div>
      </form>
      <form className="ops-form-card" onSubmit={e=>submit(e,"/api/compliance",record)}>
        <div className="ops-form-title"><div><h2>Record compliance document</h2><p>Capture document references and validity dates for a vehicle.</p></div><span><Plus size={16}/></span></div>
        <div className="ops-form-grid">
          <label>Vehicle<select required value={record.vehicleId} onChange={e=>setRecord({...record,vehicleId:e.target.value})}><option value="">Select vehicle</option>{fleet.map(v=><option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select></label>
          <label>Document type<select value={record.kind} onChange={e=>setRecord({...record,kind:e.target.value})}><option value="KENHA_PERMIT">KeNHA permit</option><option value="VEHICLE_INSPECTION">Vehicle inspection</option><option value="COMMERCIAL_INSURANCE">Commercial insurance</option></select></label>
          <label>Reference / policy number<input value={record.referenceNumber} onChange={e=>setRecord({...record,referenceNumber:e.target.value})}/></label>
          <label>Issuer<input placeholder="Issuing authority / insurer" value={record.issuer} onChange={e=>setRecord({...record,issuer:e.target.value})}/></label>
          <label>Issue date<input type="date" value={record.issueDate} onChange={e=>setRecord({...record,issueDate:e.target.value})}/></label>
          <label>Effective date<input type="date" value={record.effectiveDate} onChange={e=>setRecord({...record,effectiveDate:e.target.value})}/></label>
          <label>Expiry date<input type="date" value={record.expiryDate} onChange={e=>setRecord({...record,expiryDate:e.target.value})}/></label>
          <label className="ops-wide">Notes<input value={record.notes} onChange={e=>setRecord({...record,notes:e.target.value})}/></label>
        </div>
        {error&&busy===""&&<p className="member-message error" role="alert">{error}</p>}
        <div className="ops-submit"><small>Saved as pending review; no authenticity check is performed.</small><button disabled={busy!==""||fleet.length===0}>{busy==="/api/compliance"?"Saving…":"Save compliance record"}</button></div>
      </form>
    </div>
    {owners.length===0&&<p className="ops-note">Register at least one truck owner in <Link href="/dashboard/operations">Parcel stores & customers</Link> before adding vehicles.</p>}
    <section className="ops-list-card"><div className="members-table-head"><div><h2>Fleet register</h2><p>Latest 200 vehicle records and their current linked owners.</p></div></div>
      {fleet.length===0?<div className="members-empty"><Truck size={25}/><b>No vehicles registered</b><p>Register a truck owner first, then add a vehicle.</p></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Registration</th><th>Vehicle</th><th>Class / body</th><th>Registered owner</th><th>Contact</th><th>Status</th></tr></thead><tbody>{fleet.map(v=><tr key={v.id}><td><b>{v.registrationNumber}</b></td><td>{[v.make,v.model].filter(Boolean).join(" ")||"Not recorded"}</td><td>{[v.vehicleClass,v.bodyType].filter(Boolean).join(" / ")||"—"}</td><td>{[v.ownerFirstName,v.ownerLastName].filter(Boolean).join(" ")||"Unassigned"}</td><td>{v.ownerPhone||"—"}</td><td><span className={"member-status "+(v.status==="ACTIVE"?"active":"suspended")}>{v.status.replace("_"," ")}</span></td></tr>)}</tbody></table></div>}
    </section>
    <section className="ops-list-card" id="compliance"><div className="members-table-head"><div><h2>Compliance register</h2><p>Document dates are recorded for monitoring; approval remains a separate review step.</p></div></div>
      {records.length===0?<div className="members-empty"><FileCheck2 size={24}/><b>No compliance documents recorded</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Vehicle</th><th>Document</th><th>Reference</th><th>Expiry</th><th>Validity</th><th>Review</th></tr></thead><tbody>{records.map(r=><tr key={r.id}><td><b>{r.registrationNumber}</b></td><td>{kindLabels[r.kind]||r.kind}</td><td>{r.referenceNumber||"—"}</td><td>{r.expiryDate||"—"}</td><td><span className={"member-status "+(dateState(r.expiryDate)==="In date"?"active":dateState(r.expiryDate)==="Expired"?"suspended":"" )}>{dateState(r.expiryDate)}</span></td><td>{r.reviewStatus.replace("_"," ")}</td></tr>)}</tbody></table></div>}
    </section>
  </main>;
}
