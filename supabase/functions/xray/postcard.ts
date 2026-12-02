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
const ART_VERSION = "2"; // bump after re-exporting art from Canva so Lob doesn't use a cached copy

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

type Vars = { firstName: string; propertyAddress: string; note: string; photoUrl?: string };

// Where the owner's property photo goes on each front (inches, 6.25x4.25 artboard incl. bleed).
// coach/biz: replaces the B&W stock photo panel on the right, full bleed, faded into the dark
// left side. neighbor: Daniel's headshot owns the right side, so the photo is a tilted snapshot inset.
// Guide: property photos in color, people in B&W, so the photo stays in color.
const PHOTO_CSS: Record<Key, string> = {
  // coach's stock house bleeds left of the panel, so two shade strips (above and below the green
  // CTA bar) fade that leftover into the dark background without touching the text or the bar.
  coach: `.ph{position:absolute;left:3.2in;top:0;right:0;bottom:0;background-size:cover;background-position:center}
.ph:before{content:"";position:absolute;left:0;top:0;bottom:0;width:.45in;background:linear-gradient(90deg,#161616,rgba(22,22,22,0))}
.sh{position:absolute;left:2.7in;width:.55in;background:linear-gradient(90deg,rgba(22,22,22,0),#161616 45%)}`,
  biz: `.ph{position:absolute;left:3.333in;top:0;right:0;bottom:0;background-size:cover;background-position:center}
.ph:before{content:"";position:absolute;left:0;top:0;bottom:0;width:.45in;background:linear-gradient(90deg,#1a1a1a,rgba(26,26,26,0))}`,
  neighbor: `.ph{position:absolute;right:.32in;bottom:.3in;width:2.05in;height:1.45in;background-size:cover;background-position:center;border:.06in solid #fff;box-shadow:0 .03in .12in rgba(0,0,0,.55);transform:rotate(-3deg)}`,
};
const safeUrl = (u: string) => /^https:\/\/jnawdchwqtrkuttybcgn\.supabase\.co\/storage\/v1\/object\/sign\/photos\//.test(u) ? u : "";

const HEAD = `<meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:6.25in;height:4.25in;overflow:hidden}
body{position:relative;font-family:"Open Sans","Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.art{position:absolute;left:0;top:0;width:6.25in;height:4.25in}</style>`;

function front(key: Key, photo = "") {
  const ph = safeUrl(photo);
  const extra = ph ? `<style>${PHOTO_CSS[key]}</style>` : "";
  const shade = key === "coach" ? `<div class="sh" style="top:0;height:2.7in"></div><div class="sh" style="top:3.2in;bottom:0"></div>` : "";
  const div = ph ? `${shade}<div class="ph" style="background-image:url('${esc(ph)}')"></div>` : "";
  return `<html><head>${HEAD}${extra}</head><body><img class="art" src="${ART}${key}-front.png?v=${ART_VERSION}">${div}</body></html>`;
}

// Message panel: x 0.32in..2.76in, y 1.2in..2.46in (between the logo and the CTA bar on every back).
function back(key: Key, greeting: string, body: string) {
  const ink = TEMPLATES[key].ink;
  return `<html><head>${HEAD}<style>
.msg{position:absolute;left:.32in;top:1.19in;width:2.44in;height:1.3in;overflow:hidden;color:${ink};font-size:7.1pt;line-height:1.24}
.msg .g{font-weight:700;font-size:8.4pt;margin-bottom:.04in}
.msg p{margin-bottom:.045in}
.msg p.h{font-weight:700;${key === "coach" ? "border-left:.03in solid #8CC63E;padding-left:.05in" : "color:#BED62F"}}
</style></head><body><img class="art" src="${ART}${key}-back.png?v=${ART_VERSION}">
<div class="msg"><div class="g">${greeting}</div>${body}</div></body></html>`;
}

// Hooks: the offer line on the back. {place} becomes the mentioned address, or a generic phrase.
// Rules: educational offers only (no promised prices, values, returns or timelines), describe the
// property not the buyer (Fair Housing), and keep each under ~140 characters so it fits the panel.
type Hook = { label: string; for: Key[]; text: string; place: string; needs?: string[] };
// Values the app fills in from county records for the data-driven hooks. Each must match its
// pattern or the card falls back to the default hook, so nothing odd ever prints.
const VAR_RE: Record<string, RegExp> = {
  near: /^(on [A-Za-z0-9 .'-]{2,40}|near you)$/,
  soldMonth: /^[A-Z][a-z]{2} \d{4}$/,
  soldPrice: /^\$\d{1,3}(,\d{3}){1,2}$/,
  years: /^([1-9]|[1-9]\d)$/,
  boughtMonth: /^[A-Z][a-z]{2} \d{4}$/,
};
export const HOOKS: Record<string, Hook> = {
  justsold: { label: "Just sold near you", for: ["coach", "neighbor"], place: "your home", needs: ["near", "soldMonth", "soldPrice"],
    text: "A home {near} sold in {soldMonth} for {soldPrice}. Curious what that means for yours? Text COACH and I'll show you the numbers." },
  birthday: { label: "Home anniversary", for: ["coach", "neighbor"], place: "your home", needs: ["years", "boughtMonth"],
    text: "Happy {years}-year home-iversary! You've owned your home since {boughtMonth}. Text COACH for a free update on what it's worth today." },
  market: { label: "Sale + rent value report", for: ["coach", "neighbor"], place: "your home",
    text: "What could {place} sell for, or rent for, right now? Text COACH for a free market report." },
  sold: { label: "What sold nearby", for: ["coach", "neighbor"], place: "your home",
    text: "Curious what sold near you this year, and for how much? Text COACH and I'll send you the list. Free." },
  equity: { label: "Equity check", for: ["coach", "neighbor"], place: "your home",
    text: "Ever wonder how much equity you've built? Text COACH and I'll run your number using recent nearby sales." },
  portability: { label: "Florida homestead portability", for: ["coach", "neighbor"], place: "your home",
    text: "Homesteaded? Florida lets you carry up to $500K of your Save Our Homes savings to your next home. Text COACH to see yours." },
  checkup: { label: "Property check-up (flood, permits)", for: ["coach", "neighbor"], place: "your home",
    text: "Free property check-up: flood zone, permits on file and what they mean for your value. Text COACH and I'll send it." },
  moveup: { label: "Move-Up game plan", for: ["coach", "neighbor"], place: "your home",
    text: "Need more space, or ready for less? Text COACH for a Move-Up game plan: what you'd get, what you'd pay, and timing." },
  bizvalue: { label: "Confidential value check", for: ["biz"], place: "your property or business",
    text: "Text BIZ for a confidential, no-cost look at what {place} could bring in today's market." },
  salelease: { label: "Sell vs. lease, side by side", for: ["biz"], place: "your property",
    text: "Own the building? Text BIZ and I'll show you what {place} could sell for vs. lease for, side by side. Confidential." },
  exit: { label: "Exit game plan (1-3 years)", for: ["biz"], place: "your business",
    text: "Thinking about selling in the next 1-3 years? Text BIZ for a free exit game plan: timing, clean books, and knowing your number." },
  x1031: { label: "1031 exchange conversation", for: ["biz"], place: "your property",
    text: "Selling an investment property? Ask me how a 1031 exchange could help defer taxes. I'll loop in your CPA. Text BIZ." },
  vacancy: { label: "Vacant space: market-rent check", for: ["biz"], place: "your property",
    text: "Space sitting empty? Text BIZ for a free market-rent check on {place} and a game plan to get it leased." },
};
const DEFAULT_HOOK: Record<Key, string> = { coach: "market", neighbor: "market", biz: "bizvalue" };

export function renderPostcard(key: string, v: Vars & { hook?: string; hookVars?: Record<string, unknown> }): { front: string; back: string } {
  const k: Key = key in TEMPLATES ? (key as Key) : "coach";
  const first = esc(v.firstName.trim());
  const hi = first ? `Hi ${first},` : "Hi neighbor,";
  const addr = esc(v.propertyAddress.trim());
  const note = v.note.trim() ? `<p>${esc(v.note.trim().slice(0, 90))}</p>` : "";
  const hv = v.hookVars ?? {};
  const varsOk = (h: Hook) => (h.needs ?? []).every((n) => typeof hv[n] === "string" && VAR_RE[n].test(hv[n] as string));
  const pickd = Object.hasOwn(HOOKS, v.hook ?? "") ? HOOKS[v.hook!] : undefined;
  const hk = pickd && pickd.for.includes(k) && varsOk(pickd) ? pickd : HOOKS[DEFAULT_HOOK[k]];
  let text = hk.text.replace("{place}", addr || hk.place);
  for (const n of hk.needs ?? []) text = text.replace(`{${n}}`, esc(hv[n] as string));
  const hook = `<p class="h">${text}</p>`;
  let intro: string;
  if (k === "biz") intro = "I'm Daniel Barnard with RESFbiz, the commercial and business side of RESF Real Estate.";
  else if (k === "neighbor") intro = "I'm Daniel Barnard, a Realtor® with RESF Real Estate. Around here they call me the Mayor of Westchester.";
  else intro = `I'm Daniel Barnard, a Realtor® with RESF Real Estate. ${addr ? `I was out on your street and noticed ${addr}.` : "I work right here in the neighborhood."}`;
  return { front: front(k, v.photoUrl ?? ""), back: back(k, hi, `<p>${intro}</p>${hook}${note}`) };
}
