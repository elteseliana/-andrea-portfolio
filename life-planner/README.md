# Life Planner

Eliana's personal planner: Next.js (App Router) + TypeScript + Tailwind, Supabase (database, Google sign-in, photo storage), deployed on Vercel as an installable PWA.

## Run it on your laptop

```bash
cd life-planner
cp .env.example .env.local   # then fill in the values (see Setup below)
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit tests
```

## Setup (one time)

You need three things: a **Supabase** project, a **Google Cloud** OAuth client, and a **Vercel** project.

### 1. Supabase project
1. Go to <https://supabase.com> → sign in with GitHub → **New project**. Name it `life-planner` and pick the region **Central EU (Frankfurt)**, which is closest to Israel. Save the database password somewhere safe (you won't need it day to day).
2. When it's ready, open **SQL Editor → New query**. Paste in the whole of `supabase/migrations/0001_foundation.sql` and press **Run**. You should see "Success". Then do the same with `0002_calendar.sql` (and every later numbered file, in order).
3. Open **Project Settings → API Keys** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret key → `SUPABASE_SECRET_KEY` (**never share this one**)

### 2. Google Cloud: sign-in + Calendar
1. Go to <https://console.cloud.google.com> → project picker → **New project** → name it `Life Planner`.
2. **APIs & Services → Library**: search for **Google Calendar API** and press **Enable**.
3. **Google Auth Platform → Branding** (older consoles call it "OAuth consent screen"): app name `Life Planner`, your email as support and developer contact. Audience: **External**.
4. **Data Access → Add or remove scopes**: add `.../auth/calendar.events` and `.../auth/calendar.calendarlist.readonly`. Save.
5. **Audience**: press **Publish app** to move it to "In production". *Why: in "Testing" mode Google cuts Calendar access every 7 days.* You don't need Google's verification. The first time you sign in, Google says "Google hasn't verified this app". Tap **Advanced → Go to Life Planner**. That's fine because only you use it.
6. **Clients → Create client** → *Web application*:
   - Authorised JavaScript origins: `http://localhost:3000` and later your Vercel URL
   - Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (Supabase shows the exact one in the next step)
   - Copy the **Client ID** and **Client secret** → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
7. Back in Supabase, open **Authentication → Sign In / Providers → Google**. Switch it on, paste the **same** client ID and secret, and **Save**. They must match `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, or Calendar sync can't renew access.
8. In Supabase, open **Authentication → URL Configuration**:
   - Site URL: your Vercel URL (use `http://localhost:3000` until you have one)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://YOUR-APP.vercel.app/auth/callback`

### 3. Vercel
1. <https://vercel.com> → **Add New → Project** → import `elteseliana/-andrea-portfolio`.
2. **Root Directory**: `life-planner`. Framework: Next.js (detected).
3. Add every variable from `.env.example`. Set `ALLOWED_EMAIL` to your Google address.
4. Deploy. Then add the Vercel URL in Google step 6 (origins) and Supabase step 8.

### 4. Lock the door
Sign in once on the live site. Then in Supabase go to **Authentication → Sign In / Providers** and turn off **Allow new users to sign up**. Three locks keep everyone else out:
- the `ALLOWED_EMAIL` check
- row-level security on every table
- no new sign-ups

### 5. Put it on your phone
- **iPhone**: open the site in Safari → Share → **Add to Home Screen**.
- **Android**: open it in Chrome → ⋮ → **Install app**.

## How it's built

| Where | What |
|---|---|
| `src/proxy.ts` | Refreshes your session; anyone not signed in as `ALLOWED_EMAIL` is sent to /login |
| `src/app/auth/callback` | Finishes Google sign-in, saves the Google refresh token server-side (`google_tokens`, no browser access) |
| `src/lib/db.ts` | Offline-first data layer: reads cached on the device (IndexedDB); writes show instantly and queue while offline |
| `src/lib/capture.ts` | Quick-capture date parser ("dentist Tue 4pm"). Hebrew text is kept as typed |
| `src/lib/dates.ts` | All "today" maths in Asia/Jerusalem time |
| `src/lib/google/sync.ts` | Two-way Google Calendar sync (rules below; tested in `sync.test.ts`) |
| `src/app/api/calendar/*` | Server routes that talk to Google: read events, list calendars, run the sync |
| `src/lib/shabbat.ts` | Ra'anana candle lighting / havdalah from Hebcal (only the city is sent) |
| `public/sw.js` | Service worker: app opens offline |
| `supabase/migrations` | Database schema, run in order in the SQL editor |

Privacy: health data lives only in your Supabase tables behind row-level security. The app never logs it or sends it anywhere else.

### Google Calendar safety rules
- The planner writes **only** to your main calendar. The family calendar and any extra calendars are read only.
- It changes or deletes an event **only** if Google says the planner created it for that task (a private tag on the event). Your routine, school and family events are never touched. Colours you pick for them are stored in the planner, not in Google.
- Updates carry the event's version, so an edit you just made in Google is never overwritten by an older one.
- A task is removed only when Google clearly says its event was deleted. A network error never counts as a delete.
- Each task's event id comes from the task's own id, so two devices syncing at once can't create duplicates.
