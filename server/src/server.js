import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import pg from "pg";
import { z } from "zod";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET || "";
if (jwtSecret.length < 32) {
  throw new Error("Set JWT_SECRET to a random value of at least 32 characters in server/.env.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false }));

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try {
    req.user = jwt.verify(token, jwtSecret, { issuer: "hospitality360-api", audience: "hospitality360-app" });
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

const loginSchema = z.object({
  tenant: z.string().min(2).max(80),
  email: z.string().email().max(254),
  password: z.string().min(1).max(200)
});

app.get("/api/health", asyncRoute(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", service: "hospitality360-api", database: "connected" });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a valid workspace, email and password" });
  const { tenant, email, password } = parsed.data;
  const result = await pool.query(
    `SELECT u.id, u.tenant_id, u.full_name, u.email, u.password_hash, u.role,
            t.name AS tenant_name, t.slug AS tenant_slug
       FROM users u JOIN tenants t ON t.id = u.tenant_id
      WHERE t.slug = $1 AND LOWER(u.email) = LOWER($2)
        AND u.is_active = TRUE AND t.status = 'active'
      LIMIT 1`,
    [tenant.toLowerCase(), email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Incorrect workspace or login details" });
  }
  const token = jwt.sign(
    { sub: user.id, tenantId: user.tenant_id, role: user.role, email: user.email },
    jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h", issuer: "hospitality360-api", audience: "hospitality360-app" }
  );
  res.json({ token, user: { id: user.id, name: user.full_name, email: user.email, role: user.role, tenant: user.tenant_name, workspace: user.tenant_slug } });
}));

app.get("/api/auth/me", authenticate, asyncRoute(async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.full_name AS name, u.email, u.role,
            t.name AS tenant, t.slug AS workspace
       FROM users u JOIN tenants t ON t.id = u.tenant_id
      WHERE u.id = $1 AND u.tenant_id = $2 AND u.is_active = TRUE AND t.status = 'active'`,
    [req.user.sub, req.user.tenantId]
  );
  if (!result.rowCount) return res.status(401).json({ error: "User is no longer active" });
  res.json({ user: result.rows[0] });
}));

const resources = {
  customers: {
    table: "customers",
    fields: ["name", "email", "phone", "segment", "notes", "status"],
    required: ["name"],
    schema: z.object({ name:z.string().min(1).max(160), email:z.string().email().max(254).optional().or(z.literal("")), phone:z.string().max(40).optional(), segment:z.string().max(60).optional(), notes:z.string().max(2000).optional(), status:z.enum(["active","inactive"]).optional() })
  },
  leads: {
    table: "leads",
    fields: ["contact_name", "email", "phone", "requirement", "source", "stage", "estimated_value"],
    required: ["contact_name", "requirement"],
    schema: z.object({ contact_name:z.string().min(1).max(160), email:z.string().email().max(254).optional().or(z.literal("")), phone:z.string().max(40).optional(), requirement:z.string().min(1).max(2000), source:z.string().max(80).optional(), stage:z.enum(["new","contacted","qualified","proposal_sent","won","lost"]).optional(), estimated_value:z.coerce.number().min(0).max(999999999).optional() })
  },
  bookings: {
    table: "bookings",
    fields: ["booking_code", "service_name", "start_date", "end_date", "total_amount", "currency", "status"],
    required: ["booking_code", "service_name"],
    schema: z.object({ booking_code:z.string().min(2).max(50), service_name:z.string().min(1).max(200), start_date:z.string().date().optional().or(z.literal("")), end_date:z.string().date().optional().or(z.literal("")), total_amount:z.coerce.number().min(0).max(999999999).optional(), currency:z.string().length(3).optional(), status:z.enum(["pending","confirmed","cancelled","completed","payment_due"]).optional() })
  },
  suppliers: {
    table: "suppliers", fields: ["name","email","phone","category","location","payment_terms","status"],
    schema: z.object({ name:z.string().min(1).max(160), email:z.string().email().max(254).optional().or(z.literal("")), phone:z.string().max(40).optional(), category:z.string().max(80).optional(), location:z.string().max(160).optional(), payment_terms:z.string().max(80).optional(), status:z.enum(["active","review","inactive"]).optional() })
  },
  properties: {
    table: "properties", fields: ["name","location","property_type","room_count","occupancy_pct","status"],
    schema: z.object({ name:z.string().min(1).max(160), location:z.string().max(160).optional(), property_type:z.string().max(80).optional(), room_count:z.coerce.number().int().min(0).max(100000).optional(), occupancy_pct:z.coerce.number().min(0).max(100).optional(), status:z.enum(["active","inactive","maintenance"]).optional() })
  },
  packages: {
    table: "packages", fields: ["name","details","package_type","availability_units","price","currency","status"],
    schema: z.object({ name:z.string().min(1).max(160), details:z.string().max(2000).optional(), package_type:z.string().max(80).optional(), availability_units:z.coerce.number().int().min(0).max(1000000).optional(), price:z.coerce.number().min(0).max(999999999).optional(), currency:z.string().length(3).optional(), status:z.enum(["active","draft","archived"]).optional() })
  },
  invoices: {
    table: "invoices", fields: ["invoice_number","bill_to","booking_ref","invoice_date","amount","currency","status"],
    schema: z.object({ invoice_number:z.string().min(2).max(50), bill_to:z.string().min(1).max(160), booking_ref:z.string().max(50).optional(), invoice_date:z.string().date().optional(), amount:z.coerce.number().min(0).max(999999999).optional(), currency:z.string().length(3).optional(), status:z.enum(["due","paid","overdue","void"]).optional() })
  }
};

for (const [resource, config] of Object.entries(resources)) {
  app.get(`/api/${resource}`, authenticate, asyncRoute(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const result = await pool.query(
      `SELECT * FROM ${config.table} WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT $2`,
      [req.user.tenantId, limit]
    );
    res.json({ data: result.rows });
  }));

  app.post(`/api/${resource}`, authenticate, asyncRoute(async (req, res) => {
    const parsed = config.schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid record", details: parsed.error.flatten() });
    const data = parsed.data;
    const fields = config.fields.filter((field) => data[field] !== undefined && data[field] !== "");
    const columns = ["tenant_id", "created_by", ...fields];
    const values = [req.user.tenantId, req.user.sub, ...fields.map((field) => data[field])];
    const placeholders = values.map((_, index) => `$${index + 1}`);
    const result = await pool.query(
      `INSERT INTO ${config.table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
      values
    );
    res.status(201).json({ data: result.rows[0] });
  }));

  app.patch(`/api/${resource}/:id`, authenticate, asyncRoute(async (req, res) => {
    const parsed = config.schema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid update", details: parsed.error.flatten() });
    const data = parsed.data;
    const fields = config.fields.filter((field) => data[field] !== undefined);
    if (!fields.length) return res.status(400).json({ error: "No fields to update" });
    const assignments = fields.map((field, index) => `${field} = $${index + 1}`);
    if (config.table === "leads") assignments.push("updated_at = NOW()");
    const values = [...fields.map((field) => data[field]), req.params.id, req.user.tenantId];
    const result = await pool.query(
      `UPDATE ${config.table} SET ${assignments.join(", ")} WHERE id = $${fields.length + 1} AND tenant_id = $${fields.length + 2} RETURNING *`,
      values
    );
    if (!result.rowCount) return res.status(404).json({ error: "Record not found" });
    res.json({ data: result.rows[0] });
  }));
}

app.use((err, _req, res, _next) => {
  console.error(err.message);
  if (err.message === "Origin not allowed by CORS") return res.status(403).json({ error: "Origin not allowed" });
  res.status(500).json({ error: "Unexpected server error" });
});

app.listen(port, () => console.log(`Hospitality360 API listening on port ${port}`));
