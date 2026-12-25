import type { EndingId } from './types';
import { ENDINGS } from './content';

export type BoardCategory = 'saved' | 'booms' | 'realdeals' | 'kept' | 'lost' | 'devils' | 'crash';
export type BoardPeriod = 'weekly' | 'alltime';

export interface BoardRow {
  id: string;
  deviceId?: string;
  name: string;
  church: string;
  ending: EndingId;
  souls: number;
  soulsLost: number;
  lives: number;
  harmed: number;
  personal: number;
  years: number;
  scandals: number;
  otherSide?: boolean;
  blessed?: boolean;
  roomCode?: string;
  at: number;
  isYou?: boolean;
  /** Latest active 24h Devil Heist haunting this leaderboard entry! */
  haunt?: { by: string; pct: number; souls: number; at: number };
  /** For the live Soul Boom Clicks leaderboard. */
  boomClicks?: number;
  boomDuration?: number;
}

export interface DevilRaid {
  id: string;
  raiderDeviceId: string;
  raiderName: string;
  targetEntryId?: number;
  targetDeviceId?: string;
  targetName: string;
  targetChurch: string;
  roomCode?: string;
  soulsClaimed: number;
  claimedPct: number;
  outcome: 'devil_takeover' | 'devil_quarter' | 'devil_rebuked';
  durationSecs: number;
  at: number;
}

const DEVICE_KEY = 'non-prophet-device';
const HALL_KEY = 'non-prophet-hall';
const BOOM_LOCAL_KEY = 'non-prophet-boom-records';
const ROOM_KEY = 'non-prophet-room';
const RAID_CD_KEY = 'non-prophet-raid-cds';
const SEEN_RAIDS_KEY = 'non-prophet-seen-raids';
const RAID_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour per live leaderboard mark (anti-grief)

export function getRaidCooldownLeft(targetId: string): number {
  try {
    const map = JSON.parse(localStorage.getItem(RAID_CD_KEY) ?? '{}') as Record<string, number>;
    const exp = map[targetId] ?? 0;
    return Math.max(0, Math.ceil((exp - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

export function recordRaidCooldown(targetId: string) {
  try {
    const map = JSON.parse(localStorage.getItem(RAID_CD_KEY) ?? '{}') as Record<string, number>;
    const nowMs = Date.now();
    for (const k of Object.keys(map)) {
      if (map[k] < nowMs) delete map[k];
    }
    map[targetId] = nowMs + RAID_COOLDOWN_MS;
    localStorage.setItem(RAID_CD_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
}

export function getRoomCode(): string {
  try {
    return normalizeRoomCode(localStorage.getItem(ROOM_KEY) ?? '');
  } catch {
    return '';
  }
}

export function setRoomCode(raw: string): string {
  const code = normalizeRoomCode(raw);
  try {
    if (code) localStorage.setItem(ROOM_KEY, code);
    else localStorage.removeItem(ROOM_KEY);
  } catch {
    // ignore
  }
  return code;
}

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = 'np_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return 'np_anon';
  }
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const SUPABASE_ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
const WORKER_API = (import.meta.env.VITE_LEADERBOARD_API as string | undefined)?.replace(/\/$/, '') || '';

export const isRemoteLeaderboardConfigured = Boolean((SUPABASE_URL && SUPABASE_ANON) || WORKER_API);

const now = Date.now();
const DAY = 86_400_000;

/** Curated satirical community benchmark entries shown alongside your local runs until a live backend is connected. */
const SEED_ROWS: BoardRow[] = [
  {
    id: 'seed-1',
    name: 'Bishop Chet Vance',
    church: 'The Glory Dome',
    ending: 'televangelist',
    souls: 1_840_000,
    soulsLost: 62_400,
    lives: 42,
    harmed: 3_180,
    personal: 24_600_000,
    years: 58,
    scandals: 2,
    at: now - 1.2 * DAY,
  },
  {
    id: 'seed-2',
    name: 'Mother Evelyn Grace',
    church: 'The Well (A Church)',
    ending: 'realdeal',
    souls: 412_000,
    soulsLost: 120,
    lives: 14_820,
    harmed: 0,
    personal: 148_000,
    years: 61,
    scandals: 0,
    blessed: true,
    at: now - 2.1 * DAY,
  },
  {
    id: 'seed-3',
    name: 'Apostle Rex Thunder',
    church: 'Triumph & Thunder World Outreach',
    ending: 'fraud',
    souls: 3_920_000,
    soulsLost: 485_000,
    lives: 19,
    harmed: 9_440,
    personal: 61_200_000,
    years: 52,
    scandals: 4,
    at: now - 0.8 * DAY,
  },
  {
    id: 'seed-4',
    name: 'Sister Miriam',
    church: 'New Dawn Fellowship',
    ending: 'saint',
    souls: 98_500,
    soulsLost: 0,
    lives: 6_340,
    harmed: 0,
    personal: 12_400,
    years: 64,
    scandals: 0,
    at: now - 4.0 * DAY,
  },
  {
    id: 'seed-5',
    name: 'Dr. Sterling Pike',
    church: 'Abundance Chapel International',
    ending: 'indicted',
    souls: 615_000,
    soulsLost: 118_000,
    lives: 8,
    harmed: 2_190,
    personal: 8_950_000,
    years: 11,
    scandals: 3,
    at: now - 0.4 * DAY,
  },
  {
    id: 'seed-6',
    name: 'Rev. Dusty Carmichael',
    church: 'The Velvet Dome Experience',
    ending: 'overlord',
    souls: 2_450_000,
    soulsLost: 890_000,
    lives: 12,
    harmed: 7_820,
    personal: 38_400_000,
    years: 55,
    scandals: 2,
    otherSide: true,
    at: now - 3.3 * DAY,
  },
  {
    id: 'seed-7',
    name: 'Brother Dale Jr.',
    church: 'Overflow Church',
    ending: 'foreclosed',
    souls: 24_200,
    soulsLost: 4_100,
    lives: 95,
    harmed: 140,
    personal: 4_200,
    years: 5,
    scandals: 1,
    at: now - 1.9 * DAY,
  },
  {
    id: 'seed-8',
    name: 'Pastor Brenda Holloway',
    church: 'Harvest Victory Center',
    ending: 'mediocrity',
    souls: 184_000,
    soulsLost: 9_800,
    lives: 410,
    harmed: 62,
    personal: 295_000,
    years: 59,
    scandals: 0,
    at: now - 12 * DAY,
  },
  {
    id: 'seed-9',
    name: 'Prophetess Leona Bright',
    church: 'Blessed & Highly Favored Center',
    ending: 'takeover',
    souls: 890_000,
    soulsLost: 312_000,
    lives: 5,
    harmed: 4_110,
    personal: 14_300_000,
    years: 16,
    scandals: 2,
    at: now - 2.6 * DAY,
  },
  {
    id: 'seed-10',
    name: 'Elder Marcus Vance',
    church: 'Greater Works Global',
    ending: 'realdeal',
    souls: 740_000,
    soulsLost: 440,
    lives: 22_900,
    harmed: 0,
    personal: 210_000,
    years: 63,
    scandals: 0,
    blessed: true,
    at: now - 18 * DAY,
  },
];

const SEED_BOOM_ROWS: BoardRow[] = [
  { id: 'seed-boom-1', name: 'Apostle Rex Thunder', church: 'Triumph & Thunder World Outreach', ending: 'headliner', souls: 128_000, soulsLost: 0, lives: 0, harmed: 0, personal: 0, years: 1, scandals: 0, boomClicks: 142, boomDuration: 12, at: now - 0.6 * DAY },
  { id: 'seed-boom-2', name: 'Bishop Chet Vance', church: 'The Glory Dome', ending: 'televangelist', souls: 84_500, soulsLost: 0, lives: 0, harmed: 0, personal: 0, years: 1, scandals: 0, boomClicks: 118, boomDuration: 12, at: now - 1.4 * DAY },
  { id: 'seed-boom-3', name: 'Mother Evelyn Grace', church: 'The Well (A Church)', ending: 'realdeal', souls: 41_200, soulsLost: 0, lives: 0, harmed: 0, personal: 0, years: 1, scandals: 0, blessed: true, boomClicks: 94, boomDuration: 12, at: now - 2.2 * DAY },
  { id: 'seed-boom-4', name: 'Pastor Brenda Holloway', church: 'Harvest Victory Center', ending: 'mediocrity', souls: 19_800, soulsLost: 0, lives: 0, harmed: 0, personal: 0, years: 1, scandals: 0, boomClicks: 76, boomDuration: 12, at: now - 3.1 * DAY },
  { id: 'seed-boom-5', name: 'Brother Dale Jr.', church: 'Overflow Church', ending: 'foreclosed', souls: 6_400, soulsLost: 0, lives: 0, harmed: 0, personal: 0, years: 1, scandals: 0, boomClicks: 58, boomDuration: 12, at: now - 4.5 * DAY },
];

function loadLocalBoomRows(): BoardRow[] {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOM_LOCAL_KEY) ?? '[]') as Partial<BoardRow>[];
    const dev = getDeviceId();
    return raw.map((h, i) => ({
      id: `local-boom-${h.at ?? i}`,
      deviceId: dev,
      name: h.name ?? 'Pastor',
      church: h.church ?? 'New Dawn Fellowship',
      ending: 'headliner' as EndingId,
      souls: h.souls ?? 0,
      soulsLost: 0,
      lives: 0,
      harmed: 0,
      personal: 0,
      years: 1,
      scandals: 0,
      blessed: h.blessed,
      roomCode: h.roomCode,
      boomClicks: h.boomClicks ?? 0,
      boomDuration: h.boomDuration ?? 12,
      at: h.at ?? Date.now(),
      isYou: true,
    }));
  } catch {
    return [];
  }
}

function isLossEnding(id: EndingId): boolean {
  return Boolean(ENDINGS.find((e) => e.id === id)?.loss);
}

function loadLocalRows(): BoardRow[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HALL_KEY) ?? '[]') as Partial<BoardRow>[];
    const dev = getDeviceId();
    return raw.map((h, i) => ({
      id: `local-${h.at ?? i}`,
      deviceId: dev,
      name: h.name ?? 'Pastor',
      church: h.church ?? 'New Dawn Fellowship',
      ending: (h.ending ?? 'mediocrity') as EndingId,
      souls: h.souls ?? 0,
      soulsLost: h.soulsLost ?? 0,
      lives: h.lives ?? 0,
      harmed: h.harmed ?? 0,
      personal: h.personal ?? 0,
      years: h.years ?? 1,
      scandals: h.scandals ?? 0,
      otherSide: h.otherSide,
      blessed: h.blessed,
      at: h.at ?? Date.now(),
      isYou: true,
    }));
  } catch {
    return [];
  }
}

export function sortBoardRows(rows: BoardRow[], cat: BoardCategory, period: BoardPeriod): BoardRow[] {
  const cutoff = period === 'weekly' ? Date.now() - 7 * DAY : 0;
  let filtered = rows.filter((r) => r.at >= cutoff);
  if (cat === 'booms') {
    filtered = filtered.filter((r) => (r.boomClicks ?? 0) > 0);
    filtered.sort((a, b) => (b.boomClicks ?? 0) - (a.boomClicks ?? 0) || b.souls - a.souls);
  } else if (cat === 'crash') {
    filtered = filtered.filter((r) => isLossEnding(r.ending));
    filtered.sort((a, b) => a.years - b.years || b.scandals - a.scandals);
  } else if (cat === 'devils') {
    filtered = filtered.filter((r) => r.otherSide);
    filtered.sort((a, b) => b.soulsLost - a.soulsLost);
  } else if (cat === 'saved') {
    filtered.sort((a, b) => b.souls - a.souls);
  } else if (cat === 'lost') {
    filtered.sort((a, b) => b.soulsLost - a.soulsLost);
  } else if (cat === 'kept') {
    filtered.sort((a, b) => b.personal - a.personal);
  } else {
    // realdeals: lives changed, prioritizing non-skimmers / positive outcomes
    filtered.sort((a, b) => b.lives - a.lives || a.harmed - b.harmed);
  }
  return filtered.slice(0, 25);
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { apikey: SUPABASE_ANON, ...extra };
  // Legacy Supabase JWT keys use Authorization: Bearer; new sb_publishable_* keys use apikey only.
  if (!SUPABASE_ANON.startsWith('sb_publishable_')) h.Authorization = `Bearer ${SUPABASE_ANON}`;
  return h;
}

function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 7000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

export async function fetchLeaderboard(
  cat: BoardCategory,
  period: BoardPeriod,
  roomCode = ''
): Promise<{ rows: BoardRow[]; remote: boolean }> {
  const dev = getDeviceId();
  const room = normalizeRoomCode(roomCode);

  if (cat === 'booms') {
    const localBooms = loadLocalBoomRows().filter((r) => !room || r.roomCode === room);
    if (SUPABASE_URL && SUPABASE_ANON) {
      try {
        const filters: string[] = ['order=clicks.desc,created_at.desc', 'limit=25'];
        if (period === 'weekly') filters.push(`created_at=gte.${new Date(Date.now() - 7 * DAY).toISOString()}`);
        if (room) filters.push(`room_code=eq.${encodeURIComponent(room)}`);
        const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/boom_records?select=*&${filters.join('&')}`, {
          headers: supabaseHeaders(),
        });
        if (res.ok) {
          const data = (await res.json()) as Record<string, unknown>[];
          const rows: BoardRow[] = data.map((d) => ({
            id: `boom-${d.id}`,
            deviceId: String(d.device_id ?? ''),
            name: String(d.name ?? 'Pastor'),
            church: String(d.church ?? ''),
            ending: 'headliner' as EndingId,
            souls: Number(d.souls_gained ?? 0),
            soulsLost: 0,
            lives: 0,
            harmed: 0,
            personal: 0,
            years: 1,
            scandals: 0,
            blessed: Boolean(d.blessed),
            roomCode: d.room_code ? String(d.room_code) : undefined,
            boomClicks: Number(d.clicks ?? 0),
            boomDuration: Number(d.duration_secs ?? 12),
            at: new Date(String(d.created_at ?? Date.now())).getTime(),
            isYou: String(d.device_id ?? '') === dev,
          }));
          return { rows, remote: true };
        }
      } catch {
        // fall through to local + seed boom board
      }
    }
    return { rows: sortBoardRows(room ? localBooms : [...localBooms, ...SEED_BOOM_ROWS], 'booms', period), remote: false };
  }

  const local = loadLocalRows();

  if (SUPABASE_URL && SUPABASE_ANON) {
    try {
      const orderMap: Record<Exclude<BoardCategory, 'booms'>, string> = {
        saved: 'souls.desc',
        lost: 'souls_lost.desc',
        kept: 'personal.desc',
        realdeals: 'lives.desc',
        devils: 'souls_lost.desc',
        crash: 'years.asc',
      };
      const filters: string[] = [`order=${orderMap[cat]}`, 'limit=25'];
      if (period === 'weekly') filters.push(`created_at=gte.${new Date(Date.now() - 7 * DAY).toISOString()}`);
      if (cat === 'crash') filters.push('ending=in.(indicted,foreclosed,takeover,abandoned)');
      if (cat === 'devils') filters.push('other_side=eq.true');
      if (room) filters.push(`room_code=eq.${encodeURIComponent(room)}`);
      const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/leaderboard?select=*&${filters.join('&')}`, {
        headers: supabaseHeaders(),
      });
      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>[];
        const rows: BoardRow[] = data.map((d) => ({
          id: String(d.id),
          deviceId: String(d.device_id ?? ''),
          name: String(d.name ?? 'Pastor'),
          church: String(d.church ?? ''),
          ending: String(d.ending ?? 'mediocrity') as EndingId,
          souls: Number(d.souls ?? 0),
          soulsLost: Number(d.souls_lost ?? 0),
          lives: Number(d.lives ?? 0),
          harmed: Number(d.harmed ?? 0),
          personal: Number(d.personal ?? 0),
          years: Number(d.years ?? 1),
          scandals: Number(d.scandals ?? 0),
          otherSide: Boolean(d.other_side),
          blessed: Boolean(d.blessed),
          roomCode: d.room_code ? String(d.room_code) : undefined,
          at: new Date(String(d.created_at ?? Date.now())).getTime(),
          isYou: String(d.device_id ?? '') === dev,
        }));
        // Attach latest active 24h Haunt badges to non-devil entries in one lightweight query
        if (cat !== 'devils' && rows.length) {
          const ids = rows.map((r) => Number(r.id)).filter((n) => Number.isFinite(n) && n > 0);
          if (ids.length) {
            const haunts = await fetchActiveHaunts(ids);
            for (const row of rows) {
              const h = haunts.get(row.id);
              if (h) row.haunt = h;
            }
          }
        }
        return { rows, remote: true };
      }
    } catch {
      // fall through to local + seed board
    }
  } else if (WORKER_API) {
    try {
      const res = await fetchWithTimeout(`${WORKER_API}/scores?board=${cat}&period=${period}${room ? `&room=${encodeURIComponent(room)}` : ''}`);
      if (res.ok) {
        const data = (await res.json()) as BoardRow[];
        return { rows: data.map((r) => ({ ...r, isYou: r.deviceId === dev })), remote: true };
      }
    } catch {
      // fall through
    }
  }

  return { rows: sortBoardRows(room ? local : [...local, ...SEED_ROWS], cat, period), remote: false };
}

export async function submitScore(entry: Omit<BoardRow, 'id' | 'isYou'>): Promise<void> {
  const deviceId = getDeviceId();
  const room = normalizeRoomCode(entry.roomCode ?? getRoomCode());
  if (SUPABASE_URL && SUPABASE_ANON) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/leaderboard`, {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        }),
        body: JSON.stringify({
          device_id: deviceId,
          name: entry.name.slice(0, 48),
          church: entry.church.slice(0, 48),
          ending: entry.ending,
          souls: Math.round(entry.souls),
          souls_lost: Math.round(entry.soulsLost),
          lives: Math.round(entry.lives),
          harmed: Math.round(entry.harmed),
          personal: Math.round(entry.personal),
          years: Math.max(1, Math.round(entry.years)),
          scandals: Math.round(entry.scandals),
          other_side: Boolean(entry.otherSide),
          blessed: Boolean(entry.blessed),
          room_code: room || null,
        }),
      });
    } catch {
      // offline or blocked; local Hall of Pastors still keeps it
    }
  } else if (WORKER_API) {
    try {
      await fetch(`${WORKER_API}/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entry, deviceId }),
      });
    } catch {
      // ignore offline
    }
  }
}

async function fetchActiveHaunts(
  entryIds: number[]
): Promise<Map<string, { by: string; pct: number; souls: number; at: number }>> {
  const out = new Map<string, { by: string; pct: number; souls: number; at: number }>();
  if (!SUPABASE_URL || !SUPABASE_ANON || !entryIds.length) return out;
  try {
    const since = new Date(Date.now() - DAY).toISOString();
    const q = `target_entry_id=in.(${entryIds.join(',')})&outcome=neq.devil_rebuked&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=60`;
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/devil_raids?select=target_entry_id,raider_name,claimed_pct,souls_claimed,created_at&${q}`, {
      headers: supabaseHeaders(),
    });
    if (!res.ok) return out;
    const data = (await res.json()) as Record<string, unknown>[];
    for (const d of data) {
      const key = String(d.target_entry_id ?? '');
      if (!key || out.has(key)) continue;
      out.set(key, {
        by: String(d.raider_name ?? 'The Adversary'),
        pct: Number(d.claimed_pct ?? 0),
        souls: Number(d.souls_claimed ?? 0),
        at: new Date(String(d.created_at ?? Date.now())).getTime(),
      });
    }
  } catch {
    // non-fatal
  }
  return out;
}

export async function submitBoomRecord(rec: {
  name: string;
  church: string;
  clicks: number;
  durationSecs: number;
  soulsGained: number;
  blessed?: boolean;
  roomCode?: string;
}): Promise<void> {
  const clicks = Math.max(1, Math.min(2500, Math.round(rec.clicks)));
  const durationSecs = Math.max(1, Math.min(60, Math.round(rec.durationSecs)));
  const soulsGained = Math.max(0, Math.round(rec.soulsGained));
  const room = normalizeRoomCode(rec.roomCode ?? getRoomCode());
  const deviceId = getDeviceId();

  // Always save locally so offline players see their own Boom records right away
  try {
    const existing = loadLocalBoomRows();
    existing.unshift({
      id: `local-boom-${Date.now()}`,
      deviceId,
      name: rec.name.slice(0, 48) || 'Pastor',
      church: rec.church.slice(0, 48) || 'New Dawn Fellowship',
      ending: 'headliner',
      souls: soulsGained,
      soulsLost: 0,
      lives: 0,
      harmed: 0,
      personal: 0,
      years: 1,
      scandals: 0,
      blessed: Boolean(rec.blessed),
      roomCode: room || undefined,
      boomClicks: clicks,
      boomDuration: durationSecs,
      at: Date.now(),
      isYou: true,
    });
    existing.sort((a, b) => (b.boomClicks ?? 0) - (a.boomClicks ?? 0));
    localStorage.setItem(BOOM_LOCAL_KEY, JSON.stringify(existing.slice(0, 20)));
  } catch {
    // ignore storage errors
  }

  if (SUPABASE_URL && SUPABASE_ANON) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/boom_records`, {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        }),
        body: JSON.stringify({
          device_id: deviceId,
          name: rec.name.slice(0, 48) || 'Pastor',
          church: rec.church.slice(0, 48) || 'New Dawn Fellowship',
          clicks,
          duration_secs: durationSecs,
          souls_gained: soulsGained,
          blessed: Boolean(rec.blessed),
          room_code: room || null,
        }),
      });
    } catch {
      // ignore offline
    }
  }
}

export async function submitDevilRaid(raid: {
  raiderName: string;
  targetEntryId?: number;
  targetDeviceId?: string;
  targetName: string;
  targetChurch: string;
  soulsClaimed: number;
  claimedPct: number;
  outcome: 'devil_takeover' | 'devil_quarter' | 'devil_rebuked';
  durationSecs: number;
}): Promise<void> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return;
  try {
    const room = getRoomCode();
    await fetch(`${SUPABASE_URL}/rest/v1/devil_raids`, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      }),
      body: JSON.stringify({
        raider_device_id: getDeviceId(),
        raider_name: raid.raiderName.slice(0, 48) || 'The Adversary',
        target_entry_id: raid.targetEntryId && Number.isFinite(raid.targetEntryId) ? raid.targetEntryId : null,
        target_device_id: raid.targetDeviceId ? raid.targetDeviceId.slice(0, 64) : null,
        target_name: raid.targetName.slice(0, 48),
        target_church: raid.targetChurch.slice(0, 48),
        room_code: room || null,
        souls_claimed: Math.max(0, Math.round(raid.soulsClaimed)),
        claimed_pct: Math.max(0, Math.min(100, Math.round(raid.claimedPct))),
        outcome: raid.outcome,
        duration_secs: Math.max(1, Math.min(600, Math.round(raid.durationSecs))),
      }),
    });
  } catch {
    // ignore offline
  }
}

/** Check once on app load whether any friend haunted one of your leaderboard churches in the last 24h. */
export async function fetchUnseenIncomingRaids(): Promise<DevilRaid[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return [];
  const dev = getDeviceId();
  if (!dev || dev === 'np_anon') return [];
  try {
    const since = new Date(Date.now() - DAY).toISOString();
    const q = `target_device_id=eq.${encodeURIComponent(dev)}&raider_device_id=neq.${encodeURIComponent(dev)}&outcome=neq.devil_rebuked&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=5`;
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/devil_raids?select=*&${q}`, {
      headers: supabaseHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, unknown>[];
    let seen: string[] = [];
    try {
      seen = JSON.parse(localStorage.getItem(SEEN_RAIDS_KEY) ?? '[]') as string[];
    } catch {
      seen = [];
    }
    const seenSet = new Set(seen);
    const fresh: DevilRaid[] = [];
    for (const d of data) {
      const id = String(d.id ?? '');
      if (!id || seenSet.has(id)) continue;
      seenSet.add(id);
      fresh.push({
        id,
        raiderDeviceId: String(d.raider_device_id ?? ''),
        raiderName: String(d.raider_name ?? 'A rival'),
        targetEntryId: d.target_entry_id ? Number(d.target_entry_id) : undefined,
        targetDeviceId: d.target_device_id ? String(d.target_device_id) : undefined,
        targetName: String(d.target_name ?? ''),
        targetChurch: String(d.target_church ?? ''),
        roomCode: d.room_code ? String(d.room_code) : undefined,
        soulsClaimed: Number(d.souls_claimed ?? 0),
        claimedPct: Number(d.claimed_pct ?? 0),
        outcome: String(d.outcome ?? 'devil_quarter') as DevilRaid['outcome'],
        durationSecs: Number(d.duration_secs ?? 120),
        at: new Date(String(d.created_at ?? Date.now())).getTime(),
      });
    }
    if (fresh.length) {
      try {
        localStorage.setItem(SEEN_RAIDS_KEY, JSON.stringify([...seenSet].slice(-50)));
      } catch {
        // ignore
      }
    }
    return fresh;
  } catch {
    return [];
  }
}

/** Build a Wordle-style copyable summary card for group chats. */
export function buildShareText(entry: {
  name: string;
  church: string;
  ending: EndingId;
  souls: number;
  soulsLost: number;
  lives: number;
  harmed: number;
  personal: number;
  years: number;
  otherSide?: boolean;
  boomClicks?: number;
  boomDuration?: number;
}): string {
  const fmtN = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n)));
  const room = getRoomCode();
  if (entry.boomClicks && entry.boomClicks > 0) {
    const dur = Math.max(1, entry.boomDuration ?? 12);
    return [
      `⚡ Non-Prophet · Soul Boom Record!`,
      `${entry.name} of ${entry.church}`,
      `🔥 ${entry.boomClicks.toLocaleString()} clicks in ${dur}s (${(entry.boomClicks / dur).toFixed(1)}/s) · +${fmtN(entry.souls)} souls`,
      `Play: https://jeffvaccaro.github.io/non-prophet/${room ? `?room=${room}` : ''}`,
    ].join('\n');
  }
  const end = ENDINGS.find((e) => e.id === entry.ending);
  const title = end?.title ?? entry.ending;
  const icon = entry.otherSide ? '🔱' : end?.loss ? '🚨' : entry.ending === 'realdeal' || entry.ending === 'saint' ? '😇' : '🏛️';
  return [
    `${icon} Non-Prophet · ${entry.name} of ${entry.church}`,
    `Ending: ${title} (Year ${entry.years})${entry.otherSide ? ' [The Other Side]' : ''}`,
    `✨ ${fmtN(entry.souls)} "saved" · 💚 ${Math.round(entry.lives).toLocaleString()} lives changed · 🔥 ${Math.round(entry.harmed).toLocaleString()} harmed`,
    `💰 $${fmtN(entry.personal)} kept personally`,
    `Play: https://jeffvaccaro.github.io/non-prophet/${room ? `?room=${room}` : ''}`,
  ].join('\n');
}
