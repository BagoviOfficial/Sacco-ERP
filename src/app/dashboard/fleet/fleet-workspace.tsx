"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import Image from "next/image";
import { ArrowLeft, FileCheck2, Plus, QrCode, Truck } from "lucide-react";

type Vehicle = { id:string; registrationNumber:string; make:string|null; model:string|null; vehicleClass:string|null; bodyType:string|null; status:string; ownerId:string|null; ownerNumber:string|null; ownerFirstName:string|null; ownerLastName:string|null; ownerPhone:string|null };
type Owner = { id:string; ownerNumber:string; firstName:string; lastName:string; phone:string|null };
type RecordRow = { id:string; vehicleId:string; registrationNumber:string; kind:string; referenceNumber:string|null; issuer:string|null; issueDate:string|null; effectiveDate:string|null; expiryDate:string|null; reviewStatus:string };
type Ownership = {id:string;vehicleId:string;registrationNumber:string;firstName:string;lastName:string;phone:string|null;startsAt:string|null;endsAt:string|null;ownershipType:string};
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

export default function FleetWorkspace({fleet,owners,records,ownershipHistory}:{fleet:Vehicle[];owners:Owner[];records:RecordRow[];ownershipHistory:Ownership[]}) {
  const router=useRouter();
  const [vehicle,setVehicle]=useState(emptyVehicle);
  const [record,setRecord]=useState(emptyRecord);
  const [transfer,setTransfer]=useState({vehicleId:"",truckOwnerId:"",effectiveDate:""});
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const [qr,setQr]=useState<{registrationNumber:string;data:string;url:string}|null>(null);

  async function submit(event:FormEvent<HTMLFormElement>,endpoint:string,payload:unknown,successText:string) {
    event.preventDefault(); setBusy(endpoint); setError(""); setSuccess("");
    try {
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json();
      if(!response.ok){setError(result.error||"Unable to save the record.");return;}
      setSuccess(successText);
      if(endpoint==="/api/vehicles") setVehicle(emptyVehicle);
      if(endpoint==="/api/compliance") setRecord(emptyRecord);
      if(endpoint.includes("/ownership")) setTransfer({...transfer,vehicleId:"",truckOwnerId:""});
      router.refresh();
    } catch { setError("Unable to reach the server. Please try again."); }
    finally { setBusy(""); }
  }

  async function transferOwner(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!transfer.vehicleId||!transfer.truckOwnerId){setError("Select the vehicle and new owner.");return;}
    await submit(event,`/api/vehicles/${transfer.vehicleId}/ownership`,{truckOwnerId:transfer.truckOwnerId,effectiveDate:transfer.effectiveDate},"Ownership transferred. The previous owner remains in the history.");
  }

  async function issueQr(vehicle:Vehicle) {
    setBusy("qr:"+vehicle.id);setError("");setSuccess("");
    try {
      const response=await fetch(`/api/vehicles/${vehicle.id}/qr`,{method:"POST"});
      const result=await response.json();
      if(!response.ok){setError(result.error||"Unable to issue QR code.");return;}
      const data=await QRCode.toDataURL(result.verifyUrl,{width:280,margin:2,errorCorrectionLevel:"H"});
      setQr({registrationNumber:vehicle.registrationNumber,data,url:result.verifyUrl});
    } catch {setError("QR code could not be generated.");}
    finally {setBusy("");}
  }

  return <main className="fleet-page">
    <div className="members-breadcrumb"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><span>/</span> Fleet & compliance</div>
    <div className="members-title-row"><div><span>FLEET OPERATIONS</span><h1>Fleet & vehicle management</h1><p>Register vehicles, link independent truck owners and track statutory documents.</p></div><div className="member-total"><Truck size={19}/><b>{fleet.length}</b><small>Vehicles recorded</small></div></div>
    <div className="ops-note"><FileCheck2 size={17}/><p><b>Compliance records start as pending review.</b> Recording a document does not verify its authenticity or establish that the vehicle is legally compliant. Verify the source document before approval.</p></div>
    {error&&<p className="member-message error" role="alert">{error}</p>}
    {success&&<p className="member-message success" role="status">{success}</p>}
    <div className="ops-forms">
      <form className="ops-form-card" onSubmit={e=>submit(e,"/api/vehicles",vehicle,"Vehicle registered.")}>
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
        <div className="ops-submit"><small>Truck owners can be members or non-members.</small><button disabled={busy!==""||owners.length===0}>{busy==="/api/vehicles"?"Saving…":"Register vehicle"}</button></div>
      </form>
      <form className="ops-form-card" onSubmit={e=>submit(e,"/api/compliance",record,"Compliance record saved for review.")}>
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
        <div className="ops-submit"><small>Saved as pending review; no authenticity check is performed.</small><button disabled={busy!==""||fleet.length===0}>{busy==="/api/compliance"?"Saving…":"Save compliance record"}</button></div>
      </form>
    </div>
    <form className="ops-form-card ownership-transfer" onSubmit={transferOwner}>
      <div className="ops-form-title"><div><h2>Transfer vehicle ownership</h2><p>Close the current ownership period and retain the complete history.</p></div><span><Truck size={16}/></span></div>
      <div className="ops-form-grid">
        <label>Vehicle<select required value={transfer.vehicleId} onChange={e=>setTransfer({...transfer,vehicleId:e.target.value})}><option value="">Select vehicle</option>{fleet.map(v=><option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select></label>
        <label>New registered owner<select required value={transfer.truckOwnerId} onChange={e=>setTransfer({...transfer,truckOwnerId:e.target.value})}><option value="">Select new owner</option>{owners.map(o=><option key={o.id} value={o.id}>{o.ownerNumber} · {o.firstName} {o.lastName}</option>)}</select></label>
        <label>Effective date<input type="date" required value={transfer.effectiveDate} onChange={e=>setTransfer({...transfer,effectiveDate:e.target.value})}/></label>
      </div>
      <div className="ops-submit"><small>Transfer history is preserved. This records SACCO data; it does not update NTSA records.</small><button disabled={busy!==""||fleet.length===0||owners.length===0}>{busy.includes("/ownership")?"Transferring…":"Transfer ownership"}</button></div>
    </form>
    {owners.length===0&&<p className="ops-note">Register at least one truck owner in <Link href="/dashboard/operations">Parcel stores & customers</Link> before adding vehicles.</p>}
    <section className="ops-list-card"><div className="members-table-head"><div><h2>Fleet register</h2><p>Latest 200 vehicle records and their current linked owners.</p></div></div>
      {fleet.length===0?<div className="members-empty"><Truck size={25}/><b>No vehicles registered</b><p>Register a truck owner first, then add a vehicle.</p></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Registration</th><th>Vehicle</th><th>Class / body</th><th>Registered owner</th><th>Contact</th><th>Status</th><th>QR card</th></tr></thead><tbody>{fleet.map(v=><tr key={v.id}><td><b>{v.registrationNumber}</b></td><td>{[v.make,v.model].filter(Boolean).join(" ")||"Not recorded"}</td><td>{[v.vehicleClass,v.bodyType].filter(Boolean).join(" / ")||"—"}</td><td>{[v.ownerFirstName,v.ownerLastName].filter(Boolean).join(" ")||"Unassigned"}</td><td>{v.ownerPhone||"—"}</td><td><span className={"member-status "+(v.status==="ACTIVE"?"active":"suspended")}>{v.status.replace("_"," ")}</span></td><td><button type="button" className="table-action" disabled={busy!==""} onClick={()=>issueQr(v)}><QrCode size={14}/>{busy==="qr:"+v.id?"Generating…":"Issue / renew"}</button></td></tr>)}</tbody></table></div>}
    </section>
    <section className="ops-list-card"><div className="members-table-head"><div><h2>Ownership history</h2><p>Previous and current registered owners, with effective dates.</p></div></div>
      {ownershipHistory.length===0?<div className="members-empty"><b>No ownership history recorded</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Vehicle</th><th>Owner</th><th>Contact</th><th>From</th><th>To</th><th>Record</th></tr></thead><tbody>{ownershipHistory.map(h=><tr key={h.id}><td><b>{h.registrationNumber}</b></td><td>{h.firstName} {h.lastName}</td><td>{h.phone||"—"}</td><td>{h.startsAt||"—"}</td><td>{h.endsAt||"Current"}</td><td>{h.endsAt?"Previous":"Current"}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="ops-list-card" id="compliance"><div className="members-table-head"><div><h2>Compliance register</h2><p>Document dates are recorded for monitoring; approval remains a separate review step.</p></div></div>
      {records.length===0?<div className="members-empty"><FileCheck2 size={24}/><b>No compliance documents recorded</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Vehicle</th><th>Document</th><th>Reference</th><th>Expiry</th><th>Validity</th><th>Review</th></tr></thead><tbody>{records.map(r=><tr key={r.id}><td><b>{r.registrationNumber}</b></td><td>{kindLabels[r.kind]||r.kind}</td><td>{r.referenceNumber||"—"}</td><td>{r.expiryDate||"—"}</td><td><span className={"member-status "+(dateState(r.expiryDate)==="In date"?"active":dateState(r.expiryDate)==="Expired"?"suspended":"" )}>{dateState(r.expiryDate)}</span></td><td>{r.reviewStatus.replace("_"," ")}</td></tr>)}</tbody></table></div>}
    </section>
    {qr&&<div className="qr-overlay" role="dialog" aria-modal="true" aria-label="Vehicle QR compliance card"><div className="qr-dialog"><button className="qr-close" onClick={()=>setQr(null)} aria-label="Close">×</button><h2>{qr.registrationNumber} · QR card</h2><p>Scan to view the public vehicle compliance summary.</p><Image src={qr.data} alt={"QR compliance card for "+qr.registrationNumber} width={250} height={250} unoptimized/><a href={qr.data} download={qr.registrationNumber+"-compliance-qr.png"}>Download QR image</a><small>Issuing a new QR code revokes the previous code for this vehicle.</small><a href={qr.url} target="_blank" rel="noreferrer">Open public verification page</a></div></div>}
  </main>;
}
