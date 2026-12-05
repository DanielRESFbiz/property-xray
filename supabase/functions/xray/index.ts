// Property X-Ray outreach backend.
// Holds the paid API keys server-side so they never ship in the public web app.
//   GET  /xray/status     -> which services are configured, Lob test vs live
//   POST /xray/skiptrace  -> owner phones / emails for one property (cached per folio)
//   POST /xray/photo      -> store a property photo (private bucket) for a postcard front
//   POST /xray/postcard   -> preview or mail one postcard through Lob (needs Daniel's photo; skips Do-not-mail owners,
//                            repeats inside 30 days, and stops at MAX_LIVE_PER_DAY live cards)
//   GET  /xray/leads      -> Daniel's saved properties ("My list")
//   POST /xray/leads      -> save one or more (existing rows keep their status and notes)
//   POST /xray/leads/update, /xray/leads/delete -> status / notes, remove
// Every call must carry the x-app-pin header matching the APP_PIN secret.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { HOOKS, renderPostcard, TEMPLATES } from "./postcard.ts";

const ALLOWED_ORIGINS = ["https://danielresfbiz.github.io"];
const env = (k: string) => Deno.env.get(k) ?? "";
const db = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(o) || o.startsWith("http://localhost") ? o : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type, x-app-pin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

function pinOk(req: Request) {
  const want = env("APP_PIN"), got = req.headers.get("x-app-pin") ?? "";
  if (!want || want.length < 6) return false;
  if (got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

// ---------- skip trace ----------
// BatchData's response nests persons/phones/emails; field names vary by API version,
// so we walk the JSON and pick them out by key name instead of hard-coding one path.
type Phone = { number: string; type?: string; carrier?: string; dnc?: boolean; tcpa?: boolean };
type Person = { name: string; age?: number | null; phones: Phone[]; emails: string[]; deceased?: boolean; litigator?: boolean };

const truthy = (v: unknown) => v === true || v === "true" || v === "Y" || v === "Yes" || v === 1;
function pick(o: Record<string, unknown>, re: RegExp) {
  for (const [k, v] of Object.entries(o)) if (re.test(k) && v != null && v !== "") return v;
  return undefined;
}
function nameOf(p: Record<string, unknown>): string {
  const n = p.name as Record<string, unknown> | string | undefined;
  if (typeof n === "string") return n;
  if (n && typeof n === "object") {
    const full = pick(n, /^full/i);
    if (full) return String(full);
    return [pick(n, /^first/i), pick(n, /^middle/i), pick(n, /^last/i)].filter(Boolean).join(" ");
  }
  return [pick(p, /^first.?name$/i), pick(p, /^last.?name$/i)].filter(Boolean).join(" ") || String(pick(p, /^full.?name$/i) ?? "");
}
function parsePhone(x: unknown): Phone | null {
  if (typeof x === "string") return { number: x };
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const num = pick(o, /^(number|phone|phoneNumber|phone_number)$/i);
  if (!num) return null;
  return {
    number: String(num),
    type: pick(o, /type/i) as string | undefined,
    carrier: pick(o, /carrier/i) as string | undefined,
    dnc: truthy(pick(o, /dnc|donotcall/i)),
    tcpa: truthy(pick(o, /tcpa|litigator/i)),
  };
}
function parsePerson(p: Record<string, unknown>): Person | null {
  const phonesRaw = (pick(p, /phone/i) ?? []) as unknown;
  const emailsRaw = (pick(p, /email/i) ?? []) as unknown;
  const phones = (Array.isArray(phonesRaw) ? phonesRaw : [phonesRaw]).map(parsePhone).filter(Boolean) as Phone[];
  const emails = (Array.isArray(emailsRaw) ? emailsRaw : [emailsRaw])
    .map((e) => (typeof e === "string" ? e : e && typeof e === "object" ? String(pick(e as Record<string, unknown>, /email|address/i) ?? "") : ""))
    .filter((e) => e.includes("@"));
  const ageRaw = pick(p, /^age$/i) ?? pick((p.demographics ?? {}) as Record<string, unknown>, /^age$/i);
  const name = nameOf(p);
  if (!name && !phones.length && !emails.length) return null;
  return {
    name, phones, emails,
    age: ageRaw != null && !isNaN(Number(ageRaw)) ? Number(ageRaw) : null,
    deceased: truthy(pick(p, /deceased/i)),
    litigator: truthy(pick(p, /litigator/i)),
  };
}
function findPersons(node: unknown, out: Person[] = [], depth = 0): Person[] {
  if (depth > 8 || node == null || typeof node !== "object") return out;
  if (Array.isArray(node)) { node.forEach((n) => findPersons(n, out, depth + 1)); return out; }
  const o = node as Record<string, unknown>;
  for (const [k, v] of Object.entries(o)) {
    if (/^persons?$|^owners?$|^people$/i.test(k)) {
      for (const p of (Array.isArray(v) ? v : [v])) if (p && typeof p === "object") { const pp = parsePerson(p as Record<string, unknown>); if (pp) out.push(pp); }
    } else findPersons(v, out, depth + 1);
  }
  return out;
}

async function skiptrace(req: Request) {
  const b = await req.json();
  const folio = String(b.folio ?? "").replace(/\D/g, "");
  if (!folio || !b.street) return json(req, { error: "Missing folio or street address" }, 400);
  const sb = db();
  if (!b.refresh) {
    const { data } = await sb.from("contacts").select("persons,fetched_at").eq("folio", folio).maybeSingle();
    if (data) return json(req, { cached: true, fetched_at: data.fetched_at, persons: data.persons });
  }
  const key = env("BATCHDATA_API_KEY");
  if (!key) return json(req, { error: "Contact lookups aren't switched on yet (no BatchData key saved)." }, 503);
  const url = env("BATCHDATA_SKIPTRACE_URL") || "https://api.batchdata.com/api/v1/property/skip-trace";
  const body = { requests: [{ propertyAddress: { street: b.street, city: b.city, state: b.state || "FL", zip: b.zip } }] };
  const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
  const raw = await r.json().catch(() => ({}));
  if (!r.ok) return json(req, { error: `BatchData said ${r.status}`, detail: raw?.status?.message ?? raw?.message ?? null }, 502);
  const persons = findPersons(raw).slice(0, 5);
  await sb.from("contacts").upsert({ folio, site_address: b.street, owner_name: b.ownerName ?? null, persons, raw, fetched_at: new Date().toISOString() });
  return json(req, { cached: false, persons });
}

// ---------- property photos ----------
// Photos go in the private "photos" bucket. Lob and the preview get a signed URL, so nobody
// can browse the bucket. The app resizes to ~1500px JPEG before upload.
const PHOTO_RE = /^[0-9]{0,20}-?[a-f0-9]{12}\.jpg$/;
async function photo(req: Request) {
  const b = await req.json();
  const data = String(b.data ?? "").replace(/^data:image\/jpeg;base64,/, "");
  if (!data || data.length > 6_000_000) return json(req, { error: "Photo missing or too large" }, 400);
  const bin = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  if (bin[0] !== 0xff || bin[1] !== 0xd8) return json(req, { error: "Photo must be a JPEG" }, 400);
  const folio = String(b.folio ?? "").replace(/\D/g, "").slice(0, 20);
  const path = `${folio ? folio + "-" : ""}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}.jpg`;
  const { error } = await db().storage.from("photos").upload(path, bin, { contentType: "image/jpeg" });
  if (error) return json(req, { error: "Couldn't save photo: " + error.message }, 500);
  return json(req, { path });
}
async function photoUrl(path: unknown): Promise<string> {
  if (!path) return "";
  if (typeof path !== "string" || !PHOTO_RE.test(path)) throw new Error("Bad photo reference");
  const { data, error } = await db().storage.from("photos").createSignedUrl(path, 60 * 60 * 24 * 30);
  if (error || !data) throw new Error("Photo not found");
  return data.signedUrl;
}

// ---------- my list ----------
const STATUSES = ["new", "mailed", "talked", "appt", "listed", "closed", "notnow", "dnm"];
const REPEAT_DAYS = 30; // don't mail the same folio twice inside this window unless forced
const dailyCap = () => Number(env("MAX_LIVE_PER_DAY")) || 150; // live postcards per day, a spend guard
async function liveSentToday() {
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await db().from("mailings").select("id", { count: "exact", head: true }).eq("test_mode", false).gte("created_at", since.toISOString());
  return count ?? 0;
}
const str = (v: unknown, n: number) => (v == null ? null : String(v).slice(0, n));
const num = (v: unknown) => (v == null || v === "" || isNaN(Number(v)) ? null : Number(v));
async function leadsList(req: Request) {
  const sb = db();
  const { data, error } = await sb.from("leads").select("*").order("saved_at", { ascending: false }).limit(3000);
  if (error) return json(req, { error: error.message }, 500);
  // last real mailing per property, so the list can show it and bulk mail can skip recent ones
  const { data: m } = await sb.from("mailings").select("folio,created_at").eq("test_mode", false).order("created_at", { ascending: false }).limit(10000);
  const last = new Map<string, string>();
  for (const r of m ?? []) if (r.folio && !last.has(r.folio)) last.set(r.folio, r.created_at);
  return json(req, { leads: (data ?? []).map((l) => ({ ...l, last_mailed: last.get(l.folio) ?? null })) });
}
async function leadsSave(req: Request) {
  const b = await req.json();
  const items = (Array.isArray(b.items) ? b.items : [b]).slice(0, 1000);
  const rows = items.map((x: Record<string, unknown>) => ({
    folio: String(x.folio ?? "").replace(/\D/g, "").slice(0, 20), addr: str(x.addr, 120) ?? "", owner: str(x.owner, 160), mail: str(x.mail, 200),
    yb: num(x.yb), sale: num(x.sale), dos: str(x.dos, 8), lat: num(x.lat), lon: num(x.lon), tag: str(x.tag, 60),
    ...(x.saved ? { saved_at: new Date(Number(x.saved)).toISOString() } : {}),
  })).filter((r: { folio: string; addr: string }) => r.folio && r.addr);
  if (!rows.length) return json(req, { error: "Nothing to save" }, 400);
  const sb = db();
  const { data: had } = await sb.from("leads").select("folio").in("folio", rows.map((r: { folio: string }) => r.folio));
  const { error } = await sb.from("leads").upsert(rows, { onConflict: "folio", ignoreDuplicates: true });
  if (error) return json(req, { error: error.message }, 500);
  const { count } = await sb.from("leads").select("folio", { count: "exact", head: true });
  return json(req, { saved: rows.length - (had?.length ?? 0), existed: had?.length ?? 0, total: count ?? null });
}
async function leadsUpdate(req: Request) {
  const b = await req.json();
  const folio = String(b.folio ?? "").replace(/\D/g, "");
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (b.status !== undefined) { if (!STATUSES.includes(b.status)) return json(req, { error: "Unknown status" }, 400); patch.status = b.status; }
  if (b.notes !== undefined) patch.notes = String(b.notes).slice(0, 2000);
  const { error } = await db().from("leads").update(patch).eq("folio", folio);
  if (error) return json(req, { error: error.message }, 500);
  return json(req, { ok: true });
}
async function leadsDelete(req: Request) {
  const b = await req.json();
  const { error } = await db().from("leads").delete().eq("folio", String(b.folio ?? "").replace(/\D/g, ""));
  if (error) return json(req, { error: error.message }, 500);
  return json(req, { ok: true });
}

// ---------- postcards ----------
async function postcard(req: Request) {
  const b = await req.json();
  const tpl = TEMPLATES[b.template as keyof typeof TEMPLATES];
  if (!tpl) return json(req, { error: "Unknown template" }, 400);
  let photo = "";
  try { photo = await photoUrl(b.photo); } catch (e) { return json(req, { error: (e as Error).message }, 400); }
  const { front, back } = renderPostcard(b.template, { firstName: b.firstName ?? "", propertyAddress: b.propertyAddress ?? "", note: b.note ?? "", photoUrl: photo, hook: b.hook, hookVars: b.hookVars && typeof b.hookVars === "object" ? b.hookVars : undefined });
  if (b.preview) return json(req, { front, back });

  // Daniel's rule: cards only go to properties he photographed himself, one at a time.
  if (!photo) return json(req, { error: "Snap the property first. Every postcard features your photo of it." }, 400);
  const to = b.to ?? {};
  if (!to.name || !to.line1 || !to.city || !to.state || !to.zip) return json(req, { error: "Mailing address is incomplete" }, 400);
  const key = env("LOB_API_KEY");
  if (!key) return json(req, { error: "Postcards aren't switched on yet (no Lob key saved)." }, 503);
  const test = key.startsWith("test_");
  const folio = String(b.folio ?? "").replace(/\D/g, "");
  if (folio) {
    const sb = db();
    const { data: lead } = await sb.from("leads").select("status").eq("folio", folio).maybeSingle();
    if (lead?.status === "dnm") return json(req, { error: "This owner is marked Do not mail.", code: "dnm" }, 409);
    if (!test && !b.force) {
      const since = new Date(Date.now() - REPEAT_DAYS * 864e5).toISOString();
      const { data: rec } = await sb.from("mailings").select("created_at").eq("folio", folio).eq("test_mode", false).gte("created_at", since).limit(1);
      if (rec?.length) return json(req, { error: `Already mailed on ${String(rec[0].created_at).slice(0, 10)}. Skipped so they don't get two cards within ${REPEAT_DAYS} days.`, code: "recent" }, 409);
    }
  }
  if (!test && (await liveSentToday()) >= dailyCap()) return json(req, { error: `Daily limit of ${dailyCap()} live postcards reached. Resets at 7 PM Miami time (midnight UTC).`, code: "cap" }, 429);
  const form = new URLSearchParams({
    description: `X-Ray ${b.template} ${b.folio ?? ""}`.trim(),
    size: "4x6",
    use_type: "marketing",
    "to[name]": String(to.name).slice(0, 40),
    "to[address_line1]": to.line1, "to[address_city]": to.city, "to[address_state]": to.state, "to[address_zip]": String(to.zip),
    "from[name]": "Daniel Barnard, RESF Real Estate",
    "from[address_line1]": "814 Ponce de Leon Blvd", "from[address_line2]": "Suite 503",
    "from[address_city]": "Coral Gables", "from[address_state]": "FL", "from[address_zip]": "33134",
    front, back,
  });
  if (to.line2) form.set("to[address_line2]", to.line2);
  const idem = `xray-${b.folio ?? ""}-${b.template}-${new Date().toISOString().slice(0, 10)}${b.photo ? "-" + String(b.photo).slice(-16, -4) : ""}`;
  const r = await fetch("https://api.lob.com/v1/postcards", {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(key + ":"), "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": idem },
    body: form,
  });
  const res = await r.json().catch(() => ({}));
  if (!r.ok) return json(req, { error: res?.error?.message ?? `Lob said ${r.status}` }, 502);
  await db().from("mailings").insert({
    folio: b.folio ?? null, template: b.template, to_name: to.name,
    to_address: [to.line1, to.line2, to.city, to.state, to.zip].filter(Boolean).join(", "),
    lob_id: res.id, test_mode: test, expected_delivery: res.expected_delivery_date ?? null,
    photo_path: b.photo || null,
  });
  // A real (non-test) mailing moves a saved property from "new" to "mailed".
  if (!test && b.folio) await db().from("leads").update({ status: "mailed", updated_at: new Date().toISOString() }).eq("folio", String(b.folio)).eq("status", "new");
  return json(req, { id: res.id, test_mode: test, expected_delivery: res.expected_delivery_date ?? null, preview_url: res.url ?? null });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (!pinOk(req)) return json(req, { error: "Wrong or missing app PIN" }, 401);
  const path = new URL(req.url).pathname.replace(/^.*\/xray/, "");
  try {
    if (req.method === "GET" && path === "/status") {
      const lob = env("LOB_API_KEY");
      return json(req, { skiptrace: !!env("BATCHDATA_API_KEY"), postcards: !!lob, sent_today: lob && !lob.startsWith("test_") ? await liveSentToday() : 0, daily_cap: dailyCap(), repeat_days: REPEAT_DAYS, lob_mode: lob ? (lob.startsWith("test_") ? "test" : "live") : null, templates: Object.fromEntries(Object.entries(TEMPLATES).map(([k, v]) => [k, v.label])), hooks: Object.entries(HOOKS).map(([id, h]) => ({ id, label: h.label, for: h.for, needs: h.needs ?? [] })) });
    }
    if (req.method === "POST" && path === "/skiptrace") return await skiptrace(req);
    if (req.method === "POST" && path === "/photo") return await photo(req);
    if (req.method === "GET" && path === "/leads") return await leadsList(req);
    if (req.method === "POST" && path === "/leads") return await leadsSave(req);
    if (req.method === "POST" && path === "/leads/update") return await leadsUpdate(req);
    if (req.method === "POST" && path === "/leads/delete") return await leadsDelete(req);
    if (req.method === "POST" && path === "/postcard") return await postcard(req);
    return json(req, { error: "Not found" }, 404);
  } catch (e) {
    return json(req, { error: "Server error", detail: String((e as Error).message ?? e) }, 500);
  }
});
