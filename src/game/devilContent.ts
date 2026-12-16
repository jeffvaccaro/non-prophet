import type { BoardRow } from './leaderboard';
import type { EndingId } from './types';

export const CONTRACT_YEARS = 10;
export const CONTRACT_SECONDS = CONTRACT_YEARS * 60;

export type DevilArchetype = 'saint' | 'televangelist' | 'balanced';
export type DevilOutcome = 'devil_takeover' | 'devil_quarter' | 'devil_rebuked';

export interface DevilTarget {
  id: string;
  name: string;
  church: string;
  ending: EndingId;
  /** Original leaderboard soul pool (clamped into a fun playable range for the contract). */
  souls: number;
  personal: number;
  years: number;
  archetype: DevilArchetype;
  /** Visual sanctuary tier (0..4) shown in the backdrop. */
  tier: number;
  fromBoard: boolean;
}

export interface DevilUpgrade {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  truth: string;
  baseCost: number;
  growth: number;
  effects: {
    influencePerSec?: number;
    whisperPower?: number;
    autoWhispers?: number;
    temptPerSec?: number;
    heatPerSec?: number;
    faithDrain?: number;
    /** Fraction of target's initial soul pool siphoned per second (e.g. 0.0004 = 0.04%/s). */
    siphonPctPerSec?: number;
  };
}

export interface ExodusStrike {
  id: 'casino' | 'yoga' | 'podcast' | 'joshes';
  name: string;
  icon: string;
  desc: string;
  baseCost: number;
  costSecs: number;
  cooldown: number;
  tempt: number;
  heat: number;
  faith: number;
  /** Fraction of target's starting souls immediately claimed (amplified when Faith is low). */
  claimPct: number;
  line: string;
}

export interface DevilEnding {
  id: DevilOutcome;
  title: string;
  won: boolean;
  lines: string[];
}

export function archetypeForEnding(ending: EndingId): DevilArchetype {
  if (ending === 'saint' || ending === 'realdeal' || ending === 'redeemed') return 'saint';
  if (ending === 'televangelist' || ending === 'fraud' || ending === 'indicted' || ending === 'takeover' || ending === 'overlord') {
    return 'televangelist';
  }
  return 'balanced';
}

export function archetypeMeta(a: DevilArchetype): { label: string; icon: string; note: string } {
  if (a === 'saint') {
    return { label: 'Tough Saint', icon: '🛡️', note: 'High Faith armor · frequent Rebukes' };
  }
  if (a === 'televangelist') {
    return { label: 'Juicy Mark', icon: '🔥', note: 'Huge soul pile · cracks under Heat & Greed' };
  }
  return { label: 'Balanced Mark', icon: '⚖️', note: 'Steady resistance · vulnerable to Exodus strikes' };
}

export function targetFromBoardRow(row: BoardRow): DevilTarget {
  const archetype = archetypeForEnding(row.ending);
  const souls = Math.max(25_000, Math.round(row.souls || 100_000));
  const tier =
    row.personal >= 5_000_000 || souls >= 800_000
      ? 4
      : row.personal >= 500_000 || souls >= 250_000
        ? 3
        : souls >= 80_000
          ? 2
          : souls >= 25_000
            ? 1
            : 0;
  return {
    id: row.id,
    name: row.name,
    church: row.church,
    ending: row.ending,
    souls,
    personal: row.personal,
    years: row.years,
    archetype,
    tier,
    fromBoard: !row.id.startsWith('seed-'),
  };
}

export const FALLBACK_MARKS: DevilTarget[] = [
  {
    id: 'ai-chet',
    name: 'Bishop Chet Vance',
    church: 'The Glory Dome',
    ending: 'televangelist',
    souls: 480_000,
    personal: 18_200_000,
    years: 58,
    archetype: 'televangelist',
    tier: 3,
    fromBoard: false,
  },
  {
    id: 'ai-evelyn',
    name: 'Mother Evelyn Grace',
    church: 'The Well (A Church)',
    ending: 'realdeal',
    souls: 240_000,
    personal: 95_000,
    years: 61,
    archetype: 'saint',
    tier: 2,
    fromBoard: false,
  },
  {
    id: 'ai-rex',
    name: 'Apostle Rex Thunder',
    church: 'Triumph & Thunder World Outreach',
    ending: 'fraud',
    souls: 950_000,
    personal: 44_000_000,
    years: 52,
    archetype: 'televangelist',
    tier: 4,
    fromBoard: false,
  },
  {
    id: 'ai-brenda',
    name: 'Pastor Brenda Holloway',
    church: 'Harvest Victory Center',
    ending: 'mediocrity',
    souls: 150_000,
    personal: 240_000,
    years: 59,
    archetype: 'balanced',
    tier: 1,
    fromBoard: false,
  },
];

export const DEVIL_UPGRADES: DevilUpgrade[] = [
  {
    id: 'catalog',
    name: 'Luxury Watch Catalog',
    icon: '⌚',
    blurb: 'Leave it open to page 14 on the pastor\'s desk.',
    truth: 'The gold-bezel model is circled in red ink. Slowly feeds Greed & Heat.',
    baseCost: 15,
    growth: 1.22,
    effects: { influencePerSec: 1.2, whisperPower: 0.4, heatPerSec: 0.08, temptPerSec: 0.06 },
  },
  {
    id: 'dale',
    name: 'Brother Dale\'s Crypto Pitch',
    icon: '📉',
    blurb: 'Introduce the treasurer to a "guaranteed biblical return."',
    truth: 'Dale has a slide deck and a cousin in Belize. Drains Faith & builds Influence.',
    baseCost: 60,
    growth: 1.25,
    effects: { influencePerSec: 4, temptPerSec: 0.14, faithDrain: 0.12 },
  },
  {
    id: 'reporter',
    name: 'Investigative Reporter',
    icon: '🎥',
    blurb: 'Tip off Channel 4 about the parking-lot paving invoice.',
    truth: 'She brings a zoom lens and a notepad. Steady Heat pressure.',
    baseCost: 180,
    growth: 1.28,
    effects: { influencePerSec: 9, heatPerSec: 0.28, faithDrain: 0.18 },
  },
  {
    id: 'rival',
    name: 'Shinier Church Across the Highway',
    icon: '🎪',
    blurb: 'Free espresso, padded seats, and a 38-minute service.',
    truth: 'Siphons their back three rows straight into your ledger every second.',
    baseCost: 450,
    growth: 1.3,
    effects: { influencePerSec: 20, siphonPctPerSec: 0.00045, faithDrain: 0.22 },
  },
  {
    id: 'envelope',
    name: 'Smoky Envelope Runner',
    icon: '✉️',
    blurb: 'Unmarked cash envelopes slipped under the office door.',
    truth: 'Whispers automatically for you while you plan the next scandal.',
    baseCost: 1_100,
    growth: 1.35,
    effects: { autoWhispers: 1.5, temptPerSec: 0.22 },
  },
  {
    id: 'broker',
    name: 'Private Jet Broker',
    icon: '✈️',
    blurb: 'Offer a "zero-down ministry lease" on a gently used Gulfstream.',
    truth: 'Nothing spikes Heat and Temptation quite like a hangar invoice.',
    baseCost: 2_600,
    growth: 1.38,
    effects: { influencePerSec: 55, heatPerSec: 0.48, temptPerSec: 0.35 },
  },
  {
    id: 'assessor',
    name: 'Tax Assessor Tip',
    icon: '🚁',
    blurb: 'Mail the county a satellite photo of the "parsonage" lazy river.',
    truth: 'Helicopter flyovers do wonders for Sunday morning anxiety.',
    baseCost: 6_000,
    growth: 1.4,
    effects: { influencePerSec: 115, heatPerSec: 0.72, faithDrain: 0.4 },
  },
  {
    id: 'docuseries',
    name: 'Streaming Docuseries Producer',
    icon: '🎬',
    blurb: 'Pitch a "respectful six-part behind-the-scenes portrait."',
    truth: 'Episode four is already titled "Where Did the Roof Fund Go?"',
    baseCost: 14_000,
    growth: 1.45,
    effects: { influencePerSec: 250, heatPerSec: 0.9, temptPerSec: 0.65, siphonPctPerSec: 0.001 },
  },
];

export const EXODUS_STRIKES: ExodusStrike[] = [
  {
    id: 'casino',
    name: 'Highway Casino',
    icon: '🎰',
    desc: 'Open a glowing buffet-and-slots hall right off their exit.',
    baseCost: 45,
    costSecs: 10,
    cooldown: 38,
    tempt: 6,
    heat: 0,
    faith: -10,
    claimPct: 0.055,
    line: 'Half the men\'s breakfast skipped straight to the penny slots.',
  },
  {
    id: 'yoga',
    name: 'Sunday "Yoga"',
    icon: '🧘',
    desc: 'Launch a sunlit 10 AM "mindfulness & mimosas gathering" two blocks away.',
    baseCost: 110,
    costSecs: 16,
    cooldown: 50,
    tempt: 8,
    heat: 0,
    faith: -22,
    claimPct: 0.04,
    line: 'The 25-to-40 demographic discovered eucalyptus towels. Faith plummets.',
  },
  {
    id: 'podcast',
    name: 'Podcast Ep. 12',
    icon: '🎙️',
    desc: 'Drop the leaked-spreadsheet episode of a true-crime ministry podcast.',
    baseCost: 240,
    costSecs: 22,
    cooldown: 65,
    tempt: 5,
    heat: 18,
    faith: -10,
    claimPct: 0.06,
    line: 'Trending #3 nationwide by noon. News vans are circling the block.',
  },
  {
    id: 'joshes',
    name: 'Poach the Joshes',
    icon: '🎸',
    desc: 'Lure all four worship-band Joshes across the street with a bigger fog machine.',
    baseCost: 520,
    costSecs: 30,
    cooldown: 88,
    tempt: 18,
    heat: 8,
    faith: -16,
    claimPct: 0.1,
    line: 'Four guys named Josh walked across the median with their acoustic guitars.',
  },
];

export const DEVIL_ENDINGS: Record<DevilOutcome, DevilEnding> = {
  devil_takeover: {
    id: 'devil_takeover',
    title: 'Hostile Takeover',
    won: true,
    lines: [
      'Signed, sealed, and notarized before the benediction. The pastor hands over the keys with shaky hands and asks if the severance includes the watch.',
      'Downstairs management is thrilled. You get a corner booth, an expense account, and a framed photo of their Jumbotron on your wall.',
      'Across town, St. Peter sighs and moves another sticky note to the bottom drawer.',
    ],
  },
  devil_quarter: {
    id: 'devil_quarter',
    title: 'Solid Quarter',
    won: true,
    lines: [
      'The pastor clung to the pulpit until the contract expired, but you hollowed out a serious chunk of their flock along the way.',
      'Management gives you a polite nod and a modest bonus. "Not a full deed," the regional director says, "but the numbers look terrific on the slide deck."',
    ],
  },
  devil_rebuked: {
    id: 'devil_rebuked',
    title: 'Rebuked at the Fence',
    won: false,
    lines: [
      'Ten years of watch catalogs, crypto pitches, and fog machines — and the pastor never took the pen.',
      'Mrs. Alvarez walked out to the fence with a folding chair and offered you a cup of lukewarm Folgers. You decided it was time to try another zip code.',
      'Somewhere upstairs, St. Peter smiles without looking up from his book.',
    ],
  },
};
