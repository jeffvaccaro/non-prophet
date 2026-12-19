import type { BoardRow } from './leaderboard';
import type { EndingId } from './types';

export const CONTRACT_YEARS = 2;
export const CONTRACT_SECONDS = 120; // Punchy 2-minute timed Devil Heist!

export type DevilArchetype = 'saint' | 'televangelist' | 'balanced';
export type DevilOutcome = 'devil_takeover' | 'devil_quarter' | 'devil_rebuked';

export interface DevilTarget {
  id: string;
  /** Numeric Supabase leaderboard row ID (when targeting a live player). */
  targetEntryId?: number;
  /** Target player's device ID (so they receive a playful raid alert!). */
  targetDeviceId?: string;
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

export interface DevilDilemmaOption {
  label: string;
  result: string;
  influence?: number;
  influenceSecs?: number;
  tempt?: number;
  heat?: number;
  faith?: number;
  claimPct?: number;
}

export interface DevilDilemma {
  id: string;
  title: string;
  text: string;
  options: DevilDilemmaOption[];
}

export interface PrayerOrb {
  id: number;
  path: string;
  duration: number;
  until: number;
  heal: number;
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
  const numericId = Number(row.id);
  return {
    id: row.id,
    targetEntryId: Number.isFinite(numericId) && numericId > 0 ? numericId : undefined,
    targetDeviceId: row.deviceId,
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
    baseCost: 12,
    growth: 1.24,
    effects: { influencePerSec: 3.2, whisperPower: 0.9, heatPerSec: 0.09, temptPerSec: 0.08 },
  },
  {
    id: 'dale',
    name: 'Brother Dale\'s Crypto Pitch',
    icon: '📉',
    blurb: 'Introduce the treasurer to a "guaranteed cosmic return."',
    truth: 'Dale has a slide deck and a cousin in Belize. Drains Faith & builds Influence.',
    baseCost: 42,
    growth: 1.26,
    effects: { influencePerSec: 9.5, temptPerSec: 0.16, faithDrain: 0.32 },
  },
  {
    id: 'reporter',
    name: 'Investigative Reporter',
    icon: '🎥',
    blurb: 'Tip off Channel 4 about the parking-lot paving invoice.',
    truth: 'She brings a zoom lens and a notepad. Steady Heat pressure.',
    baseCost: 120,
    growth: 1.28,
    effects: { influencePerSec: 22, heatPerSec: 0.28, faithDrain: 0.45 },
  },
  {
    id: 'rival',
    name: 'Shinier Church Across the Highway',
    icon: '🎪',
    blurb: 'Free espresso, padded seats, and a 38-minute service.',
    truth: 'Siphons their back three rows straight into your ledger every second.',
    baseCost: 280,
    growth: 1.3,
    effects: { influencePerSec: 46, siphonPctPerSec: 0.0042, faithDrain: 0.55 },
  },
  {
    id: 'envelope',
    name: 'Smoky Envelope Runner',
    icon: '✉️',
    blurb: 'Unmarked cash envelopes slipped under the office door.',
    truth: 'Whispers automatically for you while you plan the next scandal.',
    baseCost: 620,
    growth: 1.35,
    effects: { autoWhispers: 2.4, temptPerSec: 0.24 },
  },
  {
    id: 'broker',
    name: 'Private Jet Broker',
    icon: '✈️',
    blurb: 'Offer a "zero-down ministry lease" on a gently used Gulfstream.',
    truth: 'Nothing spikes Heat and Temptation quite like a hangar invoice.',
    baseCost: 1_350,
    growth: 1.38,
    effects: { influencePerSec: 115, heatPerSec: 0.48, temptPerSec: 0.42 },
  },
  {
    id: 'assessor',
    name: 'Tax Assessor Tip',
    icon: '🚁',
    blurb: 'Mail the county a satellite photo of the "parsonage" lazy river.',
    truth: 'Helicopter flyovers do wonders for Sunday morning anxiety.',
    baseCost: 2_900,
    growth: 1.4,
    effects: { influencePerSec: 240, heatPerSec: 0.72, faithDrain: 0.9 },
  },
  {
    id: 'docuseries',
    name: 'Streaming Docuseries Producer',
    icon: '🎬',
    blurb: 'Pitch a "respectful six-part behind-the-scenes portrait."',
    truth: 'Episode four is already titled "Where Did the Roof Fund Go?"',
    baseCost: 6_200,
    growth: 1.45,
    effects: { influencePerSec: 480, heatPerSec: 1.05, temptPerSec: 0.85, siphonPctPerSec: 0.008 },
  },
];

export const EXODUS_STRIKES: ExodusStrike[] = [
  {
    id: 'casino',
    name: 'Highway Casino',
    icon: '🎰',
    desc: 'Open a glowing buffet-and-slots hall right off their exit.',
    baseCost: 30,
    costSecs: 5,
    cooldown: 16,
    tempt: 11,
    heat: 0,
    faith: -16,
    claimPct: 0.09,
    line: 'Half the men\'s breakfast skipped straight to the penny slots.',
  },
  {
    id: 'yoga',
    name: 'Sunday "Yoga"',
    icon: '🧘',
    desc: 'Launch a sunlit 10 AM "mindfulness & mimosas gathering" two blocks away.',
    baseCost: 70,
    costSecs: 7,
    cooldown: 19,
    tempt: 12,
    heat: 0,
    faith: -28,
    claimPct: 0.06,
    line: 'The 25-to-40 demographic discovered eucalyptus towels. Faith plummets.',
  },
  {
    id: 'podcast',
    name: 'Podcast Ep. 12',
    icon: '🎙️',
    desc: 'Drop the leaked-spreadsheet episode of a true-crime ministry podcast.',
    baseCost: 150,
    costSecs: 10,
    cooldown: 22,
    tempt: 8,
    heat: 24,
    faith: -14,
    claimPct: 0.09,
    line: 'Trending #3 nationwide by noon. News vans are circling the block.',
  },
  {
    id: 'joshes',
    name: 'Poach the Joshes',
    icon: '🎸',
    desc: 'Lure all four worship-band Joshes across the street with a bigger fog machine.',
    baseCost: 300,
    costSecs: 13,
    cooldown: 26,
    tempt: 22,
    heat: 14,
    faith: -20,
    claimPct: 0.14,
    line: 'Four guys named Josh walked across the median with their acoustic guitars.',
  },
];

export const DEVIL_DILEMMAS: DevilDilemma[] = [
  {
    id: 'accountant',
    title: 'The Nervous Accountant',
    text: 'Their assistant bookkeeper slides into your booth at the diner across the highway with a thumb drive and a very sweaty collar. "Just two years of receipts," he whispers.',
    options: [
      {
        label: 'Leak it straight to Channel 4',
        result: 'The 6 o\'clock broadcast opens with a spreadsheet zoom-in. Phones melt down at the church office.',
        heat: 16,
        faith: -10,
        claimPct: 0.05,
      },
      {
        label: 'Send the pastor an anonymous copy with your business card',
        result: 'Zero press, maximum paranoia. They quietly double security and start eyeing the exit.',
        tempt: 15,
        influenceSecs: 18,
      },
      {
        label: 'Buy him pie and put him on retainer',
        result: 'Now you know every invoice before the ink dries. Your Influence swells.',
        influence: 65,
        influenceSecs: 26,
        tempt: 5,
      },
    ],
  },
  {
    id: 'influencer',
    title: 'The Wellness Collab',
    text: 'A mega-popular lifestyle influencer wants to film a "Manifesting Abundance" livestream from their sanctuary lobby — complete with promo codes for $90 electrolyte crystals.',
    options: [
      {
        label: 'Broker the deal and take a silent cut',
        result: 'The livestream hits 400K views. Half the regulars cringe; the pastor starts shopping for brighter teeth.',
        tempt: 14,
        heat: 8,
        faith: -12,
        influenceSecs: 15,
      },
      {
        label: 'Tip off a snarky commentary channel first',
        result: 'The reaction video gets triple the views of the livestream. Embarrassment does the rest.',
        heat: 14,
        faith: -14,
        claimPct: 0.06,
      },
    ],
  },
  {
    id: 'zoning',
    title: 'The Zoning Commissioner',
    text: 'The county zoning chief owes you a favor from a charity golf outing in 2019. The target church\'s parking-lot expansion permit comes up for a vote Thursday.',
    options: [
      {
        label: 'Approve it — plus a VIP valet lane',
        result: 'Nothing corrupts a humble room faster than velvet ropes in the parking lot.',
        tempt: 13,
        heat: 9,
        faith: -8,
      },
      {
        label: 'Trigger a surprise six-month environmental review',
        result: 'Orange cones block half the lot every Sunday. Attendance bleeds out onto the street.',
        faith: -16,
        claimPct: 0.07,
        heat: 6,
      },
    ],
  },
  {
    id: 'slack',
    title: 'The Leaked Group Chat',
    text: 'An intern accidentally CC\'d you on 400 screenshots of the staff group chat — including a running poll on how much the pastor\'s sneakers cost.',
    options: [
      {
        label: 'Print the highlights and tuck them under windshield wipers',
        result: 'Sunday coffee hour turns into a forensic investigation. Trust evaporates.',
        faith: -20,
        heat: 10,
        claimPct: 0.06,
      },
      {
        label: 'Blackmail the lead audio guy into turning up the smoke machine',
        result: 'The sanctuary now looks like a nightclub. Nobody can see the altar, only the donation QR code.',
        tempt: 12,
        influence: 50,
        influenceSecs: 20,
      },
    ],
  },
  {
    id: 'suv_loaner',
    title: 'The 72-Hour Test Drive',
    text: 'Your friend at the luxury dealership just got a pearlescent white flagship SUV on the lot. He asks if he should drop it off at the pastor\'s driveway "strictly as a courtesy loaner."',
    options: [
      {
        label: 'Drop it off with a giant gold bow',
        result: 'They swore they\'d return it Monday. By Wednesday they were asking about lease terms.',
        tempt: 17,
        heat: 7,
      },
      {
        label: 'Park it in the pastor\'s reserved spot right as cameras arrive',
        result: 'Even though it\'s a loaner, the thumbnail looks devastating.',
        heat: 18,
        faith: -9,
      },
    ],
  },
  {
    id: 'jumbotron_pw',
    title: 'The AV Tech\'s Password',
    text: 'The sanctuary\'s AV director is fuming because his lighting budget got rerouted to the food pantry. He happens to have the master login for the lobby screens.',
    options: [
      {
        label: 'Replace the welcome slide with a flashy VIP Donor Leaderboard',
        result: 'Competitive giving shoots through the roof — and the soul of the room quietly packs its bags.',
        tempt: 15,
        faith: -14,
        influenceSecs: 16,
      },
      {
        label: 'Accidentally display the pastor\'s luxury resort receipt for 4 seconds',
        result: 'Four seconds is an eternity in the age of smartphones.',
        heat: 19,
        claimPct: 0.05,
      },
    ],
  },
  {
    id: 'brunch',
    title: 'The Corner Brunch Bistro',
    text: 'A hip sourdough-and-mimosa brunch spot is choosing between two leases: downtown, or directly across the street from your mark\'s front doors.',
    options: [
      {
        label: 'Subsidize their rent across the street — with 10 AM bottomless deals',
        result: 'Half the back row discovers brioche French toast. They never make it across the crosswalk.',
        faith: -18,
        claimPct: 0.08,
      },
      {
        label: 'Pitch the pastor on opening an in-house $14 espresso bar to compete',
        result: 'Now there\'s a line for oat-milk lattes during the quiet reflection.',
        tempt: 14,
        influence: 60,
        influenceSecs: 18,
      },
    ],
  },
  {
    id: 'memoir',
    title: 'The Ghostwriter\'s Advance',
    text: 'A major publisher wants to dangle a $400,000 advance for a leadership book titled "Humble & Unstoppable" — ghostwritten in six weeks.',
    options: [
      {
        label: 'Double the advance and insist on a giant cardboard cutout in the lobby',
        result: 'The pastor signs before reading page two. The cutout is seven feet tall and slightly glossy.',
        tempt: 16,
        heat: 9,
        faith: -10,
      },
      {
        label: 'Slip three wildly plagiarized paragraphs into chapter four',
        result: 'Literary Twitter catches it forty minutes after launch.',
        heat: 21,
        faith: -12,
        claimPct: 0.05,
      },
    ],
  },
  {
    id: 'shell_gift',
    title: 'The Restricted Mega-Gift',
    text: 'One of your shell LLCs can drop a massive donation into their collection — legally restricted to gold-leaf lobby trim and heated marble floors.',
    options: [
      {
        label: 'Send the wire transfer',
        result: 'They try to say no for twenty minutes. Then the contractor shows them the marble samples.',
        tempt: 18,
        heat: 8,
        faith: -8,
      },
      {
        label: 'Send half, and tip off the local paper to trace the LLC',
        result: 'The marble isn\'t even grouted before the headline drops.',
        heat: 17,
        tempt: 8,
        claimPct: 0.05,
      },
    ],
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
      'Across town, the Gatekeeper sighs and moves another sticky note to the bottom drawer.',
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
      'Somewhere upstairs, the Gatekeeper smiles without looking up from the book.',
    ],
  },
};
