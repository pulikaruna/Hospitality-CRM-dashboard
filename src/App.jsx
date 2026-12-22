import { useEffect, useMemo, useState } from "react";
import { api } from "./lib/api.js";
import HotelPMS from "./HotelPMS.jsx";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Building2, CalendarDays,
  ChevronDown, CircleHelp, ClipboardList, CreditCard, FileText, LayoutDashboard,
  LifeBuoy, Menu, MessageSquare, Package, Plus, Search, Settings, ShieldCheck,
  Sparkles, Users, Wallet, X, Download, Filter, MoreHorizontal, Clock3
} from "lucide-react";

const navigation = [
  { section: "WORKSPACE", items: [["Overview", LayoutDashboard], ["Leads & Enquiries", Users], ["Bookings", CalendarDays], ["Customers", Building2], ["Operations", ClipboardList]] },
  { section: "MANAGE", items: [["Properties & Rooms", Building2], ["Packages & Tours", Package], ["Suppliers", ShieldCheck], ["Finance", Wallet], ["Invoices", FileText], ["Communications", MessageSquare]] },
  { section: "HOTEL OPERATIONS", items: [["Hotel PMS", CalendarDays]] },
  { section: "ADMINISTRATION", items: [["Team & Roles", Users], ["Reports & Analytics", Activity], ["Settings", Settings]] }
];

const seed = {
  "Leads & Enquiries": [
    { id:"LD-1048", name:"Priya Sharma", contact:"priya.sharma@example.com", requirement:"Corporate stay · 12 rooms", source:"Website", owner:"Alex Kumar", status:"New", value:"₹2,40,000" },
    { id:"LD-1047", name:"Rahul Verma", contact:"+91 98765 43210", requirement:"Dubai family package", source:"WhatsApp", owner:"Maya Joseph", status:"Contacted", value:"₹1,85,000" },
    { id:"LD-1046", name:"Nisha Reddy", contact:"nisha@example.com", requirement:"Annual resort contract", source:"Referral", owner:"Alex Kumar", status:"Qualified", value:"₹5,20,000" },
    { id:"LD-1045", name:"Imran Khan", contact:"+91 99887 76655", requirement:"Airport transfer + hotel", source:"Phone", owner:"Dev Patel", status:"Proposal sent", value:"₹68,500" }
  ],
  "Bookings": [
    { id:"BK-2026-0842", name:"Aarav Mehta", contact:"aarav@example.com", requirement:"Dubai Family Escape", date:"21 Dec 2026", status:"Confirmed", value:"₹86,500" },
    { id:"BK-2026-0841", name:"Sana Iqbal", contact:"+91 98111 22334", requirement:"Deluxe Room · 3 nights", date:"22 Dec 2026", status:"Pending", value:"₹42,000" },
    { id:"BK-2026-0840", name:"Rohan Kapoor", contact:"rohan@example.com", requirement:"Desert Safari + Transfers", date:"23 Dec 2026", status:"Confirmed", value:"₹18,750" },
    { id:"BK-2026-0839", name:"Maya Thomas", contact:"+91 90000 11122", requirement:"Abu Dhabi City Tour", date:"24 Dec 2026", status:"Payment due", value:"₹12,500" }
  ],
  "Customers": [
    { id:"CU-0208", name:"Aarav Mehta", contact:"aarav@example.com", segment:"Leisure", bookings:"4", owner:"Alex Kumar", status:"Active", value:"₹3,42,000" },
    { id:"CU-0207", name:"Summit Corporate", contact:"travel@summit.example", segment:"Corporate", bookings:"12", owner:"Maya Joseph", status:"Active", value:"₹8,60,000" },
    { id:"CU-0206", name:"Sana Iqbal", contact:"+91 98111 22334", segment:"Leisure", bookings:"2", owner:"Dev Patel", status:"Active", value:"₹1,24,000" }
  ],
  "Suppliers": [
    { id:"SP-0108", name:"Ocean Pearl Resort", contact:"reservations@oceanpearl.example", category:"Hotel", location:"Dubai, UAE", status:"Active", value:"Net 30" },
    { id:"SP-0107", name:"Desert Trails LLC", contact:"ops@deserttrails.example", category:"Activities", location:"Dubai, UAE", status:"Review", value:"Net 15" },
    { id:"SP-0106", name:"CityRide Transport", contact:"+971 50 123 4567", category:"Transport", location:"Abu Dhabi, UAE", status:"Active", value:"Prepaid" }
  ],
  "Properties & Rooms": [
    { id:"PR-0024", name:"Ocean Pearl Resort", contact:"Dubai Marina", category:"Hotel", inventory:"86 rooms", occupancy:"78%", status:"Active", value:"4.6 / 5" },
    { id:"PR-0023", name:"Summit City Suites", contact:"Business Bay, Dubai", category:"Serviced apartment", inventory:"42 rooms", occupancy:"64%", status:"Active", value:"4.4 / 5" }
  ],
  "Packages & Tours": [
    { id:"PK-0112", name:"Dubai Family Escape", contact:"5 days / 4 nights", category:"Holiday package", inventory:"18 seats", occupancy:"12 sold", status:"Active", value:"₹86,500" },
    { id:"PK-0111", name:"Desert Safari Premium", contact:"Evening · BBQ dinner", category:"Activity", inventory:"30 seats", occupancy:"21 sold", status:"Active", value:"₹6,800" }
  ],
  "Invoices": [
    { id:"INV-2026-0318", name:"Aarav Mehta", contact:"BK-2026-0842", date:"21 Dec 2026", status:"Paid", value:"₹86,500" },
    { id:"INV-2026-0317", name:"Sana Iqbal", contact:"BK-2026-0841", date:"20 Dec 2026", status:"Due", value:"₹42,000" },
    { id:"INV-2026-0316", name:"Rohan Kapoor", contact:"BK-2026-0840", date:"19 Dec 2026", status:"Paid", value:"₹18,750" }
  ]
};

const configs = {
  "Leads & Enquiries": { singular:"lead", fields:[["name","Contact name"],["contact","Email or phone"],["requirement","Requirement"],["source","Lead source"],["owner","Assigned to"],["value","Estimated value"]], columns:[["id","Lead ID"],["name","Contact"],["requirement","Requirement"],["source","Source"],["owner","Owner"],["value","Est. value"],["status","Status"]] },
  "Bookings": { singular:"booking", fields:[["name","Customer name"],["contact","Email or phone"],["requirement","Service / package"],["date","Booking date"],["value","Booking amount"]], columns:[["id","Booking ID"],["name","Customer"],["requirement","Service"],["date","Date"],["value","Amount"],["status","Status"]] },
  "Customers": { singular:"customer", fields:[["name","Customer name"],["contact","Email or phone"],["segment","Segment"],["owner","Account owner"]], columns:[["id","Customer ID"],["name","Customer"],["contact","Contact"],["segment","Segment"],["owner","Owner"],["value","Lifetime value"],["status","Status"]] },
  "Suppliers": { singular:"supplier", fields:[["name","Supplier name"],["contact","Email or phone"],["category","Category"],["location","Location"],["value","Payment terms"]], columns:[["id","Supplier ID"],["name","Supplier"],["category","Category"],["location","Location"],["value","Terms"],["status","Status"]] },
  "Properties & Rooms": { singular:"property", fields:[["name","Property name"],["contact","Location"],["category","Property type"],["inventory","Room inventory"],["occupancy","Occupancy"]], columns:[["id","Property ID"],["name","Property"],["contact","Location"],["category","Type"],["inventory","Inventory"],["occupancy","Occupancy"],["status","Status"]] },
  "Packages & Tours": { singular:"package", fields:[["name","Package name"],["contact","Duration / details"],["category","Package type"],["inventory","Availability"],["value","Selling price"]], columns:[["id","Package ID"],["name","Package"],["contact","Details"],["category","Type"],["inventory","Availability"],["value","Price"],["status","Status"]] },
  "Invoices": { singular:"invoice", fields:[["name","Bill to"],["contact","Booking reference"],["date","Invoice date"],["value","Invoice amount"]], columns:[["id","Invoice ID"],["name","Bill to"],["contact","Reference"],["date","Date"],["value","Amount"],["status","Payment status"]] }
};

const metrics = [
  { label:"Total revenue", value:"₹18,42,500", change:"+12.8%", note:"vs. last month", icon:Wallet, tone:"violet" },
  { label:"Confirmed bookings", value:"248", change:"+8.2%", note:"vs. last month", icon:CalendarDays, tone:"blue" },
  { label:"New enquiries", value:"186", change:"+18.4%", note:"vs. last month", icon:Users, tone:"amber" },
  { label:"Pending payments", value:"₹3,24,800", change:"6 overdue", note:"needs attention", icon:CreditCard, tone:"rose" }
];

const activities = [
  ["New enquiry received","Priya Sharma · Corporate stay request","8 min ago","blue"],
  ["Booking payment completed","BK-2026-0837 · ₹24,500 received","32 min ago","green"],
  ["Supplier confirmation pending","Ocean Pearl Resort · 2 rooms","1 hour ago","amber"],
  ["Follow-up reminder","Call Rahul Verma about quotation QT-104","2 hours ago","violet"]
];

function readStore() {
  try {
    const saved = localStorage.getItem("hospitality360-demo-data");
    return saved ? { ...seed, ...JSON.parse(saved) } : seed;
  } catch { return seed; }
}

function App() {
  const [active,setActive] = useState("Overview");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [query,setQuery] = useState("");
  const [showNotifications,setShowNotifications] = useState(false);
  const [records,setRecords] = useState(readStore);
  const [modalOpen,setModalOpen] = useState(false);
  const [form,setForm] = useState({});
  const [notice,setNotice] = useState("");
  const [apiToken,setApiToken] = useState(() => localStorage.getItem("hospitality360-token") || "");
  const [liveUser,setLiveUser] = useState(null);
  const [loginOpen,setLoginOpen] = useState(false);
  const [loginForm,setLoginForm] = useState({tenant:"",email:"",password:""});
  const [loginBusy,setLoginBusy] = useState(false);
  const [loginError,setLoginError] = useState("");
  const [apiBusy,setApiBusy] = useState(false);

  const rows = records[active] || [];
  const config = configs[active];
  const filtered = useMemo(() => rows.filter(r => Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase())),[rows,query]);
  useEffect(() => {
    if (!apiToken) return;
    let cancelled = false;
    (async () => {
      try {
        const session = await api.me(apiToken);
        if (cancelled) return;
        setLiveUser(session.user);
        await loadLiveRecords(apiToken);
      } catch {
        localStorage.removeItem("hospitality360-token");
        if (!cancelled) { setApiToken(""); setLiveUser(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [apiToken]);

  async function loadLiveRecords(token) {
    setApiBusy(true);
    try {
      const [leadResult, bookingResult, customerResult, supplierResult, propertyResult, packageResult, invoiceResult] = await Promise.all([
        api.list("leads",token), api.list("bookings",token), api.list("customers",token),
        api.list("suppliers",token), api.list("properties",token), api.list("packages",token), api.list("invoices",token)
      ]);
      const money = (value,currency="INR") => new Intl.NumberFormat("en-IN",{style:"currency",currency,maximumFractionDigits:0}).format(Number(value||0));
      const title = (value) => String(value||"").replaceAll("_"," ").replace(/^./,letter=>letter.toUpperCase());
      setRecords(previous => ({
        ...previous,
        "Leads & Enquiries": leadResult.data.map(row=>({id:row.id,_uuid:row.id,name:row.contact_name,contact:row.email||row.phone||"—",requirement:row.requirement,source:row.source||"—",owner:"Workspace team",status:title(row.stage),value:money(row.estimated_value)})),
        "Bookings": bookingResult.data.map(row=>({id:row.booking_code,_uuid:row.id,name:row.customer_name||"Customer",contact:"—",requirement:row.service_name,date:row.start_date||"—",status:title(row.status),value:money(row.total_amount,row.currency||"INR")})),
        "Customers": customerResult.data.map(row=>({id:row.id,_uuid:row.id,name:row.name,contact:row.email||row.phone||"—",segment:row.segment||"—",bookings:"—",owner:"Workspace team",status:title(row.status),value:"—"})),
        "Suppliers": supplierResult.data.map(row=>({id:row.id,_uuid:row.id,name:row.name,contact:row.email||row.phone||"—",category:row.category||"—",location:row.location||"—",value:row.payment_terms||"—",status:title(row.status)})),
        "Properties & Rooms": propertyResult.data.map(row=>({id:row.id,_uuid:row.id,name:row.name,contact:row.location||"—",category:row.property_type||"—",inventory:String(row.room_count||0)+" rooms",occupancy:String(row.occupancy_pct||0)+"%",status:title(row.status),value:"—"})),
        "Packages & Tours": packageResult.data.map(row=>({id:row.id,_uuid:row.id,name:row.name,contact:row.details||"—",category:row.package_type||"—",inventory:String(row.availability_units||0)+" available",occupancy:"—",status:title(row.status),value:money(row.price,row.currency||"INR")})),
        "Invoices": invoiceResult.data.map(row=>({id:row.invoice_number,_uuid:row.id,name:row.bill_to,contact:row.booking_ref||"—",date:row.invoice_date||"—",status:title(row.status),value:money(row.amount,row.currency||"INR")}))
      }));
    } catch (error) {
      setNotice("Live data could not be loaded: "+error.message);
      setTimeout(()=>setNotice(""),3500);
    } finally { setApiBusy(false); }
  }

  async function connectWorkspace(event) {
    event.preventDefault();
    setLoginBusy(true); setLoginError("");
    try {
      const result = await api.login(loginForm);
      localStorage.setItem("hospitality360-token",result.token);
      setApiToken(result.token);
      setLiveUser(result.user);
      setLoginOpen(false);
      setLoginForm({tenant:"",email:"",password:""});
      setNotice("Connected to "+result.user.tenant);
      setTimeout(()=>setNotice(""),2800);
    } catch(error) { setLoginError(error.message); }
    finally { setLoginBusy(false); }
  }

  function disconnectWorkspace() {
    localStorage.removeItem("hospitality360-token");
    setApiToken(""); setLiveUser(null); setRecords(readStore());
    setNotice("Disconnected from live workspace");
    setTimeout(()=>setNotice(""),2800);
  }


  async function saveRecord(e) {
    e.preventDefault();
    if (apiToken && ["Leads & Enquiries","Bookings","Customers","Suppliers","Properties & Rooms","Packages & Tours","Invoices"].includes(active)) {
      try {
        const resourceMap={"Leads & Enquiries":"leads","Bookings":"bookings","Customers":"customers","Suppliers":"suppliers","Properties & Rooms":"properties","Packages & Tours":"packages","Invoices":"invoices"};
        const amount = Number(String(form.value||"0").replace(/[^0-9.]/g,""));
        const data = active==="Leads & Enquiries"
          ? {contact_name:form.name,email:form.contact.includes("@")?form.contact:undefined,phone:form.contact.includes("@")?undefined:form.contact,requirement:form.requirement,source:form.source,estimated_value:amount}
          : active==="Bookings"
          ? {booking_code:"BK-"+Date.now().toString().slice(-8),service_name:form.requirement,start_date:form.date||undefined,total_amount:amount,currency:"INR",status:"pending"}
          : active==="Customers"
          ? {name:form.name,email:form.contact.includes("@")?form.contact:undefined,phone:form.contact.includes("@")?undefined:form.contact,segment:form.segment,status:"active"}
          : active==="Suppliers"
          ? {name:form.name,email:form.contact.includes("@")?form.contact:undefined,phone:form.contact.includes("@")?undefined:form.contact,category:form.category,location:form.location,payment_terms:form.value,status:"active"}
          : active==="Properties & Rooms"
          ? {name:form.name,location:form.contact,property_type:form.category,room_count:Number(String(form.inventory||"0").replace(/[^0-9]/g,"")),occupancy_pct:Number(String(form.occupancy||"0").replace(/[^0-9.]/g,"")),status:"active"}
          : active==="Packages & Tours"
          ? {name:form.name,details:form.contact,package_type:form.category,availability_units:Number(String(form.inventory||"0").replace(/[^0-9]/g,"")),price:amount,currency:"INR",status:"active"}
          : {invoice_number:"INV-"+Date.now().toString().slice(-8),bill_to:form.name,booking_ref:form.contact,invoice_date:form.date||undefined,amount,currency:"INR",status:"due"};
        await api.create(resourceMap[active],data,apiToken);
        await loadLiveRecords(apiToken);
        setModalOpen(false); setForm({}); setNotice(config.singular+" saved to live workspace"); setTimeout(()=>setNotice(""),2800);
      } catch(error) { setNotice("Save failed: "+error.message); setTimeout(()=>setNotice(""),3500); }
      return;
    }
    const prefix = ({ "Leads & Enquiries":"LD",Bookings:"BK",Customers:"CU",Suppliers:"SP","Properties & Rooms":"PR","Packages & Tours":"PK",Invoices:"INV" })[active] || "REC";
    const newRecord = { ...form, id: prefix + "-" + String(Date.now()).slice(-5), status: active === "Invoices" ? "Due" : "New" };
    const next = { ...records, [active]: [newRecord,...rows] };
    setRecords(next);
    try { localStorage.setItem("hospitality360-demo-data",JSON.stringify(next)); } catch {}
    setModalOpen(false); setForm({}); setNotice(config.singular + " added successfully"); setTimeout(()=>setNotice(""),2800);
  }

  async function changeStatus(id,status) {
    if (apiToken && ["Leads & Enquiries","Bookings","Customers","Suppliers","Properties & Rooms","Packages & Tours","Invoices"].includes(active)) {
      const row=rows.find(item=>item.id===id);
      const stageMap={"Proposal sent":"proposal_sent","Payment due":"payment_due"};
      const field=active==="Leads & Enquiries"?"stage":"status";
      const resourceMap={"Leads & Enquiries":"leads","Bookings":"bookings","Customers":"customers","Suppliers":"suppliers","Properties & Rooms":"properties","Packages & Tours":"packages","Invoices":"invoices"};
      const value=stageMap[status]||status.toLowerCase().replaceAll(" ","_");
      try {
        await api.update(resourceMap[active],row?row._uuid||row.id:id,{[field]:value},apiToken);
        await loadLiveRecords(apiToken);
      } catch(error) { setNotice("Status update failed: "+error.message); setTimeout(()=>setNotice(""),3500); }
      return;
    }
    const next = { ...records, [active]: rows.map(r=>r.id===id?{...r,status}:r) };
    setRecords(next);
    try { localStorage.setItem("hospitality360-demo-data",JSON.stringify(next)); } catch {}
  }

  function exportCsv() {
    const cols = config?.columns || [];
    const lines = [cols.map(c=>c[1]).join(","),...filtered.map(r=>cols.map(c=>'"'+String(r[c[0]]??"").replaceAll('"','""')+'"').join(","))];
    const blob = new Blob([lines.join("\n")],{type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=active.toLowerCase().replaceAll(" ","-")+".csv"; a.click(); URL.revokeObjectURL(url);
  }

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen?"sidebar-open":""}`}>
      <div className="brand"><div className="brand-mark"><Building2 size={21}/></div><div><strong>Hospitality<span>360</span></strong><small>BUSINESS PLATFORM</small></div><button className="icon-button mobile-close" onClick={()=>setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <button className="workspace-switch" onClick={()=>liveUser?disconnectWorkspace():setLoginOpen(true)}><div className="workspace-avatar">{liveUser?(liveUser.name||"W").slice(0,1).toUpperCase():"S"}</div><div className="workspace-copy"><strong>{liveUser?.tenant||"Summit Hospitality"}</strong><small>{liveUser?"Live workspace · "+liveUser.role:"Demo workspace · Connect live"}</small></div><ChevronDown size={15}/></button>
      <nav className="side-nav">{navigation.map(group=><div className="nav-group" key={group.section}><p className="nav-heading">{group.section}</p>{group.items.map(([label,Icon])=><button key={label} onClick={()=>{setActive(label);setQuery("");setMobileOpen(false)}} className={`nav-item ${active===label?"active":""}`}><Icon size={17}/><span>{label}</span>{label==="Leads & Enquiries"&&<em>{records["Leads & Enquiries"].length}</em>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><LifeBuoy size={17}/></div><strong>Need a hand?</strong><p>Visit the help centre for quick guidance.</p><button onClick={()=>setActive("Help centre")}>Open help centre ↗</button></div><div className="user-profile"><div className="user-avatar">AK</div><div className="user-copy"><strong>{liveUser?.name||"Alex Kumar"}</strong><small>{liveUser?liveUser.role+" · Live":"Workspace admin · Demo"}</small></div><button className="icon-button" aria-label="Profile settings"><Settings size={17}/></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div></div><div className="topbar-actions"><label className="global-search"><Search size={16}/><input placeholder="Search current list..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></label><div className="notification-wrap"><button className="icon-button notification-button" onClick={()=>setShowNotifications(!showNotifications)} aria-label="Notifications"><Bell size={19}/><i/></button>{showNotifications&&<div className="notification-popover"><strong>Notifications</strong><p>You’re all caught up for now.</p></div>}</div><div className="top-avatar">AK</div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> {liveUser?"LIVE WORKSPACE · HOSPITALITY360":"DEMO WORKSPACE · HOSPITALITY360"}</div><h1>{active==="Overview"?"Good evening, Alex":active}</h1><p className="page-subtitle">{active==="Overview"?"Here’s what’s happening across your hospitality business today.":`Manage your ${active.toLowerCase()} in one place.`}</p></div>{config&&<button className="primary-button" onClick={()=>{setForm({});setModalOpen(true)}}><Plus size={17}/> Add {config.singular}</button>}</div>
        {active==="Overview"?<>
          <div className="demo-banner"><Sparkles size={15}/><span><strong>{liveUser?"Connected live workspace":"Interactive demo environment"}</strong> — {liveUser?"CRM records are being read from your authenticated workspace API.":"sample figures are illustrative. Records you add are saved in this browser only."}</span><button className="banner-action" onClick={()=>liveUser?disconnectWorkspace():setLoginOpen(true)}>{liveUser?"Disconnect":"Connect live workspace"}</button></div>
          <section className="metric-grid">{metrics.map(m=><article className="metric-card" key={m.label}><div className="metric-top"><span>{m.label}</span><div className={`metric-icon ${m.tone}`}><m.icon size={18}/></div></div><div className="metric-value">{m.value}</div><div className="metric-foot"><span className={m.tone==="rose"?"trend-alert":"trend-up"}>{m.tone==="rose"?<ArrowDownRight size={14}/>:<ArrowUpRight size={14}/>} {m.change}</span><span>{m.note}</span></div></article>)}</section>
          <section className="content-grid"><article className="panel revenue-panel"><div className="panel-heading"><div><h2>Revenue overview</h2><p>Illustrative business performance</p></div><select aria-label="Revenue period" defaultValue="7 days"><option>7 days</option><option>30 days</option><option>90 days</option></select></div><div className="revenue-summary"><strong>₹6,84,200</strong><span className="trend-up"><ArrowUpRight size={14}/> 14.6%</span><small>Revenue this week</small></div><div className="chart-area"><div className="chart-y"><span>₹2L</span><span>₹1.5L</span><span>₹1L</span><span>₹50k</span><span>₹0</span></div><div className="chart-main"><div className="chart-gridlines"><i/><i/><i/><i/><i/></div><svg className="revenue-chart" viewBox="0 0 650 180" preserveAspectRatio="none" role="img" aria-label="Illustrative revenue trend"><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7468e8" stopOpacity=".24"/><stop offset="100%" stopColor="#7468e8" stopOpacity="0"/></linearGradient></defs><path d="M0 143 C38 138 48 116 90 121 S150 137 185 105 S250 112 278 83 S340 100 370 70 S430 78 463 57 S530 64 555 37 S610 45 650 14 L650 180 L0 180Z" fill="url(#areaFill)"/><path d="M0 143 C38 138 48 116 90 121 S150 137 185 105 S250 112 278 83 S340 100 370 70 S430 78 463 57 S530 64 555 37 S610 45 650 14" fill="none" stroke="#7568e8" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg><div className="chart-x"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div></div></article>
          <article className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest updates from your team</p></div><button className="text-button" onClick={()=>setActive("Operations")}>View all</button></div><div className="activity-list">{activities.map(([title,desc,time,tone])=><div className="activity-item" key={title}><div className={`activity-dot ${tone}`}><span/></div><div className="activity-copy"><strong>{title}</strong><p>{desc}</p><small>{time}</small></div></div>)}</div></article></section>
          <section className="panel bookings-panel"><div className="panel-heading"><div><h2>Recent bookings</h2><p>Keep track of your latest reservations</p></div><button className="text-button" onClick={()=>setActive("Bookings")}>View all bookings ↗</button></div><DataTable rows={records.Bookings.slice(0,4)} columns={configs.Bookings.columns} onStatus={changeStatus}/></section>
        </>:active==="Hotel PMS"?<HotelPMS apiToken={apiToken}/>:config?<section className="panel records-panel"><div className="panel-heading"><div><h2>{active} register</h2><p>{filtered.length} records · Search, update status or export your list</p></div><div className="table-actions"><button className="secondary-button" onClick={exportCsv}><Download size={14}/> Export CSV</button><button className="secondary-button" onClick={()=>setQuery("")}><Filter size={14}/> Clear filter</button></div></div><DataTable rows={filtered} columns={config.columns} onStatus={changeStatus}/></section>:<section className="panel module-placeholder"><div className="placeholder-icon"><ClipboardList size={25}/></div><h2>{active}</h2><p>This workspace section is planned for a later development phase. Core CRM registers are now interactive with browser-local demo records.</p><span className="coming-soon">NEXT DEVELOPMENT PHASE</span></section>}
        <footer className="page-footer"><span>© 2026 Hospitality360 CRM</span><span><CircleHelp size={14}/> {liveUser?"Live API · "+liveUser.tenant:"Demo data · Not connected to a live database"}</span></footer>
      </div>
    </main>
    {loginOpen&&<div className="modal-backdrop"><form className="record-modal" onSubmit={connectWorkspace}><div className="modal-head"><div><span className="eyebrow">SECURE WORKSPACE LOGIN</span><h2>Connect live workspace</h2><p>Sign in with the workspace account provisioned by your administrator.</p></div><button type="button" className="icon-button" onClick={()=>setLoginOpen(false)} aria-label="Close"><X size={19}/></button></div><div className="form-grid login-grid"><label className="form-field"><span>Workspace slug</span><input required value={loginForm.tenant} onChange={e=>setLoginForm({...loginForm,tenant:e.target.value})} placeholder="demo-hospitality"/></label><label className="form-field"><span>Email</span><input type="email" required value={loginForm.email} onChange={e=>setLoginForm({...loginForm,email:e.target.value})} placeholder="owner@example.com"/></label><label className="form-field full-field"><span>Password</span><input type="password" required value={loginForm.password} onChange={e=>setLoginForm({...loginForm,password:e.target.value})} placeholder="Workspace password"/></label></div>{loginError&&<p className="login-error">{loginError}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setLoginOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={loginBusy}>{loginBusy?"Connecting…":"Connect workspace"}</button></div></form></div>}{modalOpen&&config&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setModalOpen(false)}}><form className="record-modal" onSubmit={saveRecord}><div className="modal-head"><div><span className="eyebrow">NEW RECORD</span><h2>Add {config.singular}</h2><p>Enter the details below to add it to this demo workspace.</p></div><button type="button" className="icon-button" onClick={()=>setModalOpen(false)} aria-label="Close"><X size={19}/></button></div><div className="form-grid">{config.fields.map(([key,label])=><label key={key} className="form-field"><span>{label}</span><input type={key==="date"?"date":"text"} required value={form[key]||""} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder={label}/></label>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModalOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Plus size={15}/> Save {config.singular}</button></div></form></div>}
    {notice&&<div className="toast"><span>✓</span>{notice}</div>}
  </div>;
}

function DataTable({rows,columns,onStatus}) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(([key,label])=><th key={key}>{label.toUpperCase()}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.id}>{columns.map(([key])=><td key={key}>{key==="id"?<span className="booking-ref">{row[key]}</span>:key==="name"?<strong>{row[key]}</strong>:key==="status"?(onStatus?<select className={`status-select ${String(row[key]).toLowerCase().replaceAll(" ","-")}`} value={row[key]} onChange={e=>onStatus(row.id,e.target.value)} aria-label={`Status for ${row.id}`}>{["New","Contacted","Qualified","Proposal sent","Won","Lost","Confirmed","Pending","Payment due","Completed","Active","Inactive","Maintenance","Review","Draft","Archived","Paid","Due","Overdue","Void","Cancelled"].map(s=><option key={s}>{s}</option>)}</select>:<span className={`status ${String(row[key]).toLowerCase().replaceAll(" ","-")}`}>{row[key]}</span>):row[key]||"—"}</td>)}</tr>)}</tbody></table>{rows.length===0&&<div className="empty-state">No records found. Try another search or add a new record.</div>}</div>;
}

export default App;
