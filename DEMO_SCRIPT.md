# Demo recording script (2–3 minutes)

No screen recording could be captured in the build environment, so here is the exact flow to record manually
(Windows: `Win + G` Game Bar, or OBS). Start with `npm run dev`, open http://localhost:5173 at 1440×900.

| Time | Action | Say |
|------|--------|-----|
| 0:00 | Show the login page. Click **Fill in demo account → Log in**. | "Sweety is a blood glucose tracker: React + Express + PostgreSQL." |
| 0:15 | Dashboard: point at the **4-arc ring (2/4)**, stat cards, month chart, recent readings. | "Each arc is one of the four daily slots." |
| 0:40 | **Quick add reading** → click Save with an empty value, then type `39`. | "Validation runs on the client **and** the server with the exact required messages." |
| 1:00 | Change the slot to **Morning (fasting)** (already logged) → Save. Then pick tomorrow's date → Save. | "One reading per slot per day; no future dates." |
| 1:20 | Pick a free slot, enter `133`, Save. Dashboard now shows 3/4. | "Four-per-day is enforced in a transaction and by a DB unique constraint." |
| 1:40 | **History**: filters, pagination, **Edit** (change value, save), **Delete** → confirm dialog. | "Editing never conflicts with itself; deleting asks first." |
| 2:05 | **Reports**: change the date. Show Daily, Month-to-date (1st → selected date) and Previous month. Pick a date in 2020 for the empty state. | "All statistics are computed in PostgreSQL, scoped to the signed-in user." |
| 2:35 | Resize to a phone width (bottom navigation). Log out. | "Fully responsive. Passwords are bcrypt-hashed; the JWT lives in an HttpOnly cookie." |
