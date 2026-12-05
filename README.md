# Property X-Ray

Point an iPhone down a Miami-Dade street and see public-record property tags (owner, year built, last sale, condo unit rosters) over each parcel.

- Open on iPhone in Safari over https, tap **Start scanning**, allow camera, location and motion.
- Data: Miami-Dade County Property Appraiser public records (ArcGIS `PaParcelView`), queried live. Nothing is stored in this repo.
- **My list** is saved to Daniel's Supabase account (status, notes, list name, last postcard date).
- **Build a farm list** (My list): every home within a radius of where you stand or of a street address, filtered by property type, years owned, company-owned and absentee owners. Lists are for saving and follow-up only; nothing mails from a list.
- **Postcards** go one at a time, only to a property Daniel has just photographed: the app and the server both refuse a card without his photo. Owners marked Do not mail are skipped, and so is anyone mailed in the last 30 days. Live mailings stop at `MAX_LIVE_PER_DAY` (default 150) per day.
- **Card design** follows the RESF Brand Style Guide; brand artwork (logo, B&W headshot) lives in `cards/` and is served from GitHub Pages.
- Postcards go through Lob. A `test_` key renders cards for free without mailing; swap in the `live_` key in Supabase secrets to mail for real.

RESF Real Estate · Daniel Barnard, Realtor® SL3648091
