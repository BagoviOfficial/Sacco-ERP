"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Truck, UserRound, Plus, Store } from "lucide-react";

type Contact = { firstName:string; middleName:string; lastName:string; phone:string; email:string };
type StoreRow = {id:string;storeCode:string;name:string;address:string|null;phone:string|null;status:string;branchName:string|null;ownerFirstName:string|null;ownerLastName:string|null};
type CustomerRow = {id:string;customerNumber:string;status:string;firstName:string;lastName:string;phone:string|null;email:string|null};
type OwnerRow = {id:string;ownerNumber:string;ownerType:string;status:string;firstName:string;lastName:string;phone:string|null;email:string|null};
type Branch = {id:string;code:string;name:string};
const blank:Contact={firstName:"",middleName:"",lastName:"",phone:"",email:""};

function ContactFields({value,onChange}:{value:Contact;onChange:(value:Contact)=>void}) {
  return <div className="ops-form-grid">
    <label>First name<input required minLength={2} value={value.firstName} onChange={e=>onChange({...value,firstName:e.target.value})}/></label>
    <label>Middle name <span>Optional</span><input value={value.middleName} onChange={e=>onChange({...value,middleName:e.target.value})}/></label>
    <label>Last name<input required minLength={2} value={value.lastName} onChange={e=>onChange({...value,lastName:e.target.value})}/></label>
    <label>Phone number<input required type="tel" minLength={7} placeholder="+254…" value={value.phone} onChange={e=>onChange({...value,phone:e.target.value})}/></label>
    <label>Email address <span>Optional</span><input type="email" value={value.email} onChange={e=>onChange({...value,email:e.target.value})}/></label>
  </div>;
}
function EntryForm({title,description,endpoint,payload,buttonLabel,children}:{title:string;description:string;endpoint:string;payload:()=>unknown;buttonLabel:string;children:ReactNode}) {
  const router=useRouter();const [error,setError]=useState("");const [success,setSuccess]=useState("");const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setSuccess("");setBusy(true);
    try{const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload())});const result=await response.json();
      if(!response.ok){setError(result.error||"Unable to save this record.");return;}
      setSuccess("Record saved successfully.");router.refresh();
    }catch{setError("Unable to reach the server. Please try again.");}finally{setBusy(false);}
  }
  return <form className="ops-form-card" onSubmit={submit}><div className="ops-form-title"><div><h2>{title}</h2><p>{description}</p></div><span><Plus size={16}/></span></div>{children}
    {error&&<p className="member-message error" role="alert">{error}</p>}{success&&<p className="member-message success" role="status">{success}</p>}
    <div className="ops-submit"><small>Exact phone or email matches reuse an existing person record.</small><button disabled={busy} type="submit">{busy?"Saving…":buttonLabel}</button></div>
  </form>;
}

export default function OperationsWorkspace({stores,customers,owners,branches}:{stores:StoreRow[];customers:CustomerRow[];owners:OwnerRow[];branches:Branch[]}) {
  const [store,setStore]=useState({storeCode:"",name:"",address:"",phone:"",branchId:""});
  const [storeOwner,setStoreOwner]=useState<Contact>(blank);
  const [customer,setCustomer]=useState<Contact>(blank);const [customerNumber,setCustomerNumber]=useState("");
  const [owner,setOwner]=useState<Contact>(blank);const [ownerNumber,setOwnerNumber]=useState("");const [ownerType,setOwnerType]=useState("INDIVIDUAL");
  return <main className="operations-page">
    <div className="members-breadcrumb"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><span>/</span> Operations</div>
    <div className="members-title-row"><div><span>BUSINESS & SERVICE NETWORK</span><h1>Parcel stores & customers</h1><p>Manage parcel outlets, external service customers and independent truck owners.</p></div>
      <div className="ops-summary"><b>{stores.length}</b><small>Stores</small><b>{customers.length}</b><small>Customers</small><b>{owners.length}</b><small>Truck owners</small></div>
    </div>
    <div className="ops-note"><Store size={17}/><p><b>Membership is not required.</b> A parcel-store owner or truck owner can use SACCO services without becoming a member. If they join later, the same person record can be reused.</p></div>
    <div className="ops-forms">
      <EntryForm title="Register a parcel store" description="Create an outlet and link its owner. Owners may be members or non-members." endpoint="/api/parcel-stores" payload={()=>({...store,owner:storeOwner})} buttonLabel="Register store">
        <div className="ops-form-grid"><label>Store code<input required value={store.storeCode} onChange={e=>setStore({...store,storeCode:e.target.value.toUpperCase()})}/></label><label>Store name<input required minLength={2} value={store.name} onChange={e=>setStore({...store,name:e.target.value})}/></label><label>Store phone<input required type="tel" value={store.phone} onChange={e=>setStore({...store,phone:e.target.value})}/></label><label>Branch <span>Optional</span><select value={store.branchId} onChange={e=>setStore({...store,branchId:e.target.value})}><option value="">Unassigned</option>{branches.map(b=><option key={b.id} value={b.id}>{b.code} · {b.name}</option>)}</select></label><label className="ops-wide">Address<input value={store.address} onChange={e=>setStore({...store,address:e.target.value})}/></label></div>
        <h3 className="ops-subheading">Store owner details</h3><ContactFields value={storeOwner} onChange={setStoreOwner}/>
      </EntryForm>
      <EntryForm title="Register a service customer" description="Register an individual who uses SACCO services without requiring membership." endpoint="/api/service-customers" payload={()=>({...customer,customerNumber})} buttonLabel="Register customer">
        <div className="ops-form-grid"><label>Customer number<input required value={customerNumber} onChange={e=>setCustomerNumber(e.target.value.toUpperCase())}/></label></div><ContactFields value={customer} onChange={setCustomer}/>
      </EntryForm>
      <EntryForm title="Register a truck owner" description="Create an independent owner profile. Vehicles are linked in the fleet module." endpoint="/api/truck-owners" payload={()=>({...owner,ownerNumber,ownerType})} buttonLabel="Register truck owner">
        <div className="ops-form-grid"><label>Owner number<input required value={ownerNumber} onChange={e=>setOwnerNumber(e.target.value.toUpperCase())}/></label><label>Owner type<select value={ownerType} onChange={e=>setOwnerType(e.target.value)}><option value="INDIVIDUAL">Individual</option><option value="SOLE_PROPRIETOR">Sole proprietor</option></select></label></div><ContactFields value={owner} onChange={setOwner}/>
      </EntryForm>
    </div>
    <section className="ops-list-card"><div className="members-table-head"><div><h2>Registered parcel stores</h2><p>Latest 100 stores and their linked owners.</p></div></div>
      {stores.length===0?<div className="members-empty"><Package size={25}/><b>No parcel stores registered</b><p>Use the form above to add the first outlet.</p></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Store</th><th>Owner</th><th>Branch</th><th>Phone</th><th>Status</th></tr></thead><tbody>{stores.map(s=><tr key={s.id}><td><b>{s.name}</b><small className="ops-secondary">{s.storeCode} · {s.address||"Address not recorded"}</small></td><td>{[s.ownerFirstName,s.ownerLastName].filter(Boolean).join(" ")||"Not assigned"}</td><td>{s.branchName||"Unassigned"}</td><td>{s.phone}</td><td><span className="member-status active">{s.status}</span></td></tr>)}</tbody></table></div>}
    </section>
    <div className="ops-lists">
      <section className="ops-list-card"><div className="members-table-head"><div><h2>Service customers</h2><p>Membership-independent customer records.</p></div></div>{customers.length===0?<div className="members-empty"><UserRound size={24}/><b>No service customers yet</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Customer</th><th>Number</th><th>Phone</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><b>{c.firstName} {c.lastName}</b></td><td>{c.customerNumber}</td><td>{c.phone||"—"}</td></tr>)}</tbody></table></div>}</section>
      <section className="ops-list-card"><div className="members-table-head"><div><h2>Truck owners</h2><p>Owners registered independently of membership.</p></div></div>{owners.length===0?<div className="members-empty"><Truck size={24}/><b>No truck owners yet</b></div>:<div className="table-scroll"><table className="members-table"><thead><tr><th>Owner</th><th>Owner number</th><th>Type</th><th>Phone</th></tr></thead><tbody>{owners.map(o=><tr key={o.id}><td><b>{o.firstName} {o.lastName}</b></td><td>{o.ownerNumber}</td><td>{o.ownerType.replace("_"," ")}</td><td>{o.phone||"—"}</td></tr>)}</tbody></table></div>}</section>
    </div>
  </main>;
}
