# elscouting

Personal football scouting app built with **React (Vite)** and **Supabase**.

- Rate players 1–5 on 35 attributes (9 for goalkeepers), viewed by phase of play and by the four corners.
- Averages, trend, confidence and an A–D recommendation build up across viewings.
- Structured and narrative report drafts from the phrase bank, plus "Polish with Claude".
- Import squad lists, tournament booklets (PDF) and screenshots: Claude reads them, you check every row.
- **Works offline.** With no signal, everything is saved on the device and syncs to Supabase when you're back online.
- **Runs as a phone app:** install from the website, or build the Android/iPhone app with Capacitor (section 6).

---

## iPhone right now (no Mac needed, about 15 minutes)

This puts elscouting on your iPhone home screen as an app that opens full-screen and works offline. You don't need GitHub, a Mac or the App Store.

1. **Supabase:** do steps 2 and 3 below once (create the tables, put your URL and key in `.env`).
2. **Build the app on your computer:** in VS Code's terminal run
   ```bash
   npm install
   npm run build
   ```
   This makes a `dist` folder with your Supabase keys built in.
3. **Put it online:** go to **app.netlify.com/drop**, sign up free, and drag the **`dist`** folder onto the page. You get an address like `https://elscouting-xyz.netlify.app`. (Netlify lets you rename it under Site configuration.)
4. **Supabase:** in **Authentication → URL Configuration**, set **Site URL** to that address.
5. **On the iPhone:** open the address in **Safari**, create your account or sign in, then tap **Share** (square with arrow) → **Add to Home Screen** → **Add**.
6. Open elscouting from the home screen once while online. After that it opens and works with no signal.

**Updating later:** run `npm run build` again, open your site in Netlify → **Deploys**, and drag the new `dist` folder onto it. The app on your phone picks up the new version the next time you open it online.

**Sending reports:** on a report, tap **WhatsApp** or **Email** to send the text straight into a new message. **Share…** opens the iPhone share menu (WhatsApp, Mail, Messages, Notes and others).

## 1. Open it in VS Code

You need **Node.js 18 or newer** (nodejs.org). Then:

```bash
cd elscouting
npm install
```

## 2. Create the Supabase project

1. Go to **supabase.com** → New project.
2. **Create the tables:** open **SQL Editor → New query**, paste everything from
   `supabase/migrations/20261018000000_elscouting.sql`, and press **Run**.
   This creates 5 tables (competitions, teams, players, observations, reports) and locks each one so you only ever see your own rows.
3. **Sign-in settings:** go to **Authentication → Sign In / Providers → Email**.
   Email + password is on by default. For a personal app you can switch off **Confirm email** so you can sign in straight away. If you leave it on, click the link in the email first.
4. **Get your keys:** go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key.

## 3. Connect the app

```bash
cp .env.example .env
```

Put your two values in `.env`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Run it:

```bash
npm run dev
```

Open the address it prints (usually http://localhost:5173), create your account and start scouting.

## 4. Turn on the Claude features (import + Polish)

These run as Supabase Edge Functions, so your Anthropic API key stays on the server and is never in the browser.

1. Get an API key at **console.anthropic.com**.
2. Install the Supabase CLI (supabase.com/docs/guides/cli), then from the project folder:

```bash
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy extract-players
supabase functions deploy polish-report
```

The functions use the model `claude-sonnet-5-5` by default. To use a different one:
`supabase secrets set ANTHROPIC_MODEL=model-name` (current model names are on docs.claude.com).

Everything else in the app works without this step. Only Import from files and "Polish with Claude" need it.

## 5. Put it online

Pick one. Both are free for a personal project.

**Vercel**
1. Push the folder to a GitHub repository (the `.gitignore` already leaves out `.env` and `node_modules`).
2. On vercel.com: **Add New → Project**, import the repo. Framework: Vite (detected automatically).
3. Under **Environment Variables** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy. `vercel.json` already makes links like `/players/123` work after a refresh.

**Netlify**
1. Push to GitHub, then on netlify.com: **Add new site → Import an existing project**.
2. Build command `npm run build`, publish directory `dist` (already set in `netlify.toml`).
3. Add the same two environment variables under **Site configuration → Environment variables**, then deploy.

After the first deploy, in Supabase go to **Authentication → URL Configuration** and set **Site URL** to your new address (needed for the confirmation emails to link back correctly).

## 6. Put it on your phone

There are two ways. Both work offline and use the same Supabase data, so your phone and laptop stay in step.

### Option A: install from the website (quickest, no app store)

Open your site on the phone, sign in once while online, then:
- **iPhone (Safari):** Share → **Add to Home Screen**
- **Android (Chrome):** menu ⋮ → **Install app**

### Option B: a real phone app (Android APK / iPhone app)

The project is already set up with **Capacitor**, which wraps the same React code as a native app. The `android/` and `ios/` folders are ready, with the elscouting icon and splash screen.

**Android without Android Studio (GitHub builds it for you)**
1. Push the project to GitHub.
2. In the repo go to **Settings → Secrets and variables → Actions** and add two secrets: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as your `.env`).
3. Open the **Actions** tab → **Android APK** → **Run workflow**. After about 5 minutes, open the finished run and download **elscouting-android** (a zip with `app-debug.apk` inside).
4. Copy the APK to your phone and open it. Android asks you to allow installing from that source once.

**Android with Android Studio**
1. Install Android Studio (developer.android.com/studio).
2. Run `npm run app:android`. It builds the app and opens the project in Android Studio.
3. Plug in your phone (with USB debugging on) or start an emulator, then press ▶ Run.
   For a file to share: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.

**iPhone** (needs a Mac with Xcode)
1. Install Xcode from the Mac App Store, and CocoaPods (`sudo gem install cocoapods`).
2. Run `npm run app:ios`. It opens the project in Xcode.
3. Choose your iPhone at the top, set your Apple ID under **Signing & Capabilities → Team**, and press ▶ Run.
   A free Apple ID installs it on your own phone for 7 days at a time; a paid Apple Developer account ($99/year) removes that limit and lets you use TestFlight or the App Store.

**After you change the code:** run `npm run app:sync` (or the `app:android` / `app:ios` script) so the phone app gets the new version. To change the icon or splash screen, replace the images in `assets/` and run `npm run app:icons`.

Reports have **WhatsApp**, **Email** and **Share…** buttons in every version (website, home-screen app and phone app). In the phone app, **Share .md** and **Download backup** open the share sheet too, so you can save to Files or send them as attachments.

## Moving data from the earlier versions

On the **Data** page, **Restore from backup** accepts backup files from the claude.ai version and the offline single-file version, as well as this app. Restoring adds and updates records and never deletes.

---

## Project layout

```
src/
  main.jsx, App.jsx        entry point, sign-in, routes
  styles.css               all styling (colour tokens at the top, light + dark)
  components/              Layout (header, bottom tabs), shared UI pieces, competition form
  lib/options.js           dropdown lists: countries, seasons, age groups
  pages/                   one file per screen
  lib/
    attributes.json        the 44 attributes: phase, corner, rating guide, phrase-bank lines
    constants.js           positions, report wording, recommendation bands
    scoring.js             averages, trend, confidence, recommendation
    reports.js             structured + narrative drafts, Claude prompt
    data.jsx               offline-first data layer (device copy + sync queue + Supabase)
    claude.js              calls the Edge Functions
    backup.js              backup export/import (incl. older versions)
supabase/
  migrations/              database tables + security rules
  functions/               extract-players, polish-report (Claude)
public/                    icons, phrase bank PDF
android/, ios/             the phone apps (Capacitor); assets/ holds the icon and splash artwork
capacitor.config.json      app id (com.elscouting.app), name and colours
.github/workflows/         builds the Android APK on GitHub
```

**Change the attributes or phrase bank:** edit `src/lib/attributes.json`. Each attribute has `id` (don't change it once you have data), `name`, `phase`, `corner`, `watch`, `one`, `five`, `noun` (used in narrative reports) and `lines` for scores 5 to 1.

**Dropdown lists:** countries, seasons and age groups are in `src/lib/options.js`. Seasons update themselves each year. Every dropdown also has "Other…" for anything not listed.

**Recommendation rules:** `profile()` in `src/lib/scoring.js` (4.0+ = A, 3.5–3.9 = B, 3.0–3.4 = C, below 3.0 = D; young players with high potential move up one band).

## How sync works

Every change is saved on the device first and added to a queue. The queue is sent to Supabase whenever there's a connection: straight away, when the phone comes back online, when you reopen the app, and every 30 seconds. When online, the app also reloads your data from Supabase so your phone and laptop stay in step. If you edit the same record on two devices while both are offline, the last one to sync wins.
