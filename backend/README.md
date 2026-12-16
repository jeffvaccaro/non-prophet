# Non-Prophet Shared Leaderboard Backend

The game ships with a working local + community-seeded leaderboard out of the box.
To flip on a **live global leaderboard** across all friends & devices (free tier), pick either option below:

## Option A: Supabase (Fastest — 2 minutes, no CLI needed)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor → New Query**, paste `backend/supabase-schema.sql`, and click **Run**.
3. Copy your **Project URL** and **anon public key** from *Settings → API*.
4. In GitHub (`Settings → Secrets and variables → Actions → Variables`), add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Re-run the GitHub Pages deploy workflow (or push a commit). Done!

## Option B: Cloudflare Worker + D1 (Free tier)
1. Create a D1 database (`npx wrangler d1 create non-prophet-db`) and run the table SQL in `backend/cloudflare-worker.ts`.
2. Deploy `backend/cloudflare-worker.ts` with `npx wrangler deploy`.
3. Add `VITE_LEADERBOARD_API=https://your-worker.workers.dev` as a GitHub Actions Repository Variable and re-deploy.
