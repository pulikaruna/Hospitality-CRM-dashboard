import { useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Building2, CalendarDays,
  ChevronDown, CircleHelp, ClipboardList, CreditCard, FileText, LayoutDashboard,
  LifeBuoy, Menu, MessageSquare, Package, Plus, Search, Settings, ShieldCheck,
  Sparkles, Users, Wallet, X
} from "lucide-react";

const navigation = [
  { section: "WORKSPACE", items: [
    ["Overview", LayoutDashboard], ["Leads & Enquiries", Users], ["Bookings", CalendarDays],
    ["Customers", Building2], ["Operations", ClipboardList]
  ]},
  { section: "MANAGE", items: [
    ["Properties & Rooms", Building2], ["Packages & Tours", Package], ["Suppliers", ShieldCheck],
    ["Finance", Wallet], ["Invoices", FileText], ["Communications", MessageSquare]
  ]},
  { section: "ADMINISTRATION", items: [
    ["Team & Roles", Users], ["Reports & Analytics", Activity], ["Settings", Settings]
  ]}
];

const metrics = [
  { label: "Total revenue", value: "₹18,42,500", change: "+12.8%", positive: true, note: "vs. last month", icon: Wallet, tone: "violet" },
  { label: "Confirmed bookings", value: "248", change: "+8.2%", positive: true, note: "vs. last month", icon: CalendarDays, tone: "blue" },
  { label: "New enquiries", value: "186", change: "+18.4%", positive: true, note: "vs. last month", icon: Users, tone: "amber" },
  { label: "Pending payments", value: "₹3,24,800", change: "6 overdue", positive: false, note: "needs attention", icon: CreditCard, tone: "rose" },
];

const bookings = [
  { ref: "BK-2026-0842", guest: "Aarav Mehta", service: "Dubai Family Escape", date: "21 Dec 2026", amount: "₹86,500", status: "Confirmed" },
  { ref: "BK-2026-0841", guest: "Sana Iqbal", service: "Deluxe Room · 3 nights", date: "22 Dec 2026", amount: "₹42,000", status: "Pending" },
  { ref: "BK-2026-0840", guest: "Rohan Kapoor", service: "Desert Safari + Transfers", date: "23 Dec 2026", amount: "₹18,750", status: "Confirmed" },
  { ref: "BK-2026-0839", guest: "Maya Thomas", service: "Abu Dhabi City Tour", date: "24 Dec 2026", amount: "₹12,500", status: "Payment due" },
  { ref: "BK-2026-0838", guest: "Kabir Shah", service: "Deluxe Room · 2 nights", date: "25 Dec 2026", amount: "₹29,800", status: "Confirmed" },
];

const activities = [
  ["New enquiry received", "Priya Sharma · Corporate stay request", "8 min ago", "blue"],
  ["Booking payment completed", "BK-2026-0837 · ₹24,500 received", "32 min ago", "green"],
  ["Supplier confirmation pending", "Ocean Pearl Resort · 2 rooms", "1 hour ago", "amber"],
  ["Follow-up reminder", "Call Rahul Verma about quotation QT-104", "2 hours ago", "violet"],
];

function App() {
  const [active, setActive] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const filtered = bookings.filter((b) => [b.ref, b.guest, b.service].join(" ").toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Building2 size={21} strokeWidth={2.3} /></div>
          <div><strong>Hospitality<span>360</span></strong><small>BUSINESS PLATFORM</small></div>
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <button className="workspace-switch">
          <div className="workspace-avatar">S</div>
          <div className="workspace-copy"><strong>Summit Hospitality</strong><small>Demo workspace</small></div>
          <ChevronDown size={15} />
        </button>
        <nav className="side-nav">
          {navigation.map((group) => <div className="nav-group" key={group.section}>
            <p className="nav-heading">{group.section}</p>
            {group.items.map(([label, Icon]) => <button key={label} onClick={() => { setActive(label); setMobileOpen(false); }} className={`nav-item ${active === label ? "active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {label === "Leads & Enquiries" && <em>12</em>}
            </button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><LifeBuoy size={17} /></div><strong>Need a hand?</strong><p>Visit the help centre for quick guidance.</p><button onClick={() => setActive("Help centre")}>Open help centre <span>↗</span></button></div>
          <div className="user-profile"><div className="user-avatar">AK</div><div className="user-copy"><strong>Alex Kumar</strong><small>Workspace admin</small></div><button className="icon-button" aria-label="Profile options"><Settings size={17} /></button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input placeholder="Search anything..." value={query} onChange={(e) => setQuery(e.target.value)} /><kbd>⌘ K</kbd></label>
            <div className="notification-wrap"><button className="icon-button notification-button" onClick={() => setShowNotifications(!showNotifications)} aria-label="Notifications"><Bell size={19} /><i /></button>{showNotifications && <div className="notification-popover"><strong>Notifications</strong><p>You’re all caught up for now.</p></div>}</div>
            <div className="top-avatar">AK</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> MONDAY, 21 DECEMBER 2026</div><h1>{active === "Overview" ? "Good evening, Alex" : active}</h1><p className="page-subtitle">{active === "Overview" ? "Here’s what’s happening across your hospitality business today." : `Manage your ${active.toLowerCase()} in one place.`}</p></div><button className="primary-button" onClick={() => setActive("New booking")}><Plus size={17} /> Create booking</button></div>

          {active === "Overview" ? <>
            <section className="metric-grid">{metrics.map((m) => <article className="metric-card" key={m.label}><div className="metric-top"><span>{m.label}</span><div className={`metric-icon ${m.tone}`}><m.icon size={18} /></div></div><div className="metric-value">{m.value}</div><div className="metric-foot"><span className={m.positive ? "trend-up" : "trend-alert"}>{m.positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{m.change}</span><span>{m.note}</span></div></article>)}</section>

            <section className="content-grid">
              <article className="panel revenue-panel"><div className="panel-heading"><div><h2>Revenue overview</h2><p>Track your business performance</p></div><select aria-label="Revenue period" defaultValue="7 days"><option>7 days</option><option>30 days</option><option>90 days</option></select></div><div className="revenue-summary"><strong>₹6,84,200</strong><span className="trend-up"><ArrowUpRight size={14} /> 14.6%</span><small>Revenue this week</small></div><div className="chart-area"><div className="chart-y"><span>₹2L</span><span>₹1.5L</span><span>₹1L</span><span>₹50k</span><span>₹0</span></div><div className="chart-main"><div className="chart-gridlines"><i/><i/><i/><i/><i/></div><svg className="revenue-chart" viewBox="0 0 650 180" preserveAspectRatio="none" role="img" aria-label="Revenue trend increasing over seven days"><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7468e8" stopOpacity=".24"/><stop offset="100%" stopColor="#7468e8" stopOpacity="0"/></linearGradient></defs><path d="M0 143 C38 138 48 116 90 121 S150 137 185 105 S250 112 278 83 S340 100 370 70 S430 78 463 57 S530 64 555 37 S610 45 650 14 L650 180 L0 180Z" fill="url(#areaFill)"/><path d="M0 143 C38 138 48 116 90 121 S150 137 185 105 S250 112 278 83 S340 100 370 70 S430 78 463 57 S530 64 555 37 S610 45 650 14" fill="none" stroke="#7568e8" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg><div className="chart-x"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div></div></article>

              <article className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest updates from your team</p></div><button className="text-button" onClick={() => setActive("Activity log")}>View all</button></div><div className="activity-list">{activities.map(([title, desc, time, tone]) => <div className="activity-item" key={title}><div className={`activity-dot ${tone}`}><span /></div><div className="activity-copy"><strong>{title}</strong><p>{desc}</p><small>{time}</small></div></div>)}</div></article>
            </section>

            <section className="panel bookings-panel"><div className="panel-heading"><div><h2>Recent bookings</h2><p>Keep track of your latest reservations</p></div><button className="text-button" onClick={() => setActive("Bookings")}>View all bookings ↗</button></div><div className="table-wrap"><table><thead><tr><th>BOOKING ID</th><th>CUSTOMER</th><th>SERVICE</th><th>BOOKING DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{filtered.map((b) => <tr key={b.ref}><td className="booking-ref">{b.ref}</td><td><strong>{b.guest}</strong></td><td>{b.service}</td><td>{b.date}</td><td className="amount">{b.amount}</td><td><span className={`status ${b.status.toLowerCase().replace(" ", "-")}`}>{b.status}</span></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="empty-state">No bookings match “{query}”.</div>}</div></section>
            <footer className="page-footer"><span>© 2026 Hospitality360 CRM</span><span><CircleHelp size={14} /> Demo data · Built for hospitality teams</span></footer>
          </> : <section className="panel module-placeholder"><div className="placeholder-icon"><ClipboardList size={25}/></div><h2>{active}</h2><p>This module is part of the Hospitality360 roadmap. The dashboard shell is ready; module workflows, database connections and role permissions will be added in subsequent development phases.</p><span className="coming-soon">MODULE FOUNDATION</span></section>}
        </div>
      </main>
    </div>
  );
}

export default App;
