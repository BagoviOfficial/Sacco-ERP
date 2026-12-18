"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, UploadCloud } from "lucide-react";

type VehicleOption={id:string;registrationNumber:string};
type DocumentRow={id:string;vehicleId:string;registrationNumber:string;documentKind:string;originalFileName:string;mimeType:string;fileSizeBytes:number;sha256:string;createdAt:Date};
type Extraction={id:string;documentId:string;registrationNumber:string;documentKind:string;originalFileName:string;extractedText:string|null;extractedFields:Record<string,string|null>;status:string;createdAt:Date};
const labels:Record<string,string>={KENHA_PERMIT:"KeNHA permit",VEHICLE_INSPECTION:"Vehicle inspection",COMMERCIAL_INSURANCE:"Commercial insurance"};

export default function DocumentWorkspace({fleet,documents,extractions}:{fleet:VehicleOption[];documents:DocumentRow[];extractions:Extraction[]}) {
  const router=useRouter();
  const [vehicleId,setVehicleId]=useState("");
  const [documentKind,setDocumentKind]=useState("KENHA_PERMIT");
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  async function upload(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!file||!vehicleId){setError("Select a vehicle and a document file.");return;}
    setBusy(true);setError("");setMessage("");
    try {
      const form=new FormData();form.set("vehicleId",vehicleId);form.set("documentKind",documentKind);form.set("file",file);
      const response=await fetch("/api/compliance-documents",{method:"POST",body:form});
      const result=await response.json();
      if(!response.ok){setError(result.error||"Upload failed.");return;}
      let note="Document uploaded to private storage.";
      if(file.type.startsWith("image/")) {
        try {
          const {createWorker}=await import("tesseract.js");
          const worker=await createWorker("eng");
          try {
            const recognised=await worker.recognize(file);
            if(recognised.data.text.trim().length>=5) {
              const ocr=await fetch(`/api/compliance-documents/${result.document.id}/ocr`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({extractedText:recognised.data.text})});
              if(ocr.ok) note+=" OCR draft created for staff review.";
              else note+=" OCR could not be saved; the original file is retained.";
            } else note+=" OCR found too little readable text; enter details manually.";
          } finally { await worker.terminate(); }
        } catch { note+=" OCR was unavailable; the original file is retained."; }
      } else note+=" PDF OCR is not enabled in this release; enter document details manually.";
      setMessage(note);setFile(null);
      const input=document.getElementById("compliance-file") as HTMLInputElement|null;if(input)input.value="";
      router.refresh();
    } catch {setError("Upload failed. Check the connection and try again.");}
    finally {setBusy(false);}
  }
  async function reviewExtraction(id:string,status:"CONFIRMED"|"DISCARDED") {
    setError("");setMessage("");
    try {
      const response=await fetch("/api/ocr-extractions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const result=await response.json();
      if(!response.ok){setError(result.error||"Unable to update OCR review.");return;}
      setMessage(status==="CONFIRMED"?"OCR draft marked as reviewed. Copy its values into the compliance record after checking the source document.":"OCR draft discarded.");
      router.refresh();
    } catch {setError("Unable to update the OCR review.");}
  }
  return <section className="ops-list-card document-workspace">
    <div className="members-table-head"><div><h2>Document vault & OCR</h2><p>Private document storage with image-based OCR drafts for human review.</p></div></div>
    <form className="ops-form-card" onSubmit={upload}>
      <div className="ops-form-grid">
        <label>Vehicle<select required value={vehicleId} onChange={e=>setVehicleId(e.target.value)}><option value="">Select vehicle</option>{fleet.map(v=><option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select></label>
        <label>Document type<select value={documentKind} onChange={e=>setDocumentKind(e.target.value)}><option value="KENHA_PERMIT">KeNHA permit</option><option value="VEHICLE_INSPECTION">Vehicle inspection</option><option value="COMMERCIAL_INSURANCE">Commercial insurance</option></select></label>
        <label className="ops-wide">Document file<input id="compliance-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" required onChange={e=>setFile(e.target.files?.[0]||null)}/><small>PDF, JPEG, PNG or WebP · Maximum 10 MB. OCR is currently enabled for images only.</small></label>
      </div>
      {error&&<p className="member-message error" role="alert">{error}</p>}
      {message&&<p className="member-message success" role="status">{message}</p>}
      <div className="ops-submit"><small>Files are stored outside the public web directory.</small><button disabled={busy||!file||!vehicleId}><UploadCloud size={15}/>{busy?"Uploading and processing…":"Upload document"}</button></div>
    </form>
    <div className="members-table-head"><div><h2>Stored documents</h2><p>Latest 300 files. Downloads require an authenticated session.</p></div></div>
    {documents.length===0?<div className="members-empty"><FileText size={24}/><b>No documents uploaded</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Vehicle</th><th>Document</th><th>File</th><th>Size</th><th>SHA-256</th><th>Access</th></tr></thead><tbody>{documents.map(d=><tr key={d.id}><td><b>{d.registrationNumber}</b></td><td>{labels[d.documentKind]||d.documentKind}</td><td>{d.originalFileName}</td><td>{(d.fileSizeBytes/1024).toFixed(0)} KB</td><td><code>{d.sha256.slice(0,12)}…</code></td><td><a href={`/api/compliance-documents/${d.id}/download`}>Download</a></td></tr>)}</tbody></table></div>}
    <div className="members-table-head" style={{marginTop:22}}><div><h2>OCR drafts for human review</h2><p>Extracted values are suggestions only. Confirm against the original document before using them.</p></div></div>
    {extractions.length===0?<div className="members-empty"><b>No OCR drafts awaiting review</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Vehicle</th><th>Document</th><th>Extracted fields</th><th>Status</th><th>Review action</th></tr></thead><tbody>{extractions.map(x=><tr key={x.id}><td><b>{x.registrationNumber}</b></td><td>{x.originalFileName}</td><td>{Object.entries(x.extractedFields||{}).filter(([,v])=>v).map(([k,v])=><div key={k}><b>{k}:</b> {v}</div>)}</td><td>{x.status.replace("_"," ")}</td><td>{x.status==="PENDING_REVIEW"?<div className="ocr-actions"><button type="button" onClick={()=>reviewExtraction(x.id,"CONFIRMED")}>Confirm review</button><button type="button" onClick={()=>reviewExtraction(x.id,"DISCARDED")}>Discard</button></div>:"—"}</td></tr>)}</tbody></table></div>}
  </section>;
}
