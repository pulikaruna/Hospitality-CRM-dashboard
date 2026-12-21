import "dotenv/config";
import pg from "pg";
import bcrypt from "bcryptjs";

const { Pool } = pg;
const required = ["DATABASE_URL","OWNER_TENANT_NAME","OWNER_TENANT_SLUG","OWNER_NAME","OWNER_EMAIL","OWNER_PASSWORD"];
for (const key of required) if (!process.env[key]) throw new Error(`Missing environment variable: ${key}`);
if (process.env.OWNER_PASSWORD.length < 12) throw new Error("OWNER_PASSWORD must be at least 12 characters.");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined
});

try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tenant = await client.query(
      "INSERT INTO tenants (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id",
      [process.env.OWNER_TENANT_NAME, process.env.OWNER_TENANT_SLUG.toLowerCase()]
    );
    const passwordHash = await bcrypt.hash(process.env.OWNER_PASSWORD, 12);
    await client.query(
      `INSERT INTO users (tenant_id, full_name, email, password_hash, role)
       VALUES ($1, $2, LOWER($3), $4, 'owner')
       ON CONFLICT (tenant_id, email) DO UPDATE
       SET full_name = EXCLUDED.full_name, password_hash = EXCLUDED.password_hash, role = 'owner', is_active = TRUE`,
      [tenant.rows[0].id, process.env.OWNER_NAME, process.env.OWNER_EMAIL, passwordHash]
    );
    await client.query("COMMIT");
    console.log("Owner account is ready for workspace:", process.env.OWNER_TENANT_SLUG);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
} finally { await pool.end(); }
