import { useEffect, useMemo, useState } from "react";
import { CalendarDays, BedDouble, Brush, Users, Building2, CreditCard, Plus, Download, Search, RefreshCw } from "lucide-react";
import { api } from "./lib/api.js";

const modules = {
  Reservations: {
    resource:"reservations", singular:"reservation",
    fields:[["reservation_code","Reservation code"],["property_id","Property ID"],["room_id","Room ID (optional)"],["guest_name","Guest name"],["guest_email","Guest email"],["guest_phone","Guest phone"],["source","Booking source","select","direct,walk_in,b2b_agent,booking_com,expedia,corporate,other"],["check_in","Check-in","date"],["check_out","Check-out","date"],["adults","Adults","number"],["children","Children","number"],["total_amount","Total amount","number"],["currency","Currency"],["special_requests","Special requests"]],
    columns:[["reservation_code","Reservation"],["guest_name","Guest"],["property_id","Property"],["source","Source"],["check_in","Check-in"],["check_out","Check-out"],["total_amount","Amount"],["status","Status"]],
    status:["pending","confirmed","checked_in","checked_out","cancelled","no_show"]
  },
  "Room Types": {
    resource:"room_types", singular:"room type",
    fields:[["property_id","Property ID"],["name","Room type name"],["code","Room type code"],["capacity","Guest capacity","number"],["base_rate","Base nightly rate","number"],["currency","Currency"]],
    columns:[["name","Room type"],["code","Code"],["property_id","Property"],["capacity","Capacity"],["base_rate","Base rate"],["status","Status"]],
    status:["active","inactive"]
  },
  "Room Inventory": {
    resource:"rooms", singular:"room",
    fields:[["property_id","Property ID"],["room_type_id","Room type ID"],["room_number","Room number"],["floor","Floor"],["status","Room status","select","available,occupied,out_of_order,maintenance"],["housekeeping_status","Housekeeping status","select","clean,dirty,in_progress,inspected"]],
    columns:[["room_number","Room"],["property_id","Property"],["room_type_id","Room type"],["floor","Floor"],["status","Status"],["housekeeping_status","Housekeeping"]],
    status:["available","occupied","out_of_order","maintenance"]
  },
  Housekeeping: {
    resource:"housekeeping_tasks", singular:"task",
    fields:[["property_id","Property ID"],["room_id","Room ID"],["task_type","Task type","select","checkout_clean,stayover_clean,deep_clean,inspection,maintenance"],["priority","Priority","select","low,normal,high,urgent"],["assigned_to","Assigned to"],["due_date","Due date","date"],["notes","Notes"]],
    columns:[["room_id","Room"],["property_id","Property"],["task_type","Task"],["priority","Priority"],["assigned_to","Assigned to"],["due_date","Due"],["status","Status"]],
    status:["pending","in_progress","completed","inspected"]
  },
  "Travel Agents": {
    resource:"agents", singular:"agent",
    fields:[["company_name","Agency name"],["contact_name","Contact person"],["email","Email","email"],["phone","Phone"],["commission_pct","Commission %","number"]],
    columns:[["company_name","Agency"],["contact_name","Contact"],["email","Email"],["phone","Phone"],["commission_pct","Commission %"],["status","Status"]],
    status:["active","inactive","on_hold"]
  },
  "Corporate Accounts": {
    resource:"corporate_accounts", singular:"account",
    fields:[["company_name","Company name"],["contact_name","Contact person"],["email","Email","email"],["phone","Phone"],["credit_limit","Credit limit","number"],["payment_terms","Payment terms"]],
    columns:[["company_name","Company"],["contact_name","Contact"],["email","Email"],["credit_limit","Credit limit"],["payment_terms","Terms"],["status","Status"]],
    status:["active","inactive","on_hold"]
  },
  Payments: {
    resource:"payments", singular:"payment",
    fields:[["reservation_id","Reservation ID (optional)"],["amount","Amount","number"],["currency","Currency"],["method","Payment method","select","cash,card,bank_transfer,online,agent_credit,other"],["reference","Transaction reference"],["paid_at","Payment date","date"]],
    columns:[["reservation_id","Reservation"],["amount","Amount"],["currency","Currency"],["method","Method"],["reference","Reference"],["paid_at","Date"],["status","Status"]],
    status:["pending","completed","failed","refunded"]
  }
};
const icons = {Reservations:CalendarDays,"Room Types":BedDouble,"Room Inventory":BedDouble,Housekeeping:Brush,"Travel Agents":Users,"Corporate Accounts":Building2,Payments:CreditCard};
const samples = {
  Reservations:[
    {id:"DEMO-RS-1042",reservation_code:"RS-1042",property_id:"PROP-01",room_id:"304",guest_name:"Ananya Rao",source:"direct",check_in:"2026-12-23",check_out:"2026-12-26",total_amount:28500,currency:"INR",status:"confirmed"},
    {id:"DEMO-RS-1041",reservation_code:"RS-1041",property_id:"PROP-01",room_id:"208",guest_name:"Daniel Thomas",source:"booking_com",check_in:"2026-12-24",check_out:"2026-12-27",total_amount:32400,currency:"INR",status:"pending"},
    {id:"DEMO-RS-1040",reservation_code:"RS-1040",property_id:"PROP-02",room_id:"112",guest_name:"Meera Nair",source:"b2b_agent",check_in:"2026-12-25",check_out:"2026-12-28",total_amount:19800,currency:"INR",status:"checked_in"}
  ],
  "Room Inventory":[
    {id:"DEMO-ROOM-304",room_number:"304",property_id:"PROP-01",room_type_id:"DLX",floor:"3",status:"occupied",housekeeping_status:"dirty"},
    {id:"DEMO-ROOM-208",room_number:"208",property_id:"PROP-01",room_type_id:"STD",floor:"2",status:"available",housekeeping_status:"clean"},
    {id:"DEMO-ROOM-112",room_number:"112",property_id:"PROP-02",room_type_id:"STE",floor:"1",status:"maintenance",housekeeping_status:"in_progress"}
  ],
  Housekeeping:[
    {id:"DEMO-HK-304",room_id:"304",property_id:"PROP-01",task_type:"checkout_clean",priority:"high",assigned_to:"Ravi",due_date:"2026-12-22",status:"pending"},
    {id:"DEMO-HK-208",room_id:"208",property_id:"PROP-01",task_type:"inspection",priority:"normal",assigned_to:"Sara",due_date:"2026-12-22",status:"in_progress"}
  ],
  "Travel Agents":[
    {id:"DEMO-AG-01",company_name:"BlueSky Travel",contact_name:"Kiran Rao",email:"ops@bluesky.example",phone:"+91 90000 11122",commission_pct:10,status:"active"},
    {id:"DEMO-AG-02",company_name:"Global Routes",contact_name:"Maya Joseph",email:"booking@globalroutes.example",phone:"+971 50 222 3344",commission_pct:12,status:"active"}
  ],
  "Corporate Accounts":[
    {id:"DEMO-CA-01",company_name:"Summit Technologies",contact_name:"Nisha Reddy",email:"travel@summit.example",credit_limit:500000,payment_terms:"Net 30",status:"active"}
  ],
  Payments:[
    {id:"DEMO-PAY-01",reservation_id:"RS-1042",amount:15000,currency:"INR",method:"online",reference:"TXN-84021",paid_at:"2026-12-21",status:"completed"},
    {id:"DEMO-PAY-02",reservation_id:"RS-1041",amount:5000,currency:"INR",method:"card",reference:"TXN-84022",paid_at:"2026-12-21",status:"pending"}
  ]
};
const title = value => String(value ?? "—").replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
const money = (value,currency="INR") => new Intl.NumberFormat("en-IN",{style:"currency",currency,maximumFractionDigits:0}).format(Number(value||0));

export default function HotelPMS({ apiToken }) {
  const [active,setActive]=useState("Reservations");
  const [records,setRecords]=useState(()=>Object.fromEntries(Object.keys(modules).map(key=>[key,JSON.parse(localStorage.getItem("h360-pms-"+key)||"null")||samples[key]])));
  const [form,setForm]=useState({});
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const config=modules[active];
  const rows=records[active]||[];
  const filtered=useMemo(()=>rows.filter(row=>Object.values(row).join(" ").toLowerCase().includes(search.toLowerCase())),[rows,search]);

  async function refresh() {
    if(!apiToken) return;
    setBusy(true);
    try {
      const next={...records};
      for(const [name,item] of Object.entries(modules)) {
        const result=await api.list(item.resource,apiToken);
        next[name]=result.data.map(row=>({...row,id:row.id}));
      }
      setRecords(next);
    } catch(error) { setMessage("Live PMS data could not be loaded: "+error.message); }
    finally { setBusy(false); }
  }
  useEffect(()=>{refresh();},[apiToken]);
  useEffect(()=>{if(!apiToken) for(const [key,value] of Object.entries(records)) localStorage.setItem("h360-pms-"+key,JSON.stringify(value));},[records,apiToken]);

  async function save(event) {
    event.preventDefault();
    const data={...form};
    if(active==="Reservations"&&!data.reservation_code) data.reservation_code="RS-"+Date.now().toString().slice(-6);
    if(active==="Reservations") { data.adults=Number(data.adults||1);data.children=Number(data.children||0);data.total_amount=Number(data.total_amount||0);data.currency=data.currency||"INR";data.source=data.source||"direct";data.status="pending"; }
    if(active==="Room Types") {data.capacity=Number(data.capacity||2);data.base_rate=Number(data.base_rate||0);data.currency=data.currency||"INR";data.status="active";}
    if(active==="Room Inventory") {data.status=data.status||"available";data.housekeeping_status=data.housekeeping_status||"clean";}
    if(active==="Housekeeping") {data.priority=data.priority||"normal";data.status="pending";}
    if(active==="Travel Agents"||active==="Corporate Accounts") {data.status="active";if(data.commission_pct!==undefined)data.commission_pct=Number(data.commission_pct||0);if(data.credit_limit!==undefined)data.credit_limit=Number(data.credit_limit||0);}
    if(active==="Payments") {data.amount=Number(data.amount||0);data.currency=data.currency||"INR";data.status="pending";}
    try {
      if(apiToken) {
        const result=await api.create(config.resource,data,apiToken);
        setRecords(prev=>({...prev,[active]:[result.data,...(prev[active]||[])]}));
      } else {
        const row={...data,id:"DEMO-"+Date.now()};
        setRecords(prev=>({...prev,[active]:[row,...(prev[active]||[])]}));
      }
      setOpen(false);setForm({});setMessage(config.singular+" saved");
    } catch(error) {setMessage("Could not save: "+error.message);}
    setTimeout(()=>setMessage(""),3000);
  }
  async function changeStatus(row,status) {
    try {
      if(apiToken&&!String(row.id).startsWith("DEMO-")) await api.update(config.resource,row.id,{status},apiToken);
      setRecords(prev=>({...prev,[active]:prev[active].map(item=>item.id===row.id?{...item,status}:item)}));
    } catch(error) {setMessage("Status update failed: "+error.message);setTimeout(()=>setMessage(""),3000);}
  }
  function exportCsv() {
    const lines=[config.columns.map(([,label])=>label).join(","),...filtered.map(row=>config.columns.map(([key])=>'"'+String(row[key]??"").replaceAll('"','""')+'"').join(","))];
    const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=active.toLowerCase().replaceAll(" ","-")+".csv";a.click();URL.revokeObjectURL(url);
  }
  const counts={
    reservations:records.Reservations.length,
    rooms:records["Room Inventory"].length,
    needsClean:records["Room Inventory"].filter(r=>["dirty","in_progress"].includes(r.housekeeping_status)).length,
    pending:records.Payments.filter(r=>r.status==="pending").length
  };
  return <section className="hotel-pms">
    <div className="pms-intro"><div><span className="eyebrow">HOTEL PROPERTY MANAGEMENT</span><h2>Hotel operations</h2><p>Manage reservations, room inventory, housekeeping, business accounts and guest payments across properties.</p></div><button className="secondary-button" onClick={refresh} disabled={!apiToken||busy}><RefreshCw size={14}/> {busy?"Refreshing…":"Refresh live data"}</button></div>
    <div className="pms-stats"><article><span>Reservations</span><strong>{counts.reservations}</strong><small>All statuses</small></article><article><span>Rooms tracked</span><strong>{counts.rooms}</strong><small>Across demo properties</small></article><article><span>Housekeeping attention</span><strong>{counts.needsClean}</strong><small>Dirty or in progress</small></article><article><span>Pending payments</span><strong>{counts.pending}</strong><small>Awaiting settlement</small></article></div>
    <div className="pms-tabs">{Object.keys(modules).map(name=>{const Icon=icons[name];return <button key={name} className={active===name?"selected":""} onClick={()=>{setActive(name);setSearch("");}}><Icon size={15}/>{name}</button>})}</div>
    <div className="panel pms-register"><div className="panel-heading"><div><h2>{active}</h2><p>{filtered.length} records · {apiToken?"Live workspace data":"Interactive browser demo data"}</p></div><div className="table-actions"><label className="pms-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search records"/></label><button className="secondary-button" onClick={exportCsv}><Download size={14}/> Export</button><button className="primary-button" onClick={()=>{setForm({});setOpen(true)}}><Plus size={15}/> Add {config.singular}</button></div></div>
      <div className="table-wrap"><table><thead><tr>{config.columns.map(([key,label])=><th key={key}>{label.toUpperCase()}</th>)}</tr></thead><tbody>{filtered.map(row=><tr key={row.id}>{config.columns.map(([key])=><td key={key}>{key==="status"?<select className={"status-select "+String(row[key]||"").replaceAll("_","-")} value={row[key]||"pending"} onChange={e=>changeStatus(row,e.target.value)}>{config.status.map(value=><option key={value} value={value}>{title(value)}</option>)}</select>:key==="total_amount"||key==="amount"||key==="credit_limit"?money(row[key],row.currency||"INR"):key==="source"||key==="task_type"||key==="housekeeping_status"||key==="priority"||key==="method"?title(row[key]):row[key]??"—"}</td>)}</tr>)}</tbody></table>{filtered.length===0&&<div className="empty-state">No records yet. Add the first {config.singular}.</div>}</div>
    </div>
    {!apiToken&&<div className="demo-banner"><span><strong>Demo mode:</strong> new records are stored in this browser. Connect a live workspace to share data between team members.</span></div>}
    {open&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}><form className="record-modal" onSubmit={save}><div className="modal-head"><div><span className="eyebrow">HOTEL OPERATIONS</span><h2>Add {config.singular}</h2><p>Enter the details for this property management record.</p></div><button type="button" className="icon-button" onClick={()=>setOpen(false)}>×</button></div><div className="form-grid">{config.fields.map(([key,label,type,options])=><label className="form-field" key={key}><span>{label}</span>{type==="select"?<select value={form[key]||""} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Select…</option>{options.split(",").map(option=><option key={option} value={option}>{title(option)}</option>)}</select>:<input type={type||"text"} value={form[key]||""} onChange={e=>setForm({...form,[key]:e.target.value})} required={["reservation_code","property_id","guest_name","check_in","check_out","room_type_id","room_number","room_id","task_type","company_name","amount","method"].includes(key)} />}</label>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button" type="submit"><Plus size={14}/> Save {config.singular}</button></div></form></div>}
    {message&&<div className="toast"><span>✓</span>{message}</div>}
  </section>;
}
