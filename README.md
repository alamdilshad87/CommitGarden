# Commit Gardens

Turn GitHub activity into an illustrated garden.

| In the garden | Comes from |
| --- | --- |
| Trees | Repositories. Height follows commits, species follows the main language |
| Flowers | Active days. Height follows that day's contributions |
| Grass tufts | Quiet days |
| Bees | Bug fixes (commits whose message mentions a fix) |
| Butterflies | Pull requests |
| Sky | The month (twelve palettes, December is a night sky) |

Every month is a shareable 1080 x 1350 poster. Every year gets a one-page **year in code** summary you can send to a recruiter or print to PDF.

The same seeded renderer draws the on-screen poster, the PNG and SVG downloads and the image uploaded to Cloudinary. A username and month always grow the same garden.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000 and try **/garden/demo** and **/year/demo**. Demo mode needs no keys at all.

## Setup guide

Everything below is optional except step 1 if you want real accounts. Do them in order, and use the **Check it worked** line after each one before moving on. Put all keys in `.env.local` (copied from `.env.example`) and **restart `npm run dev` after every change**, because Next.js only reads env files at startup.

```bash
cp .env.example .env.local
```

### 1. Real GitHub accounts

This lets `/garden/<any-username>` load real data.

1. Sign in to GitHub and open **Settings > Developer settings > Personal access tokens > Tokens (classic)**, or go straight to https://github.com/settings/tokens.
2. Choose **Generate new token > Generate new token (classic)**.
3. Give it a name such as `commit-gardens`, set an expiry (90 days is sensible), and **tick no scopes at all**. A scope-less token can only read public data, which is all this app uses.
4. Click **Generate token** and copy it now. GitHub shows it only once. It starts with `ghp_`.
5. In `.env.local`, set `GITHUB_TOKEN=ghp_yourtoken` with no quotes or spaces.
6. Restart the dev server.

**Check it worked:** open `http://localhost:3000/api/garden/octocat`. You should see JSON with `"source":"github"`. Then open `/garden/<your-username>`.

| You see | It means | Fix |
| --- | --- | --- |
| "Real GitHub accounts are not switched on yet" | `GITHUB_TOKEN` is empty or the server was not restarted | Set it and restart |
| "GitHub rejected the token" | Token is wrong, expired or revoked | Generate a new one |
| "GitHub asked us to slow down" | Rate limit hit | Wait a few minutes. Results are cached for 30 minutes per user and year |
| "No GitHub user called ..." | Typo in the username | Usernames are not case sensitive |

> Keep the token on the server only. It has no `NEXT_PUBLIC_` prefix on purpose, so it never reaches the browser.

### 2. Supabase (saves shared posters and powers `/explore`)

1. Create a free account at https://supabase.com and click **New project**. Pick a name, a database password (save it somewhere) and the region closest to your visitors. Wait about two minutes for it to finish.
2. Open **SQL Editor > New query**, paste the whole of `supabase/schema.sql`, and click **Run**. You should see "Success. No rows returned".
3. Open **Table Editor**. A table called `garden_snapshots` should now exist, with a padlock icon showing that row level security is on.
4. Open **Project Settings > API** (on newer projects this is **API Keys**) and copy three values:
   - **Project URL**, which goes in `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key (newer dashboards call it the *publishable* key), which goes in `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key (newer dashboards call it the *secret* key), which goes in `SUPABASE_SERVICE_ROLE_KEY`
5. Restart the dev server.

**Check it worked:** the table fills up in step 4 below, once Cloudinary is also set. Until then `/explore` shows sample gardens.

How the keys are used:
- The **anon** key can only read shared snapshots, because the policy in `schema.sql` allows `select` and nothing else.
- The **service role** key writes snapshots and is used only inside `/api/share`. It bypasses row level security, so **never** prefix it with `NEXT_PUBLIC_` and never commit it.

> Free Supabase projects pause after about a week of no activity. If `/explore` goes quiet, open the dashboard and click **Restore project**.

### 3. Cloudinary (hosts the PNG poster)

1. Create a free account at https://cloudinary.com.
2. Open **Dashboard** (or **Programmable Media > Dashboard**). Under **Product Environment Credentials** copy:
   - **Cloud name**, which goes in both `CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - **API Key**, which goes in `CLOUDINARY_API_KEY`
   - **API Secret** (click the eye icon), which goes in `CLOUDINARY_API_SECRET`
3. Restart the dev server.

**Check it worked:** see step 4.

Notes:
- Posters upload into a `commit-gardens/` folder, named `<username>-<year>-<month>`. Sharing the same month again replaces the image instead of making a copy.
- Cloudinary turns the SVG into a PNG when it delivers it. Its renderer does not have the poster's Bricolage Grotesque font, so the **hosted** PNG uses a plain sans-serif for the text. The **Download PNG** button in the app draws in your browser and keeps the exact font. If the font matters for the hosted version, use the download.
- If your account has "Strict transformations" turned on (Settings > Security), the `w_1080` resize in the delivery URL may be blocked. Turn it off, or allow it under "Allowed strict transformations".

### 4. Test the whole sharing flow

1. Open `/garden/<your-username>`, pick a month, and click **Share poster**.
2. You should get a link box and an **Open the hosted PNG** link.
3. Confirm each service:
   - **Cloudinary:** Media Library > folder `commit-gardens` shows your poster.
   - **Supabase:** Table Editor > `garden_snapshots` has a new row with a `poster_url`.
   - **Gallery:** `/explore` now lists your poster.

| You see | It means | Fix |
| --- | --- | --- |
| "Poster hosting is not set up on this deployment" | Cloudinary keys missing | Re-check step 3 and restart |
| "The poster image could not be uploaded, but the link still works" | Cloudinary rejected the upload | Re-check the API key and secret, and that the cloud name has no spaces |
| Poster uploads but no row appears in Supabase | The service role key is missing or wrong | Re-check step 2.4 |
| "Too many shares in a row" | More than 8 shares a minute from one address | Wait a minute |

The demo garden is never uploaded or listed, so you cannot fill the gallery with sample data by accident.

### What works without each service

| Missing | What still works |
| --- | --- |
| GitHub token | Demo garden and demo year page |
| Supabase | Everything except saving snapshots and the real `/explore` gallery |
| Cloudinary | Everything, but shared links carry no preview image and the gallery stays empty |

## Deploy to Vercel

1. Push the project to a GitHub repository. `.gitignore` already keeps `.env.local` and `node_modules` out.
2. At https://vercel.com choose **Add New > Project** and import the repository. Vercel detects Next.js on its own.
3. Before clicking Deploy, open **Environment Variables** and add every variable from your `.env.local`, plus `NEXT_PUBLIC_SITE_URL` set to your final address (for example `https://commit-gardens.vercel.app`).
4. Click **Deploy**.
5. If you change a variable later, **redeploy**. Variables are read at build and start time.

**Check it worked:** open `https://<your-app>.vercel.app/garden/demo`, then run the sharing test from step 4 above on the live site.

## How it works

```
src/lib/github.ts     GraphQL: one request returns every month. Search API counts bug-fix commits.
src/lib/demo.ts       Deterministic sample data
src/lib/species.ts    Language to plant. Add a line to teach it a new language
src/lib/garden.ts     Month data to scene layout (seeded, pure)
src/lib/svg.ts        Scene and poster as SVG strings
src/app/api/share     Rebuilds the poster server side, uploads to Cloudinary, saves to Supabase
src/app/api/og        1200 x 630 link-preview PNG for every garden and year page (no keys needed)
src/app/api/card      SVG garden for GitHub READMEs, always the latest active month
src/lib/persona.ts    The "which gardener are you" label shown on pages, previews and share text
```

`npm run poster:demo -- 2026 10` renders a poster to `scripts/out` without starting Next.js.

## Honest limits

- **Public activity only.** Private repositories show up as "private repo" if the account exposes them, with no names.
- **Bug fixes are a heuristic.** GitHub's search finds commits whose message contains "fix". If search is rate limited, that month is marked as an estimate (`~`) in the UI.
- **The 12 repo cap.** GitHub returns up to 12 repositories per month, and the garden draws the top 6 as trees.
- **The rate limiter in `/api/share` is in memory,** so it resets per server instance. Swap in Upstash or Vercel KV for real traffic.

## Ideas to extend it

- A `/compare/a/b` page that plants two gardens side by side
- Weekly gardens, or a "growing" animation across a whole year
- GitHub OAuth for private contribution counts
