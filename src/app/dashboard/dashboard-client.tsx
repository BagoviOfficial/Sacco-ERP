"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

import { Activity, Bell, BusFront, CalendarDays, CheckCircle2, ChevronDown, CircleAlert, ClipboardCheck, FileText, LayoutDashboard, Menu, MoreHorizontal, Package, Search, Settings2, ShieldCheck, Truck, Users, WalletCards } from "lucide-react";
import { useState } from "react";

const links = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Membership", icon: Users, count: "248" },
  { label: "Parcel stores", icon: Package },
  { label: "Fleet & vehicles", icon: Truck },
  { label: "Compliance", icon: ShieldCheck, count: "12" },
  { label: "Billing & payments", icon: WalletCards },
  { label: "Reports", icon: ClipboardCheck }
];

const activity = [
  ["Member registration received", "Nairobi Branch · 12 minutes ago", Users],
  ["Insurance details updated", "KDA 482M · 48 minutes ago", ShieldCheck],
  ["Vehicle added to fleet", "KDG 921P · 2 hours ago", Truck],
  ["Payment recorded", "M-Pesa · 3 hours ago", WalletCards]
] as const;

export default function DashboardClient() {
  const router = useRouter();
  const [active, setActive] = useState("Overview");
  const [open, setOpen] = useState(false);
  return <main className="layout">
    <aside className={"sidebar " + (open ? "open" : "")}>
      <div className="brand"><div className="brand-icon"><BusFront size={22}/></div><div><b>SACCO<span>ERP</span></b><small>TRANSPORT MANAGEMENT</small></div><button className="close" onClick={() => setOpen(false)}>×</button></div>
      <div className="organisation"><div className="org-mark">NH</div><div><b>Northern Highways</b><small>Transporters SACCO</small></div><ChevronDown size={15}/></div>
      <div className="nav-title">WORKSPACE</div>
      <nav>{links.map(({label,icon:Icon,count}) => <button key={label} disabled={!["Overview","Membership","Parcel stores","Fleet & vehicles","Compliance"].includes(label)} onClick={() => {setActive(label);setOpen(false);if(label==="Membership")router.push("/dashboard/members");else if(label==="Parcel stores")router.push("/dashboard/operations");else if(label==="Fleet & vehicles")router.push("/dashboard/fleet");else if(label==="Compliance")router.push("/dashboard/fleet#compliance");else router.push("/dashboard");}} className={"nav-link " + (active===label?"active":"")}><Icon size={18}/><span>{label}</span>{count && <small>{count}</small>}</button>)}</nav>
      <div className="nav-title admin">ADMINISTRATION</div>
      <nav><button className="nav-link" onClick={() => {setActive("Staff & access");setOpen(false);router.push("/dashboard/staff");}}><Users size={18}/><span>Staff & access</span></button><button className="nav-link" disabled><Settings2 size={18}/><span>System settings</span></button></nav>
      <div className="side-bottom"><div className="health"><Activity size={17}/><b>System operational</b><p>Core services are running normally.</p><small>● All systems healthy</small></div><div className="credit">POWERED BY <b>BAGOVI TECHNOLOGIES</b></div></div>
    </aside>
    <section className="main">
      <header className="topbar"><div className="crumb"><button className="mobile" onClick={()=>setOpen(true)}><Menu size={20}/></button>Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><label className="search"><Search size={16}/><input placeholder="Search anything..."/></label><button className="bell" disabled><Bell size={19}/><i/></button><div className="user"><div>AD</div><span><b>Administrator</b><small>Super Admin</small></span><ChevronDown size={14}/></div><button className="signout" onClick={async () => { await authClient.signOut(); router.push("/sign-in"); router.refresh(); }}>Sign out</button></div></header>
      <div className="content">
        <div className="welcome"><div><small>DEMO DATA · FRIDAY, 18 DECEMBER 2026</small><h1>Good evening, Administrator <em>✦</em></h1><p>Here is what is happening across your SACCO today.</p></div><div className="actions"><button disabled><CalendarDays size={15}/> Last 30 days <ChevronDown size={13}/></button><button className="primary" disabled>＋ Quick action <ChevronDown size={13}/></button></div></div>
        <div className="metrics">
          <article><div>Registered members <i className="blue"><Users size={18}/></i></div><strong>248</strong><small><b>↗ 8.2%</b> vs last month</small></article>
          <article><div>Active vehicles <i className="purple"><Truck size={18}/></i></div><strong>186</strong><small><b>↗ 5.4%</b> vs last month</small></article>
          <article><div>Parcel stores <i className="gold"><Package size={18}/></i></div><strong>32</strong><small><b>↗ 3.1%</b> vs last month</small></article>
          <article><div>Compliance attention <i className="red"><CircleAlert size={18}/></i></div><strong>12 <sup>records</sup></strong><small className="warn">4 urgent · Require attention</small></article>
        </div>
        <div className="columns">
          <article className="panel"><div className="panel-head"><div><h2>Financial overview</h2><p>Income collected across SACCO services</p></div><MoreHorizontal size={19}/></div><div className="total">KES 2,840,500 <b>↗ 12.8%</b><small>Collected this month</small></div><div className="chart"><div className="axis"><span>800k</span><span>600k</span><span>400k</span><span>200k</span><span>0</span></div><div className="plot"><div className="grid"><i/><i/><i/><i/><i/></div><svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-label="Illustrative income trend"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#315f8b" stopOpacity=".22"/><stop offset="1" stopColor="#315f8b" stopOpacity="0"/></linearGradient></defs><path d="M0 140 C40 130 55 115 90 122 S140 140 170 108 S220 88 250 100 S300 115 330 80 S380 88 410 65 S460 78 490 50 S540 58 570 30 L600 20 L600 180 L0 180Z" fill="url(#fade)"/><path d="M0 140 C40 130 55 115 90 122 S140 140 170 108 S220 88 250 100 S300 115 330 80 S380 88 410 65 S460 78 490 50 S540 58 570 30 L600 20" fill="none" stroke="#315f8b" strokeWidth="3"/></svg><div className="dates"><span>1 Dec</span><span>5 Dec</span><span>10 Dec</span><span>15 Dec</span><span>18 Dec</span></div></div></div><div className="legend"><span>● Current period</span><span>● Previous period</span></div></article>
          <article className="panel"><div className="panel-head"><div><h2>Compliance overview</h2><p>Vehicle documentation status</p></div><a>View all →</a></div><div className="score"><div className="donut"><div><b>93%</b><small>Compliant</small></div></div><div><b>Fleet health</b><p>Most vehicles have up-to-date documents.</p><small className="green"><CheckCircle2 size={14}/> Good standing</small></div></div><div className="status"><div><span>● Valid documents</span><b>174</b></div><div><span>● Expiring soon</span><b>8</b></div><div><span>● Expired / missing</span><b>4</b></div></div><div className="notice"><CircleAlert size={14}/> 4 vehicles need immediate review.</div></article>
        </div>
        <div className="columns lower">
          <article className="panel"><div className="panel-head"><div><h2>Recent activity</h2><p>Latest updates from your organisation</p></div><a>Activity log →</a></div>{activity.map(([title,detail,Icon])=><div className="activity" key={title}><i><Icon size={17}/></i><div><b>{title}</b><small>{detail}</small></div></div>)}</article>
          <article className="panel"><div className="panel-head"><div><h2>Upcoming renewals</h2><p>Documents requiring attention</p></div><MoreHorizontal size={19}/></div><div className="renewal"><ShieldCheck size={18}/><div><b>Insurance policy</b><small>KDA 482M · Expires 21 Dec</small></div><label>3 days</label></div><div className="renewal"><FileText size={18}/><div><b>KeNHA permit</b><small>KDG 921P · Expires 23 Dec</small></div><label>5 days</label></div><div className="renewal"><ClipboardCheck size={18}/><div><b>Vehicle inspection</b><small>KCU 114B · Expires 25 Dec</small></div><label>7 days</label></div><a className="calendar">View compliance calendar →</a></article>
        </div>
        <footer>© 2026 SACCO ERP · BAGOVI TECHNOLOGIES <span>Designed for dependable transport operations.</span></footer>
      </div>
    </section>
  </main>;
}
