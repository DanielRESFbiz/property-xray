# Property X-Ray

Point an iPhone down a Miami-Dade street and see public-record property tags (owner, year built, last sale, condo unit rosters) over each parcel.

- Open on iPhone in Safari over https, tap **Start scanning**, allow camera, location and motion.
- Data: Miami-Dade County Property Appraiser public records (ArcGIS `PaParcelView`), queried live. Nothing is stored in this repo.
- **My list** is saved to Daniel's Supabase account (status, notes, list name, last postcard date).
- **Build a farm list** (My list): every home within a radius of where you stand or of a street address, filtered by property type, years owned, company-owned and absentee owners.
- **Mail postcards** (My list): one design + hook to every owner in the current view, personalized per card from fresh county records. Skips owners marked Do not mail or Not now and anyone mailed in the last 30 days. Live mailings stop at `MAX_LIVE_PER_DAY` (default 150) per day.
- Postcards go through Lob. A `test_` key renders cards for free without mailing; swap in the `live_` key in Supabase secrets to mail for real.

RESF Real Estate · Daniel Barnard, Realtor® SL3648091
