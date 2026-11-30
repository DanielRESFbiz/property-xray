// 4x6 postcard templates (Lob HTML). Artboard is 6.25in x 4.25in including 0.125in bleed.
// Back side: Lob prints the recipient address + postage in the bottom-right 3.2835in x 2.375in,
// so nothing of ours goes there.
// Copy rules: FREC (licensee + brokerage name beside contact info), RESF personal-marketing
// disclaimer, no guarantees, no Fair Housing "unacceptable words". Get RESF Marketing approval
// before switching to a live Lob key.

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const YEAR = new Date().getFullYear();

export const TEMPLATES = {
  coach: { label: "Homeowner · Find Your Spot (COACH)" },
  biz: { label: "Owner/investor · Know your number (BIZ)" },
  neighbor: { label: "Neighbor intro · Mayor of Westchester (COACH)" },
} as const;

type Vars = { firstName: string; propertyAddress: string; note: string };

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">`;
const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:6.25in;height:4.25in}
body{font-family:Barlow,"Helvetica Neue",Arial,sans-serif;color:#000;-webkit-print-color-adjust:exact}
.d{font-family:"Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.01em}
`;

function front(kicker: string, headline: string, sub: string, cta: string) {
  return `<html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body{background:#000;color:#fff;position:relative;overflow:hidden}
.band{position:absolute;left:0;right:0;bottom:0;height:1.05in;background:#BED62F;color:#000;padding:.22in .45in;display:flex;align-items:center;justify-content:space-between}
.wrap{position:absolute;left:.45in;top:.42in;right:.45in}
.k{font-size:13pt;color:#BED62F;font-weight:700;letter-spacing:.08em}
.h{font-size:54pt;line-height:.88;font-weight:700;margin-top:.08in}
.s{font-size:12.5pt;color:#d9dcd5;margin-top:.14in;max-width:4.6in;line-height:1.3}
.cta{font-size:16pt;font-weight:700;white-space:nowrap}
.who{font-size:8pt;text-align:right;line-height:1.2;font-weight:500}.who b{display:block;font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:14pt;text-transform:uppercase;font-weight:700}
</style></head><body>
<div class="wrap"><div class="k d">${kicker}</div><div class="h d">${headline}</div><div class="s">${sub}</div></div>
<div class="band"><div class="cta d">${cta}</div><div class="who"><b>RESF Real Estate</b>Daniel Barnard, Realtor®</div></div>
</body></html>`;
}

function back(greeting: string, body: string, cta: string) {
  return `<html><head><meta charset="utf-8">${FONTS}<style>${BASE_CSS}
body{background:#fff;position:relative}
.msg{position:absolute;left:.35in;top:.3in;width:2.7in;font-size:8.4pt;line-height:1.3}
.g{font-weight:600;margin-bottom:.05in}
.msg p{margin-bottom:.05in}
.cta{margin-top:.04in;background:#000;color:#fff;padding:.05in .09in;font-size:10.5pt;font-weight:700;display:inline-block;white-space:nowrap}
.cta b{color:#BED62F}
.sig{margin-top:.07in;font-size:7.8pt;line-height:1.28}
.sig strong{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:10pt;text-transform:uppercase}
.legal{position:absolute;left:.35in;bottom:.2in;width:2.7in;font:5.6pt/1.25 "Arial Narrow",Arial,sans-serif;color:#585A5C}
.top{position:absolute;left:3.3in;top:.3in;right:.35in;font-family:"Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase;font-size:15pt;font-weight:700;color:#000;letter-spacing:.04em;line-height:1}
.top i{display:block;width:.5in;height:.05in;background:#BED62F;margin-bottom:.05in}
</style></head><body>
<div class="top"><i></i>RESF Real Estate<br><span style="font-size:8pt;color:#585A5C">Coral Gables · resf.com</span></div>
<div class="msg"><div class="g">${greeting}</div>${body}
<div class="cta d">${cta}</div>
<div class="sig"><strong>Daniel Barnard</strong><br>Realtor® SL3648091 · RESF Real Estate<br>Text (305) 999-5885 · daniel@resf.com</div></div>
<div class="legal">RESF Real Estate (Real Estate Sales Force, Inc.), 814 Ponce de Leon Blvd, Suite 503, Coral Gables, FL 33134. © ${YEAR} Real Estate Sales Force, Inc. Equal Housing Opportunity. If your property is currently listed with a broker, please disregard; this is not a solicitation of that listing.</div>
</body></html>`;
}

export function renderPostcard(key: string, v: Vars): { front: string; back: string } {
  const first = esc(v.firstName.trim());
  const hi = first ? `Hi ${first},` : "Hi neighbor,";
  const addr = esc(v.propertyAddress.trim());
  const note = v.note.trim() ? `<p>${esc(v.note.trim()).slice(0, 220)}</p>` : "";
  if (key === "biz") {
    return {
      front: front("RESFbiz · Miami-Dade", "Know your<br>number.", "What your property or business could bring in today's market, and what it would take to get there.", "Text BIZ to (305) 999-5885"),
      back: back(hi,
        `<p>I'm Daniel Barnard with RESFbiz, the commercial and business side of RESF Real Estate. I help owners sell, buy and lease commercial property and businesses across Miami-Dade and Broward.</p>
        ${addr ? `<p>If you've ever thought about what's next for ${addr}, let's run the numbers together. Confidential, no pressure, no obligation.</p>` : `<p>If you've ever thought about your exit game plan, let's run the numbers together. Confidential, no pressure, no obligation.</p>`}${note}`,
        `Text <b>BIZ</b> to (305) 999-5885`),
    };
  }
  if (key === "neighbor") {
    return {
      front: front("The Mayor of Westchester", "Your<br>neighborhood<br>coach.", "Local market news, straight talk, and a game plan whenever you want one.", "Text COACH to (305) 999-5885"),
      back: back(hi,
        `<p>I'm Daniel Barnard, a Realtor® with RESF Real Estate and a Miami native. Around here they call me the Mayor of Westchester.</p>
        <p>I spent 20+ years coaching championship teams. Now I coach homeowners through their biggest moves. Whenever you want to know what's happening on your street, I'm one text away.</p>${note}`,
        `Text <b>COACH</b> to (305) 999-5885`),
    };
  }
  // default: coach
  return {
    front: front("Westchester · South Miami · Pinecrest", "Find your<br>spot.", "Thinking about your next move? Get a free, no-pressure game plan built around your home and your timing.", "Text COACH to (305) 999-5885"),
    back: back(hi,
      `<p>I'm Daniel Barnard, a Realtor® with RESF Real Estate. ${addr ? `I was out on your street and wanted to reach out about ${addr}.` : "I work right here in the neighborhood."}</p>
      <p>If you've ever wondered what your home could sell for, or what your next move might look like, I'll put together a free game plan: recent sales nearby, timing, and the numbers. No pressure.</p>${note}`,
      `Text <b>COACH</b> to (305) 999-5885`),
  };
}
