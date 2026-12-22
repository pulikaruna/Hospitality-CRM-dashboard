-- Hospitality360 hotel PMS foundation: multi-property room inventory, reservations,
-- housekeeping, agents, corporate accounts and payment records.
CREATE TABLE IF NOT EXISTS room_types (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 2 CHECK(capacity > 0),
  base_rate REAL NOT NULL DEFAULT 0 CHECK(base_rate >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id,property_id,code)
);
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  room_type_id TEXT NOT NULL,
  room_number TEXT NOT NULL,
  floor TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available','occupied','out_of_order','maintenance')),
  housekeeping_status TEXT NOT NULL DEFAULT 'clean' CHECK(housekeeping_status IN ('clean','dirty','in_progress','inspected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id,property_id,room_number)
);
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reservation_code TEXT NOT NULL,
  property_id TEXT NOT NULL,
  room_id TEXT,
  room_type_id TEXT,
  guest_name TEXT NOT NULL,
  guest_email TEXT,
  guest_phone TEXT,
  source TEXT NOT NULL DEFAULT 'direct' CHECK(source IN ('direct','walk_in','b2b_agent','booking_com','expedia','corporate','other')),
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL,
  adults INTEGER NOT NULL DEFAULT 1 CHECK(adults > 0),
  children INTEGER NOT NULL DEFAULT 0 CHECK(children >= 0),
  total_amount REAL NOT NULL DEFAULT 0 CHECK(total_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','checked_in','checked_out','cancelled','no_show')),
  special_requests TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id,reservation_code),
  CHECK(check_out > check_in)
);
CREATE TABLE IF NOT EXISTS housekeeping_tasks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  task_type TEXT NOT NULL DEFAULT 'checkout_clean',
  priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  assigned_to TEXT,
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed','inspected')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  commission_pct REAL NOT NULL DEFAULT 0 CHECK(commission_pct >= 0 AND commission_pct <= 100),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','on_hold')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS corporate_accounts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  credit_limit REAL NOT NULL DEFAULT 0 CHECK(credit_limit >= 0),
  payment_terms TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','on_hold')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  reservation_id TEXT,
  amount REAL NOT NULL CHECK(amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT NOT NULL DEFAULT 'other' CHECK(method IN ('cash','card','bank_transfer','online','agent_credit','other')),
  reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','failed','refunded')),
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_room_types_tenant_property ON room_types(tenant_id,property_id);
CREATE INDEX IF NOT EXISTS idx_rooms_tenant_property_status ON rooms(tenant_id,property_id,status);
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_dates ON reservations(tenant_id,check_in,check_out);
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_property ON reservations(tenant_id,property_id);
CREATE INDEX IF NOT EXISTS idx_housekeeping_tenant_status ON housekeeping_tasks(tenant_id,status,due_date);
CREATE INDEX IF NOT EXISTS idx_payments_tenant_reservation ON payments(tenant_id,reservation_id);
