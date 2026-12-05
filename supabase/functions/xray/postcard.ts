// 4x6 postcards for Lob, built to the RESF Brand Style Guide.
// Artboard 6.25in x 4.25in (0.125in bleed each side). Every card features the property Daniel
// snapped on his phone, in color, on the front (the guide: property photos in color, people in
// high-contrast black & white).
// Brand rules applied:
//  - Colors: Primary Green #BED62F, Secondary Green #8CC63E, RESF Grey #585A5C, black, white.
//  - Type: DIN 1451 Engschrift (headlines), Helvetica Neue LT 57 Cn (body), Arial Narrow (legal).
//    Lob renders HTML on its own servers, so the licensed faces are stood in by Google Fonts:
//    Barlow Condensed (DIN), Roboto Condensed (Helvetica Neue Cn), Archivo Narrow (Arial Narrow).
//    Swap the FONTS line if RESF Marketing supplies webfont files.
//  - Logo: official full-color artwork on white, never redrawn, with at least half the symbol's
//    height of clear space on every side. The RESF logo is larger than Daniel's name.
//  - Campaign slogan with the ® mark (Find Your Spot®).
//  - Personal marketing (no property offered for sale): "© YEAR Real Estate Sales Force, Inc.
//    Equal Housing Opportunity." with the EHO logo. FREC: licensee name + license number, and the
//    brokerage name right beside the contact info.
//  - Copy: educational offers only, no guarantees, no Fair Housing "unacceptable words".
// Lob prints the address block + postage in the bottom-right 3.2835in x 2.375in of the back, so
// the back keeps everything right of 2.6in and below 1.6in empty (the zone sits 0.275in from the
// right edge and 0.25in from the bottom, so its left edge is at 2.69in).
// Lob caps inline HTML at 10,000 characters per side: keep the markup compact.

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Brand artwork is served from the app's GitHub Pages site (repo folder cards/).
export const ASSETS = "https://danielresfbiz.github.io/property-xray/cards/";
const ART_VERSION = "3"; // bump when an asset file changes so Lob doesn't use a cached copy
const YEAR = new Date().getFullYear();

export const TEMPLATES = {
  coach: { label: "Homeowner · Find Your Spot® (COACH)" },
  neighbor: { label: "Neighbor intro · Mayor of Westchester (COACH)" },
  biz: { label: "Owner/investor · Know your number (BIZ)" },
} as const;
type Key = keyof typeof TEMPLATES;

// Front copy per design. h1/h2 are the two headline lines (h2 prints in green).
const FRONT: Record<Key, { kicker: string; h1: string; h2: string; sub: string; word: string; pt?: number }> = {
  coach: { kicker: "Westchester · South Miami · Pinecrest", h1: "Find your", h2: "Spot<sup>®</sup>", sub: "Thinking about your next move? Get a free, no-pressure game plan built around your home and your timing.", word: "COACH" },
  neighbor: { kicker: "Hey neighbor", h1: "Mayor of", h2: "Westchester", pt: 31, sub: "Your local coach for every move in the neighborhood. Questions about your home? Just text me.", word: "COACH" },
  biz: { kicker: `<span style="text-transform:none">RESFbiz</span> · Commercial &amp; Business`, h1: "Know your", h2: "Number", sub: "Selling, buying or leasing? Get a confidential, no-cost game plan for your property or business.", word: "BIZ" },
};

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Roboto+Condensed:wght@400;700&family=Archivo+Narrow&display=block" rel="stylesheet">`;
const BASE = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:6.25in;height:4.25in;overflow:hidden;background:#fff}
body{position:relative;font-family:"Roboto Condensed","Helvetica Neue",Arial,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.d{font-family:"Barlow Condensed","DIN Condensed","Arial Narrow",sans-serif;text-transform:uppercase}
.logo{position:absolute;left:.4in;top:.38in;width:1.3in}
.cta{position:absolute;background:#BED62F;color:#000;font-weight:700;letter-spacing:.02in;white-space:nowrap}`;
const HEAD = `<meta charset="utf-8">${FONTS}`;
const LOGO = `<img class="logo" src="${ASSETS}resf-logo.png?v=${ART_VERSION}" alt="RESF Real Estate">`;

const safeUrl = (u: string) => /^https:\/\/jnawdchwqtrkuttybcgn\.supabase\.co\/storage\/v1\/object\/sign\/photos\//.test(u) ? u : "";

function front(key: Key, photo = "") {
  const f = FRONT[key], ph = safeUrl(photo);
  const pic = ph
    ? `<div class="ph" style="background-image:url('${esc(ph)}')"></div>`
    : `<div class="ph none d">Your property photo<br>goes here</div>`;
  return `<html><head>${HEAD}<style>${BASE}
.ph{position:absolute;left:2.95in;top:0;right:0;bottom:0;background:#585A5C center/cover no-repeat}
.ph.none{display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-size:16pt;letter-spacing:.02in}
.bar{position:absolute;left:2.89in;top:0;bottom:0;width:.06in;background:#BED62F}
.k{position:absolute;left:.4in;top:1.16in;width:2.4in;font-size:8.5pt;font-weight:600;letter-spacing:.012in;color:#585A5C;white-space:nowrap}
.h{position:absolute;left:.4in;top:1.36in;width:2.4in;font-size:38pt;font-weight:700;line-height:.9;color:#585A5C}
.h b{display:block;color:#8CC63E}.h sup{font-size:.4em;vertical-align:top;line-height:1.6}
.s{position:absolute;left:.4in;top:2.5in;width:2.3in;font-size:9.5pt;line-height:1.25}
.cta{left:0;width:2.89in;top:3.27in;height:.42in;padding-left:.4in;font-size:12.5pt;letter-spacing:.008in;line-height:.42in}
.n{position:absolute;left:.4in;top:3.78in;font-size:7.5pt;color:#585A5C}
</style></head><body>${pic}<div class="bar"></div>${LOGO}
<div class="k d">${f.kicker}</div><div class="h d"${f.pt ? ` style="font-size:${f.pt}pt"` : ""}>${f.h1}<b>${f.h2}</b></div>
<div class="s">${f.sub}</div><div class="cta d">Text ${f.word} to (305) 999-5885</div>
<div class="n">Daniel Barnard, Realtor® · RESF Real Estate</div></body></html>`;
}

// Equal Housing Opportunity logo (standard house + equal sign), drawn in RESF Grey.
const EHO = `<svg class="eho" viewBox="0 0 40 44"><path d="M20 2 2 15v5h4v18h28V20h4v-5z" fill="#585A5C"/><path d="M12 22h16v4H12zm0 7h16v4H12z" fill="#fff"/></svg>`;

function back(key: Key, greeting: string, body: string) {
  const f = FRONT[key];
  return `<html><head>${HEAD}<style>${BASE}
.logo{left:.32in;top:.32in;width:1.1in}
.tag{position:absolute;right:.42in;top:.4in;font-size:14pt;font-weight:700;color:#8CC63E}.tag sup{font-size:.5em;vertical-align:top}
.rule{position:absolute;left:2.75in;top:.36in;height:1.1in;width:.012in;background:#d9d9d9}
.m{position:absolute;left:.32in;top:.98in;width:2.28in;height:1.76in;overflow:hidden;font-size:8pt;line-height:1.22}
.m .g{font-size:12pt;font-weight:700;color:#585A5C;margin-bottom:.03in}
.m p{margin-bottom:.05in}.m p.h{font-weight:700;border-left:.035in solid #8CC63E;padding-left:.06in}
.cta{left:.32in;top:2.8in;width:2.28in;height:.28in;padding:0 .08in;font-size:9.6pt;letter-spacing:.006in;line-height:.28in}
.me{position:absolute;left:.32in;top:3.16in;width:.5in;height:.5in;border-radius:50%;object-fit:cover}
.id{position:absolute;left:.9in;top:3.17in;width:1.72in;font-size:6.4pt;line-height:1.3;color:#000}
.id .nm{font-size:10pt;font-weight:700;color:#585A5C;line-height:1}
.lg{position:absolute;left:.32in;top:3.72in;width:2.02in;font:4.9pt/1.22 "Archivo Narrow","Arial Narrow",Arial,sans-serif;color:#585A5C}
.eho{position:absolute;left:2.39in;top:3.74in;width:.2in}
</style></head><body>${LOGO}<div class="tag d">Find your spot<sup>®</sup></div><div class="rule"></div>
<div class="m"><div class="g d">${greeting}</div>${body}</div>
<div class="cta d">Text ${f.word} to (305) 999-5885</div>
<img class="me" src="${ASSETS}daniel-bw.jpg?v=${ART_VERSION}" alt="">
<div class="id"><div class="nm d">Daniel Barnard</div>Realtor® SL3648091 · RESF Real Estate${key === "biz" ? " · RESFbiz" : ""}<br>Text (305) 999-5885 · daniel@resf.com</div>
<div class="lg">RESF Real Estate (Real Estate Sales Force, Inc.), 814 Ponce de Leon Blvd, Suite 503, Coral Gables, FL 33134. © ${YEAR} Real Estate Sales Force, Inc. Equal Housing Opportunity. If your property is currently listed with a broker, please disregard; this is not a solicitation of that listing.</div>${EHO}
</body></html>`;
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
    text: "A home {near} sold in {soldMonth} for {soldPrice} (county records). Curious what that means for yours? Text COACH and I'll show you the numbers." },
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

type Vars = { firstName: string; propertyAddress: string; note: string; photoUrl?: string };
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
