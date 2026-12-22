const encoder = new TextEncoder();
const decoder = new TextDecoder();

const resources = {
  customers: { fields:["name","email","phone","segment","notes","status"], required:["name"], statuses:["active","inactive"] },
  leads: { fields:["contact_name","email","phone","requirement","source","stage","estimated_value"], required:["contact_name","requirement"], statuses:["new","contacted","qualified","proposal_sent","won","lost"] },
  bookings: { fields:["booking_code","customer_name","service_name","start_date","end_date","total_amount","currency","status"], required:["booking_code","service_name"], statuses:["pending","confirmed","cancelled","completed","payment_due"] },
  suppliers: { fields:["name","email","phone","category","location","payment_terms","status"], required:["name"], statuses:["active","review","inactive"] },
  properties: { fields:["name","location","property_type","room_count","occupancy_pct","status"], required:["name"], statuses:["active","inactive","maintenance"] },
  packages: { fields:["name","details","package_type","availability_units","price","currency","status"], required:["name"], statuses:["active","draft","archived"] },
  invoices: { fields:["invoice_number","bill_to","booking_ref","invoice_date","amount","currency","status"], required:["invoice_number","bill_to"], statuses:["due","paid","overdue","void"] },
  room_types: { fields:["property_id","name","code","capacity","base_rate","currency","status"], required:["property_id","name","code"], statuses:["active","inactive"] },
  rooms: { fields:["property_id","room_type_id","room_number","floor","status","housekeeping_status"], required:["property_id","room_type_id","room_number"], statuses:["available","occupied","out_of_order","maintenance","clean","dirty","in_progress","inspected"] },
  reservations: { fields:["reservation_code","property_id","room_id","room_type_id","guest_name","guest_email","guest_phone","source","check_in","check_out","adults","children","total_amount","currency","status","special_requests"], required:["reservation_code","property_id","guest_name","check_in","check_out"], statuses:["direct","walk_in","b2b_agent","booking_com","expedia","corporate","other","pending","confirmed","checked_in","checked_out","cancelled","no_show"] },
  housekeeping_tasks: { fields:["property_id","room_id","task_type","priority","assigned_to","due_date","status","notes"], required:["property_id","room_id","task_type"], statuses:["low","normal","high","urgent","pending","in_progress","completed","inspected"] },
  agents: { fields:["company_name","contact_name","email","phone","commission_pct","status"], required:["company_name"], statuses:["active","inactive","on_hold"] },
  corporate_accounts: { fields:["company_name","contact_name","email","phone","credit_limit","payment_terms","status"], required:["company_name"], statuses:["active","inactive","on_hold"] },
  payments: { fields:["reservation_id","amount","currency","method","reference","status","paid_at"], required:["amount","method"], statuses:["cash","card","bank_transfer","online","agent_credit","other","pending","completed","failed","refunded"] }
};

function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
}
function b64url(bytes) {
  let binary=""; for (const byte of bytes) binary+=String.fromCharCode(byte);
  return btoa(binary).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
}
function unb64url(value) {
  const base=value.replace(/-/g,"+").replace(/_/g,"/");
  const binary=atob(base+"=".repeat((4-base.length%4)%4));
  return Uint8Array.from(binary,ch=>ch.charCodeAt(0));
}
async function hmacKey(secret) {
  return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
async function signToken(user,env) {
  const now=Math.floor(Date.now()/1000);
  const header=b64url(encoder.encode(JSON.stringify({alg:"HS256",typ:"JWT"})));
  const payload=b64url(encoder.encode(JSON.stringify({sub:user.id,tenantId:user.tenant_id,role:user.role,email:user.email,iat:now,exp:now+28800,iss:"hospitality360-api",aud:"hospitality360-app"})));
  const input=header+"."+payload;
  const signature=await crypto.subtle.sign("HMAC",await hmacKey(env.JWT_SECRET),encoder.encode(input));
  return input+"."+b64url(new Uint8Array(signature));
}
async function verifyToken(request,env) {
  const header=request.headers.get("authorization")||"";
  if(!header.startsWith("Bearer ")) return null;
  const parts=header.slice(7).split(".");
  if(parts.length!==3) return null;
  const input=parts[0]+"."+parts[1];
  const valid=await crypto.subtle.verify("HMAC",await hmacKey(env.JWT_SECRET),unb64url(parts[2]),encoder.encode(input)).catch(()=>false);
  if(!valid) return null;
  const payload=JSON.parse(decoder.decode(unb64url(parts[1])));
  if(payload.iss!=="hospitality360-api"||payload.aud!=="hospitality360-app"||payload.exp<=Math.floor(Date.now()/1000)) return null;
  return payload;
}
async function passwordHash(password,salt) {
  const material=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:encoder.encode(salt),iterations:100000,hash:"SHA-256"},material,256);
  return b64url(new Uint8Array(bits));
}
async function verifyPassword(password,salt,stored) {
  const actual=await passwordHash(password,salt);
  const a=encoder.encode(actual),b=encoder.encode(stored);
  if(a.length!==b.length) return false;
  let diff=0; for(let i=0;i<a.length;i++) diff|=a[i]^b[i];
  return diff===0;
}
async function bodyJson(request) {
  try { return await request.json(); } catch { return null; }
}
function validText(value,max=2000) { return typeof value==="string"&&value.length<=max; }

async function handle(request,env) {
  const url=new URL(request.url);
  const path=url.pathname.replace(/\/$/,"");
  if(request.method==="OPTIONS") return new Response(null,{status:204});
  if(path==="/api/health"&&request.method==="GET") {
    const result=await env.DB.prepare("SELECT 1 AS ok").first();
    return json({status:"ok",service:"hospitality360-api",database:result?.ok===1?"connected":"error"});
  }

  if(path==="/api/setup/bootstrap"&&request.method==="POST") {
    if(!env.BOOTSTRAP_SECRET||request.headers.get("x-bootstrap-secret")!==env.BOOTSTRAP_SECRET) return json({error:"Not authorized"},403);
    const input=await bodyJson(request);
    if(!input||!validText(input.tenantName,100)||!validText(input.tenantSlug,60)||!validText(input.name,120)||!validText(input.email,254)||!validText(input.password,200)||input.password.length<12||!input.email.includes("@")) return json({error:"Provide tenantName, tenantSlug, name, email and a password of at least 12 characters"},400);
    const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM users").first();
    if(count.total>0) return json({error:"Initial bootstrap is already closed"},409);
    const tenantId=crypto.randomUUID(),userId=crypto.randomUUID(),salt=b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash=await passwordHash(input.password,salt);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO tenants (id,name,slug,plan,status) VALUES (?,?,?,'starter','active')").bind(tenantId,input.tenantName,input.tenantSlug.toLowerCase()),
      env.DB.prepare("INSERT INTO users (id,tenant_id,full_name,email,password_hash,password_salt,role,is_active) VALUES (?,?,?,?,?,?,'owner',1)").bind(userId,tenantId,input.name,input.email.toLowerCase(),hash,salt)
    ]);
    return json({created:true,workspace:input.tenantSlug.toLowerCase(),message:"Owner workspace created. Remove the bootstrap secret now."},201);
  }

  if(path==="/api/auth/login"&&request.method==="POST") {
    const input=await bodyJson(request);
    if(!input||!validText(input.tenant,80)||!validText(input.email,254)||!validText(input.password,200)) return json({error:"Enter a valid workspace, email and password"},400);
    const user=await env.DB.prepare("SELECT u.id,u.tenant_id,u.full_name,u.email,u.password_hash,u.password_salt,u.role,t.name AS tenant_name,t.slug AS tenant_slug FROM users u JOIN tenants t ON t.id=u.tenant_id WHERE t.slug=? AND LOWER(u.email)=LOWER(?) AND u.is_active=1 AND t.status='active' LIMIT 1").bind(input.tenant.toLowerCase(),input.email).first();
    if(!user||!(await verifyPassword(input.password,user.password_salt,user.password_hash))) return json({error:"Incorrect workspace or login details"},401);
    const token=await signToken(user,env);
    return json({token,user:{id:user.id,name:user.full_name,email:user.email,role:user.role,tenant:user.tenant_name,workspace:user.tenant_slug}});
  }

  const auth=await verifyToken(request,env);
  if(!auth) return json({error:"Authentication required"},401);
  if(path==="/api/auth/me"&&request.method==="GET") {
    const user=await env.DB.prepare("SELECT u.id,u.full_name AS name,u.email,u.role,t.name AS tenant,t.slug AS workspace FROM users u JOIN tenants t ON t.id=u.tenant_id WHERE u.id=? AND u.tenant_id=? AND u.is_active=1 AND t.status='active'").bind(auth.sub,auth.tenantId).first();
    return user?json({user}):json({error:"User is no longer active"},401);
  }

  const match=path.match(/^\/api\/(customers|leads|bookings|suppliers|properties|packages|invoices|room_types|rooms|reservations|housekeeping_tasks|agents|corporate_accounts|payments)(?:\/([0-9a-f-]+))?$/);
  if(!match) return json({error:"Not found"},404);
  const [,resource,id]=match,config=resources[resource];
  if(request.method==="GET"&&!id) {
    const limit=Math.min(Math.max(Number(url.searchParams.get("limit"))||50,1),200);
    const result=await env.DB.prepare("SELECT * FROM "+resource+" WHERE tenant_id=? ORDER BY created_at DESC LIMIT ?").bind(auth.tenantId,limit).all();
    return json({data:result.results});
  }
  if(request.method==="POST"&&!id) {
    const input=await bodyJson(request);
    if(!input||typeof input!=="object"||Array.isArray(input)) return json({error:"Invalid JSON record"},400);
    for(const key of config.required) if(input[key]===undefined||input[key]===null||input[key]===""||(typeof input[key]==="string"&&!input[key].trim())) return json({error:"Missing required field: "+key},400);
    const fields=config.fields.filter(key=>input[key]!==undefined&&input[key]!==null&&input[key]!=="");
    for(const key of fields) {
      const value=input[key];
      if(typeof value==="string"&&!validText(value,4000)) return json({error:"Field too long: "+key},400);
      if(key==="status"||key==="stage") if(!config.statuses.includes(value)) return json({error:"Invalid "+key},400);
    }
    const idValue=crypto.randomUUID();
    const columns=["id","tenant_id","created_by",...fields];
    const values=[idValue,auth.tenantId,auth.sub,...fields.map(key=>input[key])];
    const marks=values.map(()=>"?").join(",");
    const sql="INSERT INTO "+resource+" ("+columns.join(",")+") VALUES ("+marks+") RETURNING *";
    const result=await env.DB.prepare(sql).bind(...values).first();
    return json({data:result},201);
  }
  if(request.method==="PATCH"&&id) {
    const input=await bodyJson(request);
    if(!input||typeof input!=="object"||Array.isArray(input)) return json({error:"Invalid JSON update"},400);
    const fields=config.fields.filter(key=>input[key]!==undefined);
    if(!fields.length) return json({error:"No fields to update"},400);
    for(const key of fields) {
      const value=input[key];
      if(typeof value==="string"&&!validText(value,4000)) return json({error:"Field too long: "+key},400);
      if(key==="status"||key==="stage") if(!config.statuses.includes(value)) return json({error:"Invalid "+key},400);
    }
    const set=fields.map(key=>key+"=?").join(",");
    const values=[...fields.map(key=>input[key]),id,auth.tenantId];
    const result=await env.DB.prepare("UPDATE "+resource+" SET "+set+" WHERE id=? AND tenant_id=? RETURNING *").bind(...values).first();
    return result?json({data:result}):json({error:"Record not found"},404);
  }
  return json({error:"Method not allowed"},405);
}

export default {
  async fetch(request,env) {
    const origin=request.headers.get("Origin");
    const allowed=(env.CORS_ORIGINS||"https://demo.khushiseo.in").split(",").map(v=>v.trim());
    if(origin&&!allowed.includes(origin)) return json({error:"Origin not allowed"},403);
    try {
      const response=await handle(request,env);
      const headers=new Headers(response.headers);
      if(origin) headers.set("Access-Control-Allow-Origin",origin);
      headers.set("Vary","Origin");
      headers.set("Access-Control-Allow-Methods","GET,POST,PATCH,OPTIONS");
      headers.set("Access-Control-Allow-Headers","Content-Type,Authorization,X-Bootstrap-Secret");
      return new Response(response.body,{status:response.status,headers});
    } catch(error) {
      console.error("Hospitality360 API error", { name: error?.name || "UnknownError", message: error?.message || String(error), stack: error?.stack || "" });
      return json({error:"Unexpected server error"},500);
    }
  }
};
