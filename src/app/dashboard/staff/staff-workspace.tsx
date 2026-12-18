"use client";

import { useCallback, useEffect, useState } from "react";

type Staff = { id:string; employeeNumber:string; accessRole:string; jobTitle:string|null; status:string; firstName:string; lastName:string; email:string; branchName:string|null };
type User = { id:string; name:string; email:string };
type Person = { id:string; firstName:string; lastName:string; phone:string|null };
type Branch = { id:string; code:string; name:string };
type Directory = { staff:Staff[]; unassignedUsers:User[]; people:Person[]; branches:Branch[] };
const roles=["ADMIN","OPERATIONS","COMPLIANCE","FINANCE","READ_ONLY"];

export default function StaffWorkspace(){
  const [data,setData]=useState<Directory>({staff:[],unassignedUsers:[],people:[],branches:[]});
  const [userId,setUserId]=useState(""); const [personId,setPersonId]=useState("");
  const [employeeNumber,setEmployeeNumber]=useState(""); const [jobTitle,setJobTitle]=useState("");
  const [branchId,setBranchId]=useState(""); const [accessRole,setAccessRole]=useState("READ_ONLY");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  const refresh=useCallback(async()=>{const r=await fetch("/api/staff");const j=await r.json();if(r.ok)setData(j);else setMessage(j.error||"Unable to load staff records.");},[]);
  useEffect(()=>{let active=true;fetch("/api/staff").then(r=>r.json().then(j=>({r,j}))).then(({r,j})=>{if(!active)return;if(r.ok)setData(j);else setMessage(j.error||"Unable to load staff records.");}).catch(()=>{if(active)setMessage("Unable to load staff records.");});return()=>{active=false;};},[]);
  async function create(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    try{const r=await fetch("/api/staff",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({authUserId:userId,personId,employeeNumber,jobTitle,branchId,accessRole})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Staff profile could not be created.");setMessage("Staff profile created.");setUserId("");setPersonId("");setEmployeeNumber("");setJobTitle("");setBranchId("");setAccessRole("READ_ONLY");await refresh();}
    catch(e){setMessage(e instanceof Error?e.message:"An unexpected error occurred.");}finally{setBusy(false);}
  }
  async function update(row:Staff,role:string,status:string){
    setMessage("");const r=await fetch("/api/staff",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:row.id,accessRole:role,status})});const j=await r.json();if(!r.ok){setMessage(j.error||"Update failed.");return;}setMessage("Staff access updated.");await refresh();
  }
  return <div>
    <div className="members-title-row"><div><span>ADMINISTRATION</span><h1>Staff & access control</h1><p>Assign staff roles and manage access to SACCO workspaces.</p></div><div className="member-total"><b>{data.staff.length}</b><small>Staff profiles</small></div></div>
    <section className="members-table-card" style={{padding:20,marginBottom:20}}>
      <h2>Assign a staff account</h2><p>Select an existing sign-in account and its matching SACCO person record.</p>
      <form onSubmit={create} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12,marginTop:16}}>
        <label>Login account<select required value={userId} onChange={e=>setUserId(e.target.value)}><option value="">Select account</option>{data.unassignedUsers.map(u=><option key={u.id} value={u.id}>{u.name} — {u.email}</option>)}</select></label>
        <label>Person record<select required value={personId} onChange={e=>setPersonId(e.target.value)}><option value="">Select person</option>{data.people.map(p=><option key={p.id} value={p.id}>{p.firstName} {p.lastName}{p.phone?" — "+p.phone:""}</option>)}</select></label>
        <label>Employee number<input required value={employeeNumber} onChange={e=>setEmployeeNumber(e.target.value)} placeholder="e.g. EMP-001"/></label>
        <label>Job title<input value={jobTitle} onChange={e=>setJobTitle(e.target.value)} placeholder="e.g. Compliance Officer"/></label>
        <label>Branch<select value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="">Not assigned</option>{data.branches.map(b=><option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}</select></label>
        <label>Access role<select value={accessRole} onChange={e=>setAccessRole(e.target.value)}>{roles.map(r=><option key={r} value={r}>{r.replace("_"," ")}</option>)}</select></label>
        <button type="submit" disabled={busy||!data.unassignedUsers.length||!data.people.length} style={{alignSelf:"end",minHeight:42,background:"#1c3b5d",color:"white",border:0,borderRadius:7,padding:"0 18px"}}>{busy?"Saving…":"Create staff profile"}</button>
      </form>
      {message&&<p role="status" style={{marginTop:12,fontSize:12}}>{message}</p>}
    </section>
    <section className="members-table-card"><div className="members-table-head"><div><h2>Current staff access</h2><p>Suspending a profile revokes its application permissions.</p></div></div>
      <div className="table-scroll"><table className="members-table"><thead><tr><th>Staff member</th><th>Employee no.</th><th>Branch</th><th>Role</th><th>Status</th></tr></thead><tbody>
      {data.staff.map(row=><tr key={row.id}><td><b>{row.firstName} {row.lastName}</b><small style={{display:"block"}}>{row.email}</small></td><td>{row.employeeNumber}</td><td>{row.branchName||"—"}</td><td><select aria-label={"Role for "+row.email} value={row.accessRole} onChange={e=>update(row,e.target.value,row.status)}>{roles.map(r=><option key={r} value={r}>{r.replace("_"," ")}</option>)}</select></td><td><select aria-label={"Status for "+row.email} value={row.status} onChange={e=>update(row,row.accessRole,e.target.value)}><option value="ACTIVE">ACTIVE</option><option value="SUSPENDED">SUSPENDED</option></select></td></tr>)}
      {data.staff.length===0&&<tr><td colSpan={5}>No staff profiles have been assigned yet.</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
