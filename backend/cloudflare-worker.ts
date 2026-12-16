/**
 * Non-Prophet Shared Leaderboard — Cloudflare Worker + D1
 *
 * D1 table schema (run once with `wrangler d1 execute non-prophet-db --file=d1-schema.sql`):
 *   CREATE TABLE IF NOT EXISTS scores (
 *     id INTEGER PRIMARY KEY AUTOINCREMENT,
 *     device_id TEXT NOT NULL,
 *     name TEXT NOT NULL,
 *     church TEXT NOT NULL,
 *     ending TEXT NOT NULL,
 *     souls INTEGER NOT NULL,
 *     souls_lost INTEGER NOT NULL,
 *     lives INTEGER NOT NULL,
 *     harmed INTEGER NOT NULL,
 *     personal INTEGER NOT NULL,
 *     years INTEGER NOT NULL,
 *     scandals INTEGER NOT NULL,
 *     other_side INTEGER NOT NULL DEFAULT 0,
 *     blessed INTEGER NOT NULL DEFAULT 0,
 *     at INTEGER NOT NULL
 *   );
 */

interface Env {
  DB: {
    prepare(query: string): {
      bind(...values: unknown[]): {
        all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
        run(): Promise<unknown>;
      };
    };
  };
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const VALID_ENDINGS = new Set([
  'realdeal', 'saint', 'fraud', 'televangelist', 'mediocrity',
  'indicted', 'foreclosed', 'takeover', 'abandoned', 'overlord', 'redeemed',
]);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);

    if (url.pathname === '/scores' && req.method === 'GET') {
      const board = url.searchParams.get('board') || 'saved';
      const period = url.searchParams.get('period') || 'weekly';
      const cutoff = period === 'weekly' ? Date.now() - 7 * 86_400_000 : 0;
      const order: Record<string, string> = {
        saved: 'souls DESC',
        lost: 'souls_lost DESC',
        kept: 'personal DESC',
        realdeals: 'lives DESC, harmed ASC',
        crash: 'years ASC, scandals DESC',
      };
      const where = board === 'crash'
        ? "at >= ? AND ending IN ('indicted','foreclosed','takeover','abandoned')"
        : 'at >= ?';
      const sql = `SELECT * FROM scores WHERE ${where} ORDER BY ${order[board] ?? order.saved} LIMIT 25`;
      const { results } = await env.DB.prepare(sql).bind(cutoff).all();
      const rows = results.map((r) => ({
        id: String(r.id),
        deviceId: r.device_id,
        name: r.name,
        church: r.church,
        ending: r.ending,
        souls: r.souls,
        soulsLost: r.souls_lost,
        lives: r.lives,
        harmed: r.harmed,
        personal: r.personal,
        years: r.years,
        scandals: r.scandals,
        otherSide: Boolean(r.other_side),
        blessed: Boolean(r.blessed),
        at: r.at,
      }));
      return new Response(JSON.stringify(rows), { headers: { ...CORS, 'Content-Type': 'application/json' } });
    }

    if (url.pathname === '/scores' && req.method === 'POST') {
      const b = (await req.json()) as Record<string, unknown>;
      const ending = String(b.ending ?? '');
      if (!VALID_ENDINGS.has(ending)) return new Response('Invalid ending', { status: 400, headers: CORS });
      await env.DB.prepare(
        `INSERT INTO scores (device_id, name, church, ending, souls, souls_lost, lives, harmed, personal, years, scandals, other_side, blessed, at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          String(b.deviceId ?? 'anon').slice(0, 64),
          String(b.name ?? 'Pastor').slice(0, 48),
          String(b.church ?? 'Church').slice(0, 48),
          ending,
          Math.max(0, Math.round(Number(b.souls ?? 0))),
          Math.max(0, Math.round(Number(b.soulsLost ?? 0))),
          Math.max(0, Math.round(Number(b.lives ?? 0))),
          Math.max(0, Math.round(Number(b.harmed ?? 0))),
          Math.max(0, Math.round(Number(b.personal ?? 0))),
          Math.max(1, Math.min(70, Math.round(Number(b.years ?? 1)))),
          Math.max(0, Math.min(50, Math.round(Number(b.scandals ?? 0)))),
          b.otherSide ? 1 : 0,
          b.blessed ? 1 : 0,
          Date.now()
        )
        .run();
      return new Response('ok', { status: 201, headers: CORS });
    }

    return new Response('Not found', { status: 404, headers: CORS });
  },
};
