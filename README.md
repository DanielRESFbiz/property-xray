# Property X-Ray

Point an iPhone down a Miami-Dade street and see public-record property tags (owner, year built, last sale, condo unit rosters) over each parcel.

- Open on iPhone in Safari over https, tap **Start scanning**, allow camera, location and motion.
- Data: Miami-Dade County Property Appraiser public records (ArcGIS `PaParcelView`), queried live. The only data stored in this repo is the homestead lookup in `data/hx/` (see below).
- **My list** is saved to Daniel's Supabase account (status, notes, list name, last postcard date).
- **Build a farm list** (My list): every home within a radius of where you stand or of a street address, filtered by property type, years owned, company-owned and absentee owners. Lists are for saving and follow-up only; nothing mails from a list.
- **Motivation score** (0-5, one point per signal): open code violation, code lien recorded, unsafe structure case, expired permit or other open building case, and no homestead exemption (owner doesn't live there). Shown on the property card, as a column in My list (filter by score, sort highest first) and in the farm list builder (minimum score, sorted by score). County violation layers only cover unincorporated Miami-Dade (folios starting 30); city properties (South Miami, West Miami, Coral Gables, etc.) score on homestead only and show a `*`. Senior/age-based exemptions are never used (Fair Housing).
- **Homestead lookup**: `data/hx/` is built from the Florida DOR final NAL tax roll for Miami-Dade. Refresh once a year after DOR posts the new final roll: download `Dade 23 Final NAL <year>.zip` from floridarevenue.com/property/dataportal and run `python3 tools/build_homestead.py "<zip>" data/hx`.
- **Postcards** go one at a time, only to a property Daniel has just photographed: the app and the server both refuse a card without his photo. Owners marked Do not mail are skipped, and so is anyone mailed in the last 30 days. Live mailings stop at `MAX_LIVE_PER_DAY` (default 150) per day.
- **Card design** follows the RESF Brand Style Guide; brand artwork (logo, B&W headshot) lives in `cards/` and is served from GitHub Pages.
- Postcards go through Lob. A `test_` key renders cards for free without mailing; swap in the `live_` key in Supabase secrets to mail for real.

RESF Real Estate · Daniel Barnard, Realtor® SL3648091
