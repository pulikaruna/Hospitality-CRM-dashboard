CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  plan TEXT NOT NULL DEFAULT 'starter',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','trial')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('owner','admin','manager','staff','finance')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id,email)
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, name TEXT NOT NULL, email TEXT, phone TEXT, segment TEXT, notes TEXT,
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, contact_name TEXT NOT NULL, email TEXT, phone TEXT, requirement TEXT NOT NULL,
  source TEXT, stage TEXT NOT NULL DEFAULT 'new', estimated_value REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, booking_code TEXT NOT NULL, customer_name TEXT, customer_id TEXT,
  service_name TEXT NOT NULL, start_date TEXT, end_date TEXT, total_amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR', status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(tenant_id,booking_code)
);
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, name TEXT NOT NULL, email TEXT, phone TEXT, category TEXT, location TEXT,
  payment_terms TEXT, status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, name TEXT NOT NULL, location TEXT, property_type TEXT,
  room_count INTEGER NOT NULL DEFAULT 0, occupancy_pct REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, name TEXT NOT NULL, details TEXT, package_type TEXT,
  availability_units INTEGER NOT NULL DEFAULT 0, price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR', status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_by TEXT, invoice_number TEXT NOT NULL, bill_to TEXT NOT NULL, booking_ref TEXT,
  invoice_date TEXT NOT NULL DEFAULT CURRENT_DATE, amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR', status TEXT NOT NULL DEFAULT 'due',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(tenant_id,invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_users_tenant_email ON users(tenant_id,email);
CREATE INDEX IF NOT EXISTS idx_customers_tenant_created ON customers(tenant_id,created_at);
CREATE INDEX IF NOT EXISTS idx_leads_tenant_stage ON leads(tenant_id,stage);
CREATE INDEX IF NOT EXISTS idx_bookings_tenant_date ON bookings(tenant_id,start_date);
CREATE INDEX IF NOT EXISTS idx_suppliers_tenant_status ON suppliers(tenant_id,status);
CREATE INDEX IF NOT EXISTS idx_properties_tenant_name ON properties(tenant_id,name);
CREATE INDEX IF NOT EXISTS idx_packages_tenant_status ON packages(tenant_id,status);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_date ON invoices(tenant_id,invoice_date);
