// 4x6 postcards for Lob. Artboard 6.25in x 4.25in (0.125in bleed each side) = 1875x1275 px at 300dpi.
// Art comes from Daniel's Canva designs (RESF brand kit), exported as PNG into the public
// Supabase Storage bucket "cards". The front is the Canva art as-is. The back is the Canva art
// with the personal message printed into the open panel on the left.
// Lob prints the recipient address + postage in the bottom-right 3.2835in x 2.375in, and all
// Canva backs keep everything right of 2.8in clear, so nothing of ours goes there.
// Copy rules: FREC (licensee + brokerage name beside contact info), RESF disclaimer (on the art),
// no guarantees, no Fair Housing "unacceptable words". Keep the Lob key in test mode until
// RESF Marketing approves the proofs.

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const ART = "https://jnawdchwqtrkuttybcgn.supabase.co/storage/v1/object/public/cards/";
const ART_VERSION = "1"; // bump after re-exporting art from Canva so Lob doesn't use a cached copy

// Canva source designs (print-size copies):
//   coach    https://www.canva.com/d/-hY-1owRyimrxs2  (DAHcWbJKGy0)
//   biz      https://www.canva.com/d/-tmM-KnkxhsuM71  (DAHcWY3m9WI)
//   neighbor https://www.canva.com/d/pYXj9pord0tNwrw  (DAHcWUweO_8)
export const TEMPLATES = {
  coach: { label: "Homeowner · Find Your Spot (COACH)", ink: "#141414" },
  biz: { label: "Owner/investor · Know your number (BIZ)", ink: "#ffffff" },
  neighbor: { label: "Neighbor intro · Mayor of Westchester (COACH)", ink: "#ffffff" },
} as const;
type Key = keyof typeof TEMPLATES;

type Vars = { firstName: string; propertyAddress: string; note: string };

const HEAD = `<meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:6.25in;height:4.25in;overflow:hidden}
body{position:relative;font-family:"Open Sans","Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.art{position:absolute;left:0;top:0;width:6.25in;height:4.25in}</style>`;

function front(key: Key) {
  return `<html><head>${HEAD}</head><body><img class="art" src="${ART}${key}-front.png?v=${ART_VERSION}"></body></html>`;
}

// Message panel: x 0.32in..2.76in, y 1.2in..2.46in (between the logo and the CTA bar on every back).
function back(key: Key, greeting: string, body: string) {
  const ink = TEMPLATES[key].ink;
  return `<html><head>${HEAD}<style>
.msg{position:absolute;left:.32in;top:1.19in;width:2.44in;height:1.3in;overflow:hidden;color:${ink};font-size:7.3pt;line-height:1.28}
.msg .g{font-weight:700;font-size:8.4pt;margin-bottom:.04in}
.msg p{margin-bottom:.045in}
</style></head><body><img class="art" src="${ART}${key}-back.png?v=${ART_VERSION}">
<div class="msg"><div class="g">${greeting}</div>${body}</div></body></html>`;
}

export function renderPostcard(key: string, v: Vars): { front: string; back: string } {
  const k: Key = key in TEMPLATES ? (key as Key) : "coach";
  const first = esc(v.firstName.trim());
  const hi = first ? `Hi ${first},` : "Hi neighbor,";
  const addr = esc(v.propertyAddress.trim());
  const note = v.note.trim() ? `<p>${esc(v.note.trim().slice(0, 90))}</p>` : "";
  let body: string;
  if (k === "biz") {
    body = `<p>I'm Daniel Barnard with RESFbiz, the commercial and business side of RESF Real Estate, serving owners across Miami-Dade and Broward.</p>
      <p>${addr ? `If you've ever thought about what's next for ${addr}, let's run the numbers together.` : "If you've ever thought about your exit game plan, let's run the numbers together."} Confidential, no pressure.</p>${note}`;
  } else if (k === "neighbor") {
    body = `<p>I'm Daniel Barnard, a Realtor® with RESF Real Estate and a Miami native. Around here they call me the Mayor of Westchester.</p>
      <p>Whenever you want to know what's happening on your street, I'm one text away.</p>${note}`;
  } else {
    body = `<p>I'm Daniel Barnard, a Realtor® with RESF Real Estate. ${addr ? `I was out on your street and wanted to reach out about ${addr}.` : "I work right here in the neighborhood."}</p>
      <p>Curious what your home could sell for? I'll build you a free game plan with nearby sales, timing and the numbers. No pressure.</p>${note}`;
  }
  return { front: front(k), back: back(k, hi, body) };
}
