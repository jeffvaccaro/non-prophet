import type { BuildingTier, ChapterInfo, Comeback, Deeds, Dilemma, Ending, EndingId, Gossip, InboxTemplate, Item, Perk, RandomEvent, Sermon, SundayOccasion } from './types';

export const CHAPTERS: ChapterInfo[] = [
  {
    num: 1,
    title: 'The Storefront',
    nextHint: 'Reach 16 members or set out 2 Folding Chairs to unlock Outreach & Gatherings.',
    toast: '📖 Chapter I: The Storefront — Twelve folding chairs and a big dream.',
  },
  {
    num: 2,
    title: 'Word Gets Out',
    nextHint: 'Reach 28 members (or 4 Folding Chairs) to unlock Charisma, Staff & your Inbox.',
    toast: '📖 Chapter II: Word Gets Out — Outreach, Heat, and Weekly Gatherings unlocked!',
  },
  {
    num: 3,
    title: 'Finding Your Voice',
    nextHint: 'Reach 40 members or upgrade to a Chapel to unlock Spend, Board, Blessings & Swoopers.',
    toast: '📖 Chapter III: Finding Your Voice — Charisma, Staff & Training, and your Inbox unlocked!',
  },
  {
    num: 4,
    title: 'A Real Sanctuary',
    nextHint: 'Reach 120 members or Tier 2 Venue to step into The Spotlight.',
    toast: '📖 Chapter IV: A Real Sanctuary — Spend (Community & Lifestyle), Profile/Board/Blessings, and Sky Swoopers unlocked!',
  },
  {
    num: 5,
    title: 'The Spotlight',
    nextHint: 'Every system unlocked. Build your spiritual empire — or lose your soul trying.',
    toast: '📖 Chapter V: The Spotlight — A man in a very good suit just leaned on the fence. Pulpit Traps & Passing Events unlocked!',
  },
];

export const SECONDS_PER_YEAR = 60;
export const TAPS_PER_SERMON = 50;
export const SERMON_IDLE_SECONDS = 90;

/** Earned church venue tiers (0..4): each requires congregation, charisma, venue milestone, and cash to move up. */
export const BUILDING_TIERS: BuildingTier[] = [
  {
    tier: 0,
    name: 'Strip-Mall Storefront',
    icon: '🏪',
    blurb: 'Unit 4C between the dry cleaner and a vape shop.',
    cost: 0,
    minCongregation: 0,
    baseCapacity: 0,
    maxCapacity: 120,
    attractionMult: 1.0,
  },
  {
    tier: 1,
    name: 'Neighborhood Chapel',
    icon: '🏡',
    blurb: 'White clapboard, a real steeple, and nobody banging on the shared drywall.',
    cost: 3_500,
    minCongregation: 75,
    minOratory: 30,
    minOwned: ['chairs', 6],
    baseCapacity: 100,
    maxCapacity: 520,
    attractionMult: 1.15,
  },
  {
    tier: 2,
    name: 'Brick Community Church',
    icon: '🏫',
    blurb: 'Two-story brick, stained glass, and a fellowship hall that smells like coffee.',
    cost: 45_000,
    minCongregation: 350,
    minOratory: 46,
    minOwned: ['lights', 2],
    baseCapacity: 350,
    maxCapacity: 2_200,
    attractionMult: 1.32,
  },
  {
    tier: 3,
    name: 'The Megachurch',
    icon: '🏛️',
    blurb: 'Stadium seating, valet cones, and a lobby bigger than the old chapel.',
    cost: 750_000,
    minCongregation: 1_600,
    minOratory: 62,
    minOwned: ['sound', 2],
    baseCapacity: 1_500,
    maxCapacity: 9_500,
    attractionMult: 1.55,
  },
  {
    tier: 4,
    name: 'Global Campus',
    icon: '🏟️',
    blurb: 'A city block with its own highway exit and a four-story glass atrium.',
    cost: 12_000_000,
    minCongregation: 6_500,
    minOratory: 76,
    minOwned: ['sanctuary', 3],
    baseCapacity: 6_000,
    maxCapacity: Number.POSITIVE_INFINITY,
    attractionMult: 1.85,
  },
];

export const ITEMS: Item[] = [
  // ---- Generators: the idle backbone ----
  {
    id: 'flyers',
    category: 'generator',
    name: 'Door-to-Door Flyers',
    icon: '📄',
    blurb: 'Leave a card on every windshield.',
    truth: 'Three percent read them. Ninety-seven percent find them on their wiper in the rain.',
    baseCost: 25,
    growth: 1.15,
    effects: { attraction: 0.04, soulsPerTap: 1 },
  },
  {
    id: 'band',
    category: 'generator',
    unlock: { congregation: 20 },
    name: 'Praise Band',
    icon: '🥁',
    blurb: 'Lift every voice.',
    truth: "Four guys named Josh and a drummer who's 'between things.'",
    baseCost: 100,
    growth: 1.18,
    effects: { attraction: 0.08, faithRegen: 0.05 },
  },
  {
    id: 'jumbotron',
    category: 'generator',
    unlock: { owned: ['band', 3] },
    name: 'Jumbotron',
    icon: '📺',
    blurb: 'So the back row can feel the Spirit.',
    truth: 'So the back row can see you cry on cue.',
    baseCost: 600,
    growth: 1.2,
    effects: { soulsPerTap: 3, attraction: 0.25, faithRegen: 0.04 },
  },
  {
    id: 'pyro',
    category: 'generator',
    unlock: { buildingTier: 2, owned: ['lights', 2] },
    name: 'Indoor Pyrotechnics',
    icon: '🎆',
    blurb: 'Bring the thunder on the third chorus.',
    truth: 'Two CO₂ cannons, sparklers on the stage edge, and a fire marshal sitting in row one with an extinguisher.',
    baseCost: 5000,
    growth: 1.35,
    effects: { soulsPerTap: 8, attraction: 0.7, heatPerSec: 0.005 },
  },
  {
    id: 'hotline',
    category: 'generator',
    unlock: { congregation: 150 },
    name: 'Prayer Hotline',
    icon: '☎️',
    blurb: 'Someone is always there for you. $4.99/min.',
    truth: 'Operators are standing by. They are not pastors. They are not in this state.',
    baseCost: 2500,
    growth: 1.2,
    effects: { cashPerSec: 6, walletDrain: 0.0005, heatPerSec: 0.006, ledgerPerSec: -0.015, harmPerSec: 0.02 },
  },
  {
    id: 'podcast',
    category: 'generator',
    unlock: { congregation: 300 },
    name: 'Devotional Podcast',
    icon: '📻',
    blurb: 'Ten minutes of truth on your commute.',
    truth: 'Seven minutes of truth and three minutes for a mattress company.',
    baseCost: 6000,
    growth: 1.22,
    effects: { attraction: 0.8, soulsPerSec: 8, cashPerSec: 16 },
  },
  {
    id: 'book',
    category: 'generator',
    unlock: { souls: 50000 },
    name: 'Book Deal',
    icon: '📖',
    blurb: '"Your Best Life, Eventually" — now in paperback.',
    truth: 'Ghostwritten. Bulk-purchased by the church to hit the bestseller list.',
    baseCost: 12000,
    growth: 1.25,
    effects: { cashPerSec: 40, attraction: 0.5, soulsPerSec: 5 },
  },
  {
    id: 'tv',
    category: 'generator',
    unlock: { lifetimeCash: 25000 },
    name: 'TV Broadcast',
    icon: '📡',
    blurb: 'Take the message to the nations.',
    truth: 'Reach millions. Mostly at 3 AM. Mostly the lonely.',
    baseCost: 40000,
    growth: 1.25,
    effects: { capacity: 400, attraction: 3, soulsPerSec: 30, walletDrain: 0.0002 },
  },
  {
    id: 'network',
    category: 'generator',
    unlock: { lifetimeCash: 500000 },
    name: '24/7 Faith Network',
    icon: '🛰️',
    blurb: 'The Word, never off the air.',
    truth: 'Channel 412. Between an infomercial for knives and another guy doing the exact same thing.',
    baseCost: 350000,
    growth: 1.3,
    effects: { capacity: 2500, attraction: 12, soulsPerSec: 250, cashPerSec: 400, walletDrain: 0.0003 },
  },

  // ---- Staff: they do the preaching so you don't have to ----
  {
    id: 'associate',
    category: 'staff',
    unlock: { congregation: 50 },
    name: 'Associate Pastor',
    icon: '🧑‍💼',
    blurb: 'Shepherding the 8 AM service.',
    truth: "He's been 'next in line for lead' for eleven years. He preaches like it.",
    baseCost: 400,
    growth: 1.4,
    effects: { autoTaps: 0.5 },
  },
  {
    id: 'youthpastor',
    category: 'staff',
    unlock: { owned: ['associate', 3] },
    name: 'Youth Pastor',
    icon: '🎸',
    blurb: 'Reaching the next generation.',
    truth: 'Skinny jeans. Acoustic guitar. Says "authentic" forty times a sermon.',
    baseCost: 3000,
    growth: 1.4,
    effects: { autoTaps: 1.5, attraction: 0.1 },
  },
  {
    id: 'rerun',
    category: 'staff',
    unlock: { owned: ['jumbotron', 5] },
    name: 'Sermon Reruns',
    icon: '📼',
    blurb: 'Classic messages, on demand.',
    truth: 'The 2014 Spring Awakening keynote has aired 300 times. Nobody has noticed. Nobody will.',
    baseCost: 20000,
    growth: 1.45,
    effects: { autoTaps: 5 },
  },
  {
    id: 'guest',
    category: 'staff',
    unlock: { lifetimeCash: 200000 },
    name: 'Guest Evangelists',
    icon: '🎤',
    blurb: 'Anointed voices from around the world.',
    truth: 'They take 40% of the plate and 100% of the credit. The congregation loves them.',
    baseCost: 120000,
    growth: 1.5,
    effects: { autoTaps: 15, heatPerSec: 0.004 },
  },
  {
    id: 'megacrew',
    category: 'staff',
    unlock: { lifetimeCash: 2000000 },
    name: 'Campus Teaching Team',
    icon: '🎧',
    blurb: 'One vision, five services, every Sunday.',
    truth: 'They all wear the same flannel. They all say "lean in." Nobody is sure who is actually in charge.',
    baseCost: 800000,
    growth: 1.55,
    effects: { autoTaps: 40, attraction: 2 },
  },

  {
    id: 'homiletics',
    category: 'staff',
    unlock: { congregation: 30 },
    name: 'Homiletics Night Class',
    icon: '📚',
    blurb: 'Sharpen the Word.',
    truth: 'Tuesdays at the community college. Twelve pastors and a retired auctioneer. The auctioneer is the best in the class.',
    baseCost: 250,
    growth: 1.6,
    max: 5,
    effects: { oratoryPerSec: 0.002, oratoryCap: 48 },
  },
  {
    id: 'seminar',
    category: 'staff',
    unlock: { congregation: 80 },
    name: 'Airport Hotel Seminar',
    icon: '🏨',
    blurb: '"Communicate with Power!" — two-day intensive.',
    truth: 'Continental breakfast, a lanyard, and a man named Chad who teaches you to point with your thumb.',
    baseCost: 1200,
    growth: 1.65,
    max: 5,
    effects: { oratoryPerSec: 0.0035, oratoryCap: 60 },
  },
  {
    id: 'coach',
    category: 'staff',
    unlock: { congregation: 200 },
    name: 'Speech Coach',
    icon: '🎙️',
    blurb: 'Presence. Pacing. The pause.',
    truth: 'She also coaches a senator. She will not say which. You suspect you know.',
    baseCost: 4000,
    growth: 1.7,
    max: 5,
    effects: { oratoryPerSec: 0.005, oratoryCap: 72 },
  },
  {
    id: 'workshop',
    category: 'staff',
    unlock: { congregation: 600 },
    name: 'Storytelling Workshop',
    icon: '🎭',
    blurb: 'Make the parables come alive.',
    truth: 'You learn the exact pause length that makes a room quiet enough to hear a check tear.',
    baseCost: 12000,
    growth: 1.75,
    max: 4,
    effects: { oratoryPerSec: 0.007, oratoryCap: 82, faithRegen: 0.04 },
  },
  {
    id: 'prompter',
    category: 'staff',
    unlock: { owned: ['tv', 1] },
    name: 'Teleprompter',
    icon: '🖥️',
    blurb: 'Never lose the thread.',
    truth: 'The sermons are now written by a team of four. You read them beautifully. You stop remembering them by Tuesday.',
    baseCost: 30000,
    growth: 1.8,
    max: 3,
    effects: { oratoryPerSec: 0.01, oratoryCap: 88, ledgerPerSec: -0.005 },
  },
  {
    id: 'writers',
    category: 'staff',
    unlock: { lifetimeCash: 1000000 },
    name: 'Sermon Writing Room',
    icon: '✍️',
    blurb: 'A dedicated team of theological researchers.',
    truth: 'Three seminary grads and an ex-late-night writer. They argue about whether Jonah is funnier in Act Two.',
    baseCost: 180000,
    growth: 1.9,
    max: 3,
    effects: { oratoryPerSec: 0.014, oratoryCap: 94, ledgerPerSec: -0.02, heatPerSec: 0.008 },
  },

  // ---- Ministry: costs money, does good, slows growth ----
  {
    id: 'soup',
    category: 'ministry',
    name: 'Soup Kitchen',
    icon: '🍲',
    blurb: 'Feed the hungry.',
    truth: 'Feeds the hungry. That is the whole thing. Costs money forever.',
    baseCost: 200,
    growth: 1.5,
    effects: { upkeep: 0.6, ledgerPerSec: 0.02, attraction: 0.03, heatPerSec: -0.01, livesPerSec: 0.03 },
    onBuy: { ledger: 10, heat: -5 },
  },
  {
    id: 'shelter',
    category: 'ministry',
    unlock: { owned: ['soup', 2] },
    name: 'Shelter Beds',
    icon: '🛏️',
    blurb: 'A warm place to sleep.',
    truth: 'People will sleep here. Some of them will not tithe. Ever.',
    baseCost: 1500,
    growth: 1.5,
    effects: { upkeep: 4, ledgerPerSec: 0.05, attraction: 0.05, heatPerSec: -0.02, livesPerSec: 0.08 },
    onBuy: { ledger: 25, heat: -8 },
  },
  {
    id: 'counsel',
    category: 'ministry',
    unlock: { congregation: 300 },
    name: 'Counseling Center',
    icon: '🛋️',
    blurb: 'Healing for the whole person.',
    truth: 'Licensed therapists. Sliding scale. Zero return on investment.',
    baseCost: 8000,
    growth: 1.5,
    effects: { upkeep: 15, ledgerPerSec: 0.12, faithRegen: 0.15, heatPerSec: -0.03, livesPerSec: 0.15 },
    onBuy: { ledger: 50, heat: -10 },
  },

  {
    id: 'pantry',
    category: 'ministry',
    unlock: { owned: ['soup', 1] },
    name: 'Food Pantry',
    icon: '🥫',
    blurb: 'Groceries for families in a tight month.',
    truth: 'Canned goods, diapers, no questions. The line forms before you open.',
    baseCost: 600,
    growth: 1.5,
    effects: { upkeep: 1.5, ledgerPerSec: 0.03, attraction: 0.04, heatPerSec: -0.01, livesPerSec: 0.05 },
    onBuy: { ledger: 15, heat: -5 },
  },
  {
    id: 'recovery',
    category: 'ministry',
    unlock: { congregation: 120 },
    name: 'Recovery Group',
    icon: '🫂',
    blurb: 'Tuesdays and Thursdays. Coffee\'s on.',
    truth: 'Folding chairs in a circle. Nobody tithes. Everybody comes back.',
    baseCost: 2500,
    growth: 1.5,
    effects: { upkeep: 5, ledgerPerSec: 0.07, faithRegen: 0.08, heatPerSec: -0.02, livesPerSec: 0.1 },
    onBuy: { ledger: 30, heat: -8 },
  },
  {
    id: 'childcare',
    category: 'ministry',
    unlock: { congregation: 250 },
    name: 'Free Childcare',
    icon: '🧸',
    blurb: 'So parents can work, rest, or just breathe.',
    truth: 'Single moms. Night-shift dads. The waitlist is a month long and you refuse to shorten it with a fee.',
    baseCost: 6000,
    growth: 1.5,
    effects: { upkeep: 10, ledgerPerSec: 0.1, attraction: 0.15, heatPerSec: -0.02, livesPerSec: 0.12 },
    onBuy: { ledger: 40, heat: -8 },
  },
  {
    id: 'clinic',
    category: 'ministry',
    unlock: { lifetimeCash: 150000 },
    name: 'Free Clinic',
    icon: '🩺',
    blurb: 'Healing for the whole person. Literally, this time.',
    truth: 'Two nurses, a volunteer doctor, and a pharmacy budget that makes the treasurer weep.',
    baseCost: 40000,
    growth: 1.6,
    effects: { upkeep: 60, ledgerPerSec: 0.5, attraction: 0.3, heatPerSec: -0.05, livesPerSec: 0.4 },
    onBuy: { ledger: 120, heat: -20 },
  },
  {
    id: 'scholarship',
    category: 'ministry',
    unlock: { lifetimeCash: 500000 },
    name: 'Scholarship Fund',
    icon: '🎓',
    blurb: 'First in their family to go.',
    truth: 'Every graduate sends a photo. The wall in the office is running out of room.',
    baseCost: 150000,
    growth: 1.7,
    effects: { upkeep: 150, ledgerPerSec: 1.2, heatPerSec: -0.08, livesPerSec: 0.3 },
    onBuy: { ledger: 250, heat: -30 },
  },
  {
    id: 'hospital',
    category: 'ministry',
    unlock: { lifetimeCash: 2500000 },
    name: 'Community Health Wing',
    icon: '🏥',
    blurb: 'No bill. No insurance card. Just care.',
    truth: 'You bought out $12 million in local medical debt for pennies on the dollar and burned the letters in the parking lot.',
    baseCost: 600000,
    growth: 1.7,
    effects: { upkeep: 400, ledgerPerSec: 3, heatPerSec: -0.12, livesPerSec: 1 },
    onBuy: { ledger: 400, heat: -35 },
  },

  // ---- Church: physical space and production. Morally inert. ----
  {
    id: 'chairs',
    category: 'church',
    name: 'Folding Chairs',
    icon: '🪑',
    blurb: 'Room for more of the flock.',
    truth: "They're from Costco. The tithes are not.",
    baseCost: 15,
    growth: 1.12,
    max: 10,
    effects: { capacity: 10 },
  },
  {
    id: 'pews',
    category: 'church',
    unlock: { buildingTier: 1 },
    name: 'Pews',
    icon: '🪵',
    blurb: 'Proper seating for a proper congregation.',
    truth: 'Chairs, but holier.',
    baseCost: 300,
    growth: 1.25,
    effects: { capacity: 40 },
  },
  {
    id: 'coffee',
    category: 'church',
    unlock: { buildingTier: 1, congregation: 75 },
    name: 'Lobby Coffee Bar',
    icon: '☕',
    blurb: 'Fellowship begins in the foyer.',
    truth: '"Awake & Anointed." The espresso machine cost more than the youth van. Nobody goes back to Folgers.',
    baseCost: 750,
    growth: 1.35,
    effects: { faithRegen: 0.06, attraction: 0.18 },
  },
  {
    id: 'lights',
    category: 'church',
    unlock: { buildingTier: 1, owned: ['pews', 2] },
    name: 'Stage Lighting',
    icon: '💡',
    blurb: 'Let there be light.',
    truth: 'Purple. Lots of purple. Haze machine sold separately.',
    baseCost: 1200,
    growth: 1.4,
    effects: { faithRegen: 0.08, soulsPerTap: 2 },
  },
  {
    id: 'sound',
    category: 'church',
    unlock: { buildingTier: 2, owned: ['lights', 2] },
    name: 'Concert Sound System',
    icon: '🔊',
    blurb: 'Hear every word, feel every chord.',
    truth: 'The subwoofers are rated for an aircraft hangar. Mrs. Alvarez brings earplugs and still sits in row two.',
    baseCost: 3200,
    growth: 1.4,
    effects: { soulsPerTap: 5, faithRegen: 0.09 },
  },
  {
    id: 'parking',
    category: 'church',
    unlock: { buildingTier: 2, congregation: 200 },
    name: 'Parking Lot',
    icon: '🅿️',
    blurb: 'Make it easy to come home.',
    truth: 'The single most effective evangelism tool ever devised.',
    baseCost: 5000,
    growth: 1.4,
    effects: { attraction: 0.6 },
  },
  {
    id: 'bookstore',
    category: 'church',
    unlock: { buildingTier: 2, congregation: 450 },
    name: 'Campus Bookstore',
    icon: '🛍️',
    blurb: 'Resources for the walk.',
    truth: 'Mugs, hoodies, study guides, and your own book stacked in a pyramid by the exit.',
    baseCost: 14000,
    growth: 1.4,
    effects: { attraction: 0.9, soulsPerTap: 10 },
  },
  {
    id: 'sanctuary',
    category: 'church',
    unlock: { buildingTier: 3, congregation: 800 },
    name: 'Sanctuary Expansion',
    icon: '🏛️',
    blurb: 'Build His house bigger.',
    truth: 'Build your house bigger.',
    baseCost: 40000,
    growth: 1.4,
    effects: { capacity: 500, faithRegen: 0.1 },
  },
  {
    id: 'satellite',
    category: 'church',
    unlock: { buildingTier: 3, owned: ['tv', 1] },
    name: 'Satellite Campus',
    icon: '🏢',
    blurb: 'One church, two towns.',
    truth: 'A rented high-school gym forty miles away with a 30-foot screen of your face. The ushers have walkie-talkies.',
    baseCost: 180000,
    growth: 1.45,
    effects: { capacity: 1200, attraction: 4, soulsPerTap: 15 },
  },
  {
    id: 'dome',
    category: 'church',
    unlock: { buildingTier: 4 },
    name: 'Worship Arena',
    icon: '🏟️',
    blurb: 'A beacon on the interstate.',
    truth: 'It used to be a minor-league hockey arena. The Zamboni entrance is where the choir comes out.',
    baseCost: 1500000,
    growth: 1.5,
    effects: { capacity: 5000, faithRegen: 0.2, soulsPerTap: 40 },
  },

  // ---- Pastoral: vanity. Big multipliers. Big heat. ----
  {
    id: 'watch',
    category: 'pastoral',
    unlock: { lifetimeCash: 5000 },
    name: 'Ministry Watch',
    icon: '⌚',
    blurb: 'A gift from a grateful donor.',
    truth: 'Donors give more to a pastor who looks blessed. This is true and it is awful.',
    baseCost: 2000,
    growth: 2,
    max: 5,
    effects: { incomeMult: 1.12 },
    onBuy: { heat: 8, ledger: -5 },
  },
  {
    id: 'parsonage',
    category: 'pastoral',
    unlock: { lifetimeCash: 50000 },
    name: 'Parsonage',
    icon: '🏡',
    blurb: 'A modest home for the pastor and family.',
    truth: '12 bedrooms. Tax-exempt. The "chapel" is a home theater.',
    baseCost: 25000,
    growth: 2.5,
    max: 3,
    effects: { incomeMult: 1.22, upkeep: 6 },
    onBuy: { heat: 15, ledger: -15 },
  },
  {
    id: 'suvs',
    category: 'pastoral',
    unlock: { lifetimeCash: 150000 },
    name: 'Ministry Fleet',
    icon: '🚙',
    blurb: 'Reliable transport for regional outreach.',
    truth: 'Three matte-black Escalades with vanity plates "TITHED 1" through "TITHED 3". The outreach is mostly the airport steakhouse.',
    baseCost: 70000,
    growth: 2.8,
    max: 3,
    effects: { incomeMult: 1.25, upkeep: 18, heatPerSec: 0.03, ledgerPerSec: -0.02 },
    onBuy: { heat: 18, ledger: -18 },
  },
  {
    id: 'jet',
    category: 'pastoral',
    unlock: { lifetimeCash: 300000 },
    name: 'Ministry Aircraft',
    icon: '✈️',
    blurb: 'Global outreach demands global reach.',
    truth: "For 'outreach.' The outreach is in Cabo.",
    baseCost: 150000,
    growth: 3,
    max: 3,
    effects: { incomeMult: 1.35, upkeep: 50, heatPerSec: 0.08, ledgerPerSec: -0.05 },
    onBuy: { heat: 25, ledger: -25 },
  },
  {
    id: 'yacht',
    category: 'pastoral',
    unlock: { lifetimeCash: 1500000 },
    name: 'Floating Chapel',
    icon: '🛥️',
    blurb: 'Ministry on the water.',
    truth: 'A 78-foot yacht named "The Write-Off" with a waterslide off the top deck. The waterslide is not consecrated.',
    baseCost: 900000,
    growth: 3.5,
    max: 2,
    effects: { incomeMult: 1.5, upkeep: 220, heatPerSec: 0.15, ledgerPerSec: -0.1 },
    onBuy: { heat: 35, ledger: -40 },
  },
];

export const SERMONS: Sermon[] = [
  // ---- the grift ----
  { id: 'prosperity', tone: 'grift', title: 'The Prosperity Doctrine', text: 'Law of Overflow, §4', line: '"God wants you rich. He just needs you to prove you believe it. With your wallet."', delta: { cashSeconds: 40, wallet: -0.08, ledger: -5, harmedPct: 0.004 } },
  { id: 'seed', tone: 'grift', title: 'Seed Faith', text: 'The Multiplier Principle', line: '"Plant a $1,000 seed tonight and God WILL return it tenfold. He told me. Just now."', delta: { cashSeconds: 120, wallet: -0.2, heat: 12, ledger: -12, harmedPct: 0.02 } },
  { id: 'firstfruits', tone: 'grift', title: 'First Fruits', text: 'First-Share Doctrine', line: '"Your January paycheck belongs to God. All of it. I\'ll hold it for Him."', delta: { cashSeconds: 90, wallet: -0.15, heat: 6, ledger: -8, harmedPct: 0.01 } },
  { id: 'vow', tone: 'grift', title: 'The Vow', text: 'The Pledge Card, Ch. 2', line: '"Write a number on the card. Not what you can give. What you\'re believing for. Now sign it."', delta: { cashSeconds: 60, wallet: -0.1, faith: 5, ledger: -6, harmedPct: 0.006 } },
  { id: 'enemy', tone: 'grift', title: 'The Enemy Is Among Us', text: 'Inner Circle Memo', line: '"Someone in this room has been talking to a reporter. God knows who. So do I."', delta: { faith: 12, heat: -8, ledger: -10, congregationPct: -0.02 } },
  { id: 'buildingfund', tone: 'grift', title: 'The Building Fund', text: 'Capital Campaign Primer', line: '"The architect has drawn something extraordinary. God has drawn the invoice."', delta: { cashSeconds: 85, wallet: -0.12, heat: 5, ledger: -6, harmedPct: 0.006 } },
  { id: 'anointedoil', tone: 'grift', title: 'Miracle Spring Water', text: 'Wellness & Miracles Catalog', line: '"Yours for a love gift of $49.99. Shipping is a separate love gift."', delta: { cashSeconds: 100, wallet: -0.14, heat: 10, ledger: -10, harmedPct: 0.01 } },
  { id: 'aircrafttool', tone: 'grift', title: 'A Tool for the Harvest', text: 'The Altitude Manifesto', line: '"Commercial airlines are full of demons. And middle seats. Mostly middle seats."', delta: { cashSeconds: 130, heat: 14, ledger: -12, temptation: 3, harmedPct: 0.008 }, requires: { owned: 'jet' } },
  { id: 'legacygiving', tone: 'grift', title: 'Your Eternal Estate', text: 'Legacy Planning Brochure', line: '"Your children will only argue over the house. Leave it somewhere it won\'t be argued over."', delta: { cashSeconds: 140, wallet: -0.18, heat: 9, ledger: -14, harmedPct: 0.012 }, requires: { congregationMin: 150 } },
  { id: 'speakabundance', tone: 'grift', title: 'Speak It Into Existence', text: 'Manifestation 101', line: '"Stop saying you can\'t afford it. Say you\'re believing for it. Then swipe the card."', delta: { cashSeconds: 70, faith: 8, wallet: -0.1, ledger: -7, harmedPct: 0.007 } },
  { id: 'energydrink', tone: 'grift', title: 'Living Water™ (Citrus Blast)', text: 'Proprietary Blend, §7', line: 'You unveil a church-branded sparkling energy drink with 280 mg of caffeine and "prophetic electrolytes." Available by the case in the lobby.', delta: { cashSeconds: 110, wallet: -0.13, heat: 9, ledger: -11, harmedPct: 0.008 } },
  { id: 'vippass', tone: 'grift', title: 'Front-Row Anointing', text: 'VIP Tier Handbook (Edited)', line: 'A velvet rope now separates "Platinum Partners" from general admission. Platinum gets padded chairs and first crack at the buffet.', delta: { cashSeconds: 135, wallet: -0.15, heat: 12, ledger: -14, congregationPct: -0.02, harmedPct: 0.009 }, requires: { congregationMin: 100 } },

  // ---- fear ----
  { id: 'hellfire', tone: 'fear', title: 'Hellfire', text: 'The Reckoning Warning', line: '"I\'m not saying your neighbor is going to Hell. I\'m saying look at his lawn."', delta: { faith: 25, heat: 3, ledger: -1 } },
  { id: 'endtimes', tone: 'fear', title: 'The End Is Near', text: 'Signs of the Times', line: '"The signs are everywhere. Gas prices. The weather. That new building downtown. Be ready. Be generous."', delta: { faith: 18, cashSeconds: 30, wallet: -0.04, ledger: -4 } },
  { id: 'persecution', tone: 'fear', title: 'They Hate Us', text: 'Us vs. Everybody', line: '"The world is against this church. The paper. The IRS. The HOA. Stand with me."', delta: { faith: 20, heat: -5, loyaltyYears: 1, ledger: -3 } },
  { id: 'purity', tone: 'fear', title: 'Purity', text: 'The Conduct Code', line: '"I will not name names. I will describe them in detail."', delta: { faith: 15, congregationPct: -0.03, ledger: -6 } },
  { id: 'warfare', tone: 'fear', title: 'Spiritual Warfare', text: 'Invisible Forces, Vol. 2', line: '"That flat tire on Tuesday? Not a nail. That weird email from HR? Not HR."', delta: { faith: 22, heat: 2, temptation: 2, ledger: -3 } },
  { id: 'narrowgate', tone: 'fear', title: 'The Narrow Gate', text: 'The Narrow Path', line: '"Look to your left. Look to your right. Statistically, only one of you is making it."', delta: { faith: 20, congregationPct: -0.02, souls: 350, ledger: -4 } },
  { id: 'backsliders', tone: 'fear', title: 'The Empty Chairs', text: 'Attendance Audit', line: '"I notice who isn\'t here today. More importantly, He notices."', delta: { faith: 18, loyaltyYears: 1, ledger: -5 }, requires: { faithMax: 55 } },
  { id: 'thearticle', tone: 'fear', title: 'A Word About the Article', text: 'Crisis Response, Ch. 1', line: '"You may have seen a piece in the paper this week. That is the sound of the enemy panicking."', delta: { faith: 16, heat: -10, loyaltyYears: 1, ledger: -8 }, requires: { heatMin: 30 } },
  { id: 'culture', tone: 'fear', title: 'Out There', text: 'The World Outside', line: '"Everything outside this parking lot is trying to ruin your kids. Especially the podcasts. Not mine."', delta: { faith: 19, cashSeconds: 25, heat: 5, ledger: -5 } },

  // ---- the show ----
  { id: 'miracle', tone: 'show', title: 'Expect a Miracle', text: 'Expectation Seminar', line: '"Somebody in this room is about to be healed. I feel it. Camera three, be ready."', delta: { faith: 15, souls: 300, cashSeconds: 25, heat: 4, ledger: -4 } },
  { id: 'testimony', tone: 'show', title: 'A Testimony', text: 'Spotlight Segment', line: 'A man you met twenty minutes ago describes how this church saved his marriage. It is very moving. It is also his third church this month.', delta: { faith: 12, souls: 200, ledger: -2 } },
  { id: 'vision', tone: 'show', title: 'The Vision', text: 'The Master Plan', line: '"God showed me a building. Forty thousand seats. A food court. He was very specific about the food court."', delta: { faith: 10, cashSeconds: 50, ledger: -3 } },
  { id: 'altarcall', tone: 'show', title: 'Altar Call', text: 'The Closing Pitch', line: 'The band plays the same four chords for eleven minutes. People come forward. You count them out loud.', delta: { souls: 600, faith: 8 } },
  { id: 'prophecy', tone: 'show', title: 'A Word for Someone Here', text: 'Audience Reading', line: '"Someone in this room has a back problem. And a cousin named Dave. Stand up. Receive it."', delta: { faith: 14, souls: 500, cashSeconds: 30, heat: 4, ledger: -3 } },
  { id: 'banquet', tone: 'show', title: 'The Breakthrough Series', text: 'Season Premiere', line: 'Fog rolls off the stage. A countdown clock hits zero. The sermon has a trailer and a hashtag.', delta: { faith: 12, souls: 750, congregation: 10, cashSeconds: 35, heat: 3, ledger: -2 }, requires: { owned: 'jumbotron' } },
  { id: 'livestream', tone: 'show', title: 'Hello to Everyone Watching', text: 'Global Broadcast', line: 'You speak directly into camera two for forty minutes. The people in the actual room watch you on the screen.', delta: { souls: 1200, cashSeconds: 45, faith: 6, ledger: -3 }, requires: { owned: 'tv' } },
  { id: 'celebrity', tone: 'show', title: 'A Very Special Guest', text: 'Celebrity Endorsement', line: 'A retired backup quarterback tells a story about faith and a brand of protein powder. Standing ovation.', delta: { congregation: 14, souls: 800, cashSeconds: 40, heat: 4, ledger: -2 }, requires: { congregationMin: 120 } },
  { id: 'worshipnight', tone: 'show', title: 'Encore Sunday', text: 'Acoustic Special', line: 'You skip the sermon entirely and let the Joshes play for fifty minutes. Attendance spikes next week.', delta: { faith: 16, congregation: 8, souls: 450 }, requires: { owned: 'band' } },
  { id: 'zipline', tone: 'show', title: 'The Rafters Entrance', text: 'Stage Direction, p. 3', line: 'You descend from the catwalk in a white velvet jacket and a climbing harness. The pulley jams twelve feet above the choir. You finish all three points spinning slowly.', delta: { faith: 15, souls: 950, cashSeconds: 45, heat: 8, ledger: -4 }, requires: { congregationMin: 150 } },
  { id: 'monstertruck', tone: 'show', title: 'Crushing Doubt (Literally)', text: 'Visual Metaphor', line: 'A borrowed monster truck flattens a 1998 Honda Civic spray-painted "ANXIETY" in the parking lot. The altar call smells like burnt clutch.', delta: { faith: 18, souls: 1100, congregation: 16, cashSeconds: 50, heat: 7, ledger: -4 }, requires: { owned: 'parking' } },
  { id: 'hologram', tone: 'show', title: 'The Duet', text: 'A/V Production Notes', line: 'The tech booth projects a twelve-foot hologram of you from 2004 so you can harmonize with your younger self. The younger you has way more hair.', delta: { faith: 13, souls: 1400, cashSeconds: 60, heat: 6, ledger: -5 }, requires: { owned: 'jumbotron' } },
  { id: 'sneakers', tone: 'show', title: 'Walk in Favor', text: 'Dressed for Abundance', line: 'You spend twenty minutes explaining why Heaven specifically wanted you in $3,800 limited-edition high-tops. Camera two zooms in on the soles.', delta: { faith: 10, souls: 700, cashSeconds: 65, heat: 10, ledger: -9 } },

  // ---- the real thing ----
  { id: 'neighbor', tone: 'sincere', title: 'Love Thy Neighbor', text: 'The Golden Rule', line: '"This week, skip the plate. Give it to someone who needs it."', delta: { faith: 15, cashSeconds: -15, ledger: 6 } },
  { id: 'comfort', tone: 'sincere', title: 'Sit With Them', text: 'The Quiet Hour', line: '"I don\'t have a verse for this one. I\'m just going to sit here with you for a while."', delta: { faith: 8, ledger: 5, loyaltyYears: 1 } },
  { id: 'doubt', tone: 'sincere', title: 'Honest Doubt', text: 'Unscripted', line: '"I don\'t know. I\'ve never known. I think maybe that\'s the point."', delta: { faith: -10, ledger: 8, loyaltyYears: 2 } },
  { id: 'forgive', tone: 'sincere', title: 'Seventy Times Seven', text: 'The Forgiveness Rule', line: '"Somebody here needs to make a phone call this week. You know who you are. So does the person you need to call."', delta: { faith: 10, heat: -4, ledger: 6 } },
  { id: 'widowsmite', tone: 'sincere', title: "The Widow's Mite", text: 'Enough Is Enough', line: '"If you gave until it hurt this month — stop. That\'s not what this is. Keep your rent."', delta: { wallet: 0.1, cashSeconds: -20, faith: 10, ledger: 8, lives: 3 } },
  { id: 'sabbath', tone: 'sincere', title: 'Rest', text: 'Day of Rest', line: '"Go home. Take a nap. That\'s the sermon. That\'s the whole sermon."', delta: { faith: 6, congregation: 3, ledger: 3 } },
  { id: 'camel', tone: 'sincere', title: 'The Camel and the Needle', text: 'The Hard Truth', line: 'You preach it straight. The donors in the front row shift in their seats. You do not look away from them.', delta: { faith: 8, cashSeconds: -30, heat: -6, ledger: 12 } },
  { id: 'samaritan', tone: 'sincere', title: 'Who Is My Neighbor?', text: 'Across the Street', line: 'You name the shelter across town. You name the people sleeping under the overpass. Nobody claps. Everyone listens.', delta: { faith: 10, cashSeconds: -15, ledger: 10, lives: 4 } },
  { id: 'prodigal', tone: 'sincere', title: 'The Porch Light', text: 'Open Door Policy', line: '"Whatever you did, whoever told you not to come back — they were wrong. There is a chair for you."', delta: { faith: 12, congregation: 6, ledger: 8, lives: 2 } },
  { id: 'moneychangers', tone: 'sincere', title: 'The Tables in the Courtyard', text: 'Housekeeping', line: 'You talk about what happens when a house of prayer turns into a business. The bookstore closes early.', delta: { faith: 9, cashSeconds: -25, heat: -8, ledger: 14 } },
  { id: 'jobsfriends', tone: 'sincere', title: 'Bad Advice for Good People', text: 'No Easy Answers', line: '"Sometimes things fall apart and it isn\'t a lesson. Stop telling grieving people it\'s part of a plan."', delta: { faith: 7, ledger: 9, loyaltyYears: 2, lives: 3 } },
  { id: 'salt', tone: 'sincere', title: 'Small Things', text: 'Quiet Work', line: '"Nobody is going to write a book about driving your neighbor to chemo. Do it anyway."', delta: { faith: 10, ledger: 8, lives: 5 } },

  // ---- wildcards ----
  { id: 'rambling', tone: 'wild', title: 'The One About the Boat', text: 'Off the Notes', line: 'You lose the thread around minute twelve. You find a different thread. It\'s about your father. Nobody is sure how it ended, but three people are crying.', delta: { faith: 5, souls: 100, congregation: 2 } },
  { id: 'guestpreach', tone: 'wild', title: 'Hand It Off', text: 'Passing the Mic', line: 'You give the pulpit to a volunteer. She\'s nervous. She\'s better than you. People notice both.', delta: { faith: 12, ledger: 4, congregation: 4 } },
  { id: 'politics', tone: 'wild', title: 'The Election Sermon', text: 'Tax-Exempt Tightrope', line: '"I\'m not allowed to tell you who to vote for. But I can tell you who God would vote for. It rhymes with—"', delta: { faith: 15, cashSeconds: 60, heat: 15, congregationPct: -0.04, ledger: -8 } },
  { id: 'qa', tone: 'wild', title: 'Open Mic Q&A', text: 'Unfiltered', line: 'You put a microphone in the aisle. Question one is about grace. Question two is about dinosaurs. Question three is forty minutes long.', delta: { faith: 8, congregation: 5, souls: 200, ledger: 3 } },
  { id: 'figtree', tone: 'wild', title: 'The Fig Tree Incident', text: 'Deep Tangent', line: 'You spend thirty minutes defending a tree that wasn\'t even in season. Half the room thinks it\'s profound. The other half thinks you\'re tired.', delta: { faith: 6, souls: 180, ledger: 2 } },
  { id: 'parkingsermon', tone: 'wild', title: 'The Merger Lane', text: 'Civic Duty', line: 'You gently address the Sunday-morning traffic jam on Oak Street. Four deacons visibly repent.', delta: { faith: 10, congregation: 4, heat: -3, ledger: 4 }, requires: { owned: 'parking' } },
  { id: 'algorithm', tone: 'wild', title: 'Put the Phone Down', text: 'Digital Detox', line: 'You tell everyone to delete their apps, including possibly yours. The livestream chat loses its mind.', delta: { faith: 11, heat: -5, ledger: 7, souls: 250 }, requires: { owned: 'podcast' } },
  { id: 'powerout', tone: 'wild', title: 'No Mic, No Slides', text: 'Unplugged', line: 'The breaker trips before the first hymn. You step down from the stage and just talk. Nobody checks the time once.', delta: { faith: 14, ledger: 8, loyaltyYears: 1, congregation: 4 } },
  { id: 'wrestling', tone: 'wild', title: 'Body-Slamming Doubt', text: 'Live Demonstration', line: 'A semi-pro wrestler in gold spandex suplexes a volunteer dressed as "LUKEWARM FAITH" onto a gym mat beside the lectern. Nobody knows what to do with their hands.', delta: { faith: 14, souls: 850, congregation: 10, heat: 5, ledger: -2 } },
  { id: 'rapvideo', tone: 'wild', title: 'The Music Video Premiere', text: 'Viral Outreach', line: 'You debut a four-minute hip-hop video shot in the parking lot with a rented Lamborghini. The choir does the hook. Your youth pastor produced the beat.', delta: { faith: 11, souls: 1200, cashSeconds: 40, heat: 9, ledger: -5 }, requires: { owned: 'youthpastor' } },
  { id: 'tribute', tone: 'wild', title: 'Just a Tribute', text: 'Couldn\'t Remember the Greatest Sermon in the World', line: 'You toss the binder aside, grab an acoustic guitar, and preach the first thing that comes to your head. Honestly, it didn\'t even sound like the greatest sermon in the world — this is just a tribute.', delta: { faith: 16, souls: 1600, congregation: 14, cashSeconds: 65, ledger: 6 } },
  { id: 'patientzero', tone: 'grift', title: 'Patient Zero', text: 'Devil on Your Shoulder, Right Under Your Halo', line: 'The stage spotlight hits your golden halo at the exact right angle—nobody in row one sees the devil perched comfortably on your shoulder underneath it, signing off on the love-gift invoice.', delta: { faith: 10, souls: 1400, cashSeconds: 110, temptation: 8, heat: 6, ledger: -10 }, requires: { temptationMin: 18 } },
];

export const SUNDAY_OCCASIONS: SundayOccasion[] = [
  {
    id: 'easter',
    title: 'Spring Awakening',
    note: 'Packed house, pastel suits, twice-a-year visitors · 2× offering & crowd swing',
    favors: ['show', 'sincere'],
    punishes: ['fear'],
    cashMult: 2,
    congMult: 2,
    soulsMult: 1.5,
  },
  {
    id: 'christmas',
    title: 'Winter Gala',
    note: 'Candlelight and full pews · warm room, generous plate',
    favors: ['sincere', 'show'],
    punishes: ['grift', 'fear'],
    cashMult: 1.8,
    congMult: 1.6,
    ledgerMult: 1.4,
  },
  {
    id: 'rainy',
    title: 'Rainy Sunday',
    note: 'Half-empty room, wet umbrellas · intimate; big theatrics feel awkward',
    favors: ['sincere', 'wild'],
    punishes: ['show'],
    cashMult: 0.75,
    ledgerMult: 1.5,
  },
  {
    id: 'donor',
    title: 'Big Donor in Row One',
    note: 'A local developer is visiting with his checkbook · 2× cash stakes, honest words weigh more',
    favors: ['grift', 'show'],
    cashMult: 2,
    ledgerMult: 1.6,
    requires: { congregationMin: 60 },
  },
  {
    id: 'bringafriend',
    title: 'Bring-a-Friend Sunday',
    note: 'First-timers everywhere · 2× congregation swing, keep it welcoming',
    favors: ['sincere', 'show', 'wild'],
    punishes: ['fear', 'grift'],
    congMult: 2,
    soulsMult: 1.4,
  },
  {
    id: 'cameras',
    title: 'Livestream Special',
    note: 'Every word is clipped before noon · 2× souls & heat swings',
    favors: ['show'],
    punishes: ['wild'],
    soulsMult: 2,
    heatMult: 1.6,
    requires: { owned: 'jumbotron' },
  },
  {
    id: 'reporter',
    title: 'Reporter in Row Four',
    note: 'She has a notepad and a very patient smile · 2× heat swings; sincerity cools things down',
    favors: ['sincere'],
    punishes: ['grift', 'show'],
    heatMult: 1.8,
    ledgerMult: 1.3,
    requires: { heatMin: 25 },
  },
  {
    id: 'revival',
    title: 'Revival Night',
    note: 'The parking lot filled an hour early · electric stakes, 2× souls & crowd',
    favors: ['show', 'fear', 'sincere'],
    soulsMult: 2,
    congMult: 1.8,
    cashMult: 1.4,
    requires: { buzzMin: 2 },
  },
  {
    id: 'youthtakeover',
    title: 'Youth Takeover Sunday',
    note: 'Acoustic guitars and unpredictable energy · wild variance, big room swing',
    favors: ['wild', 'show'],
    punishes: ['grift'],
    congMult: 1.5,
    variance: 0.78,
    requires: { owned: 'youthpastor' },
  },
  {
    id: 'holiday',
    title: 'Three-Day Weekend',
    note: 'Half the regulars are at the lake · smaller plate, loyal crowd',
    favors: ['sincere', 'wild'],
    punishes: ['grift'],
    cashMult: 0.7,
    ledgerMult: 1.3,
  },
];

export const REACTIONS = {
  grift: ['The plate comes back heavy.', 'Checkbooks open. A few jaws tighten.', 'An usher needs a second basket.', 'Someone in the back does math on their phone and leaves.', 'The card readers overheat in the lobby.', 'A man in row four quietly puts his wallet away.'],
  fear: ['Nobody checks their phone.', 'The room is very still.', 'A child asks her mother a question and is shushed.', 'Three people come forward. Two of them look terrified.', 'Coffee hour is unusually quiet.', 'Several people decide to call their mothers.'],
  show: ['Standing ovation. Camera two gets it.', 'The clip is online before the benediction.', 'Someone faints. It might be the heat.', 'The band kicks in right on cue.', 'The lighting cue hits a half-second early. Nobody cares.', 'Forty phones go up at the same time.'],
  sincere: ['It\'s quiet after. The good kind.', 'An older man shakes your hand and doesn\'t let go.', 'The plate is light. The parking lot empties slowly.', 'Someone hugs a stranger. Nobody films it.', 'Mrs. Alvarez nods once, like you finally said it.', 'Nobody rushes for the doors.'],
  wild: ['Nobody\'s sure what just happened.', 'Mixed reviews.', 'The praise band looks at each other.', 'Two people leave. Four people stay later than usual.', 'Half the room laughs; the other half takes notes.', 'The sound guy shrugs and hits the outro track.'],
};

/** When a sermon flops, regardless of tone. */
export const FLOPS = [
  'You lost them at the second point. You could see it happen.',
  'A phone rings. It\'s yours. It\'s on the pulpit.',
  'The slides are out of order. You find out when the room does.',
  'Someone in the third row is asleep. Someone in the fourth row is filming them.',
  'You say "in conclusion." Then you keep going. Then you say it again.',
  'The joke doesn\'t land. The silence after it has texture.',
];

/** The grapevine. What the town says after a sermon, by how it landed. */
export const GOSSIP: Gossip[] = [
  // ---- flops ----
  { quality: 'flop', from: 'the bridge club', text: '"I counted the ceiling tiles. Two hundred and twelve. I\'ll check again next week, I suppose."' },
  { quality: 'flop', from: 'the youth group chat', text: '"bro said \'in conclusion\' four times 💀"' },
  { quality: 'flop', from: 'overheard in the lobby', text: '"Was that the same one as last month?" "Which month?" "Exactly."' },
  { quality: 'flop', from: 'the Hendersons', text: 'They tried the church across town "just to see." They were very complimentary about the parking.' },
  { quality: 'flop', from: 'a review on the internet', text: '★★☆☆☆ "Nice building. Pastor reads from the slides. Coffee was good."' },
  { quality: 'flop', from: 'the praise band', text: 'The drummer fell asleep during the second point and nobody noticed until the third.' },
  { quality: 'flop', tone: 'grift', from: 'the back row', text: '"He asked for money again." "He always asks for money." "Yeah but this time he was boring about it."' },
  { quality: 'flop', tone: 'fear', from: 'a visitor', text: '"I came for comfort. I left with a list of people going to hell. Several were in the room."' },
  { quality: 'flop', tone: 'show', from: 'the sound guy', text: 'The miracle was supposed to happen on cue three. The cue was missed. The miracle was rescheduled.' },
  { quality: 'flop', tone: 'sincere', from: 'an elder', text: '"It was honest. It was also forty minutes. Honesty should be twenty."' },

  // ---- fine ----
  { quality: 'fine', from: 'the lobby', text: '"Good sermon." "Yeah." "Lunch?" "Yeah."' },
  { quality: 'fine', from: 'Mrs. Alvarez', text: 'She said it was "very nice" in the tone she uses for the grandchildren\'s art.' },
  { quality: 'fine', from: 'the group chat', text: '"solid 7/10. the story about the boat was good"' },
  { quality: 'fine', from: 'a visitor', text: '"I\'d come back." Which is, statistically, a lie, but a kind one.' },
  { quality: 'fine', tone: 'grift', from: 'the ushers', text: 'The plate was respectable. Nobody wrote a note on a dollar bill, which has happened.' },

  // ---- hits ----
  { quality: 'hit', from: 'the bridge club', text: 'Mrs. Alvarez brought four friends. She has told them it is "like television, but real."' },
  { quality: 'hit', from: 'the youth group chat', text: '"ok that actually hit. not telling my mom she was right tho"' },
  { quality: 'hit', from: 'a review on the internet', text: '★★★★★ "I came for a wedding and stayed for the sermon. I don\'t even live here."' },
  { quality: 'hit', from: 'the parking lot', text: 'Cars were still in the lot an hour after. People were just... talking. Nobody wanted to leave.' },
  { quality: 'hit', from: 'the local paper', text: 'A columnist who "doesn\'t do church" wrote four hundred words about the sermon and one about the building.' },
  { quality: 'hit', from: 'a nurse at County', text: 'She says three patients quoted you this week. One of them got the quote right.' },
  { quality: 'hit', tone: 'grift', from: 'the treasurer', text: 'The treasurer is humming. The treasurer does not hum.' },
  { quality: 'hit', tone: 'fear', from: 'the back row', text: 'Nobody checked a phone for forty minutes. Two people cancelled things on the way out.' },
  { quality: 'hit', tone: 'show', from: 'the internet', text: 'The clip is everywhere. The comments are split between "wow" and "wow (derogatory)." Both drive traffic.' },
  { quality: 'hit', tone: 'sincere', from: 'a letter, unsigned', text: '"I didn\'t plan on coming back. Then you said the thing about the chair. I\'m coming back."' },
  { quality: 'hit', tone: 'wild', from: 'the praise band', text: 'The Joshes are arguing about what it meant. All four have a theory. All four are moved.' },
  { quality: 'fine', from: 'the coffee bar', text: '"I liked the middle part." "Which part was the middle?" "The part with the story."' },
  { quality: 'fine', from: 'the parking lot', text: 'Everyone got out onto Oak Street in four minutes flat, which counts as a minor miracle.' },
  { quality: 'fine', tone: 'show', from: 'the tech booth', text: 'Cues were clean. Fog machine held. The pastor hit the mark on slide nine.' },
  { quality: 'fine', tone: 'sincere', from: 'the porch', text: '"Nothing flashy today. Just solid." She meant it as the highest compliment.' },
  { quality: 'flop', from: 'the choir loft', text: 'Two sopranos played tic-tac-toe on the back of a bulletin during point three.' },
  { quality: 'flop', from: 'the coffee bar', text: '"Honestly, the espresso did the heavy lifting today."' },
  { quality: 'hit', from: 'the diner on Main', text: 'Four tables were talking about the sermon over pancakes. Even the waitress asked what church.' },
  { quality: 'hit', from: 'an usher', text: '"Didn\'t have to wake up Mr. Jenkins once. First time since 2019."' },
];

export const ORATORY_TIERS: [number, string, string][] = [
  [0, 'Reads from the slides', 'People check their phones. Some check the exits.'],
  [20, 'Finding a voice', 'Not bad. Not memorable. The casserole is memorable.'],
  [40, 'Holds the room', 'People stay for the whole thing and most of the coffee hour.'],
  [60, 'A real preacher', 'They repeat your lines at work. They bring friends to hear the next one.'],
  [80, 'Silver tongue', 'Strangers drive in from two counties over. The columnist who "doesn\'t do church" does, now.'],
  [95, 'Dangerous', 'You could sell them anything. You know it. So does the Adversary.'],
];

export const DILEMMAS: Dilemma[] = [
  {
    id: 'hurricane',
    title: 'The Hurricane',
    text: 'A Category 4 makes landfall. Thousands are displaced. Your sanctuary is dry, heated, and seats hundreds.',
    options: [
      {
        label: 'Open the doors as a shelter',
        result: 'Four hundred strangers sleep in the pews. Someone throws up on the Jumbotron. Nobody tithes. You are, briefly, a church.',
        delta: { cashSeconds: -120, ledger: 40, heat: -10, congregation: 15, lives: 400 },
      },
      {
        label: 'Launch the "Hurricane Relief Fund"',
        result: 'Donations pour in from across the country. About 10% reaches the coast. The rest is "administrative."',
        delta: { cashSeconds: 400, ledger: -30, heat: 15, lives: 40, harmed: 300 },
      },
      {
        label: 'Keep the doors locked, pray for them on air',
        result: 'The broadcast is very moving. You cry at the right moment. The parking lot stays empty.',
        delta: { faith: 5, ledger: -10 },
      },
    ],
  },
  {
    id: 'widow',
    title: 'The Widow',
    text: 'Mrs. Alvarez, 81, wants to sign over her late husband\'s life insurance. All of it. "He would have wanted the church to have it."',
    options: [
      {
        label: 'Gently refuse',
        result: 'She cries. She hugs you. She tells everyone. Three of her bridge club join on Sunday.',
        delta: { ledger: 30, congregation: 3, faith: 5, lives: 1 },
      },
      {
        label: 'Accept, graciously',
        result: 'It\'s a lot of money. She eats dinner at the soup kitchen now. If you have one.',
        delta: { cashSeconds: 300, ledger: -25, heat: 5, harmed: 1 },
      },
      {
        label: '"God mentioned it to me specifically"',
        result: 'She signs over the house too. Her son is a lawyer. He is already drafting something.',
        delta: { cashSeconds: 600, ledger: -45, heat: 25, harmed: 2 },
      },
    ],
  },
  {
    id: 'healing',
    title: 'The Sick Child',
    text: 'The Okafors ask you to pray for their daughter, who is very sick. They\'ve stopped the treatments. "We have faith."',
    options: [
      {
        label: 'Pray with them, then drive them back to the hospital yourself',
        result: 'You miss the evening service. The doctors are relieved. She\'s going to be okay. Nobody films it.',
        delta: { cashSeconds: -30, ledger: 45, faith: -5, lives: 1 },
      },
      {
        label: 'Pray with them privately',
        result: 'You do your best. You tell them God works through doctors too. They nod. You hope they heard you.',
        delta: { ledger: 10 },
      },
      {
        label: 'Bring her up on stage for the broadcast',
        result: 'The clip goes viral. "MIRACLE IN THE SANCTUARY." Donations triple. You don\'t ask how she\'s doing after.',
        delta: { cashSeconds: 500, souls: 5000, ledger: -50, heat: 20, faith: 20, harmed: 1 },
      },
    ],
  },
  {
    id: 'irs',
    title: 'The Letter',
    text: 'A letter arrives from the IRS. They have "questions" about the housing allowance. And the aircraft.',
    options: [
      {
        label: 'Open the books',
        result: 'It takes four months and it is humiliating. But it is over, and it is clean enough.',
        delta: { cashSeconds: -200, heat: -30, ledger: 10 },
      },
      {
        label: 'Hire the lawyer every televangelist hires',
        result: 'He is very good. He is very expensive. The letter goes away. The lawyer does not.',
        delta: { cashSeconds: -400, heat: -45 },
      },
      {
        label: 'Preach a sermon about persecution',
        result: '"They came for the church!" The congregation rallies. Donations spike. The IRS does not care about your sermon.',
        delta: { cashSeconds: 250, faith: 15, heat: 15, ledger: -10 },
      },
    ],
  },
  {
    id: 'exmember',
    title: 'The Podcast',
    text: 'A former member has started a podcast. It\'s called "Non-Prophet." It is about you. Episode 3 is about the watch.',
    options: [
      {
        label: 'Call him. Apologize. Mean it.',
        result: 'Long silence. "Okay." Episode 4 is about something else. You keep thinking about the call.',
        delta: { heat: -20, ledger: 20 },
      },
      {
        label: 'Ignore it',
        result: 'It gets 40,000 downloads. Then 400,000. There is now a Reddit thread.',
        delta: { heat: 15 },
      },
      {
        label: 'Have the lawyer send a letter',
        result: 'He reads the letter on air. Episode 5 is the most downloaded episode in the show\'s history.',
        delta: { cashSeconds: -60, heat: 30, ledger: -15 },
      },
    ],
  },
  {
    id: 'youth',
    title: 'The Youth Pastor',
    text: 'Your youth pastor wants to start a free after-school program. Tutoring, snacks, a safe place until parents get off work. It needs a budget.',
    options: [
      {
        label: 'Fund it fully',
        result: 'Forty kids show up the first week. Their grades go up. You will never see a dime from this and you know it.',
        delta: { cashSeconds: -150, ledger: 35, congregation: 10, lives: 40 },
      },
      {
        label: 'Fund it, but brand it',
        result: '"Prosperity Kids™." Matching shirts. A promo video. The kids still get tutored, mostly.',
        delta: { cashSeconds: -80, ledger: 10, souls: 2000, lives: 25 },
      },
      {
        label: 'Tell him the budget is tight this year',
        result: 'He looks at the parking lot. He looks at the car in the parking lot. He doesn\'t say anything. He quits in March.',
        delta: { ledger: -15, faith: -5 },
      },
    ],
  },
  {
    id: 'developer',
    title: 'The Developer',
    text: 'A developer offers a fortune for the land under the old building downtown. The one with the food pantry and the AA meetings.',
    options: [
      {
        label: 'Turn it down',
        result: 'The pantry stays. The meetings stay. The developer builds luxury condos next door instead and complains about the "foot traffic."',
        delta: { ledger: 25, heat: -5, lives: 60 },
      },
      {
        label: 'Sell, relocate the pantry',
        result: 'The new pantry is in a strip mall twenty minutes away by bus. Attendance drops by half. It still counts as a pantry.',
        delta: { cashSeconds: 500, ledger: -10 },
      },
      {
        label: 'Sell. Just sell.',
        result: 'The check clears before the AA group finds the locked door. Someone leaves a chip on the step. One year. Red.',
        delta: { cashSeconds: 900, ledger: -40, heat: 10, harmed: 60 },
      },
    ],
  },
  {
    id: 'rival',
    title: 'The Rival',
    text: 'Pastor Brightwater\'s church across town is bleeding members after his "incident." His people are looking for a new home.',
    options: [
      {
        label: 'Welcome them, no questions',
        result: 'They arrive hurt and wary. A few of them, months later, say this is the first church that felt safe.',
        delta: { congregation: 40, ledger: 15, lives: 12 },
      },
      {
        label: 'Run ads targeting his zip code',
        result: '"HURTING? WE HAVE PARKING." Tasteless. Effective.',
        delta: { cashSeconds: -100, congregation: 80, heat: 5, ledger: -5 },
      },
      {
        label: 'Leak the rest of the incident',
        result: 'You had the file for a reason. His church closes. Yours fills. You do not sleep well, but you do sleep in a very large bed.',
        delta: { congregation: 150, heat: 20, ledger: -35 },
      },
    ],
  },
  {
    id: 'deacon',
    title: "The Deacon's Daughter",
    text: 'Deacon Hale\'s daughter Ruth has a seminary degree, a gift for it, and a request: she wants to preach. Half the board says women don\'t. The other half has heard her.',
    options: [
      {
        label: 'Give her the pulpit',
        result: 'Eleven families leave. Forty show up the next month, most of them people who\'d given up on church entirely. Ruth is, it turns out, better than you.',
        delta: { congregation: 25, faith: 10, ledger: 25, lives: 8 },
      },
      {
        label: 'Let her "share a testimony" — not a sermon, officially',
        result: 'She shares a testimony. It has three points and an altar call. Everyone knows. Nobody says it.',
        delta: { congregation: 5, ledger: 5 },
      },
      {
        label: 'Tell her the timing isn\'t right',
        result: 'She plants a church across town. It\'s called Ruth\'s. It\'s full.',
        delta: { congregationPct: -0.05, ledger: -15 },
      },
    ],
  },
  {
    id: 'investment',
    title: 'The Opportunity',
    text: 'Brother Dale from the finance committee has a "kingdom investment." Faith-based crypto. Guaranteed returns. He has a laminated brochure.',
    options: [
      {
        label: 'Put in a third of the treasury',
        result: 'Dale\'s coin does what Dale\'s coin was always going to do. Nobody can tell whether it tripled or vanished until the quarterly report.',
        delta: { cashPct: -0.33, gamble: 0.4, gambleWin: 3 },
      },
      {
        label: 'Put in a small amount, for Dale',
        result: 'A tenth. Dale is thrilled. The treasurer is not.',
        delta: { cashPct: -0.1, gamble: 0.45, gambleWin: 2.5 },
      },
      {
        label: 'Decline, gently',
        result: 'Dale is hurt. Six months later Dale is also bankrupt, and quietly grateful.',
        delta: { ledger: 10, faith: -2 },
      },
    ],
  },
  {
    id: 'visitor',
    title: 'The Visitor',
    text: 'After the late service, a man in a very good suit is waiting in your office. He wasn\'t let in. He knows about the heat. He knows about the Ledger. He has a pen.',
    options: [
      {
        label: 'Hear him out',
        result: 'The reporter drops the story. The IRS loses the file. The offering doubles. You don\'t remember signing anything, but your hand hurts.',
        delta: { heat: -60, cashSeconds: 500, soulsPct: -0.15, ledger: -80, temptation: 25, harmed: 50 },
      },
      {
        label: 'Ask what he wants in return',
        result: '"Nothing you\'ll miss." He leaves a card. You keep the card. You tell yourself that\'s not the same as calling.',
        delta: { heat: -10, soulsPct: -0.02, temptation: 10 },
      },
      {
        label: 'Show him the door',
        result: 'He smiles. "They always say that the first time." The office smells like sulfur and expensive cologne for a week.',
        delta: { faith: 10, ledger: 20, temptation: -15 },
      },
    ],
  },

  // ---- cheeky ----
  {
    id: 'lotprophet',
    title: 'The Parking Lot Prophet',
    text: 'A man with a cardboard sign has started preaching in your parking lot between services. He is, by every account including yours, better at it than you.',
    options: [
      {
        label: 'Hire him',
        result: 'He takes the 8 AM. Attendance at the 8 AM triples. He will not wear the lapel mic and he will not stop mentioning the parking lot.',
        delta: { congregation: 30, faith: 12, ledger: 15, cashSeconds: -30, lives: 1 },
      },
      {
        label: 'Give him a sandwich and a bus pass',
        result: 'He takes both. He is preaching at the church across town by Thursday. Their 8 AM is now very good.',
        delta: { ledger: 5 },
      },
      {
        label: 'Have security move him along',
        result: 'The video is nine seconds long. He is holding the sign. The sign says "LOVE." Your security guard is not in the video, which is the worst part.',
        delta: { heat: 18, ledger: -15, faith: -4, harmed: 1 },
      },
    ],
  },
  {
    id: 'lottery',
    title: 'The Lottery',
    text: 'Dwayne from the Tuesday group won forty million dollars. He is in your office. He is terrified. He wants to know what God wants him to do with it.',
    options: [
      {
        label: '"Talk to a lawyer before you talk to anyone. Including me."',
        result: 'He does. He comes back a year later, still sober, with a trust that funds the shelter for a decade. He still comes Tuesdays.',
        delta: { ledger: 40, cashSeconds: 200, faith: 10, lives: 200 },
      },
      {
        label: '"A tithe is ten percent. God is very clear."',
        result: 'Four million dollars. The treasurer faints. Dwayne is broke in three years, which is the statistic, and you did nothing to change the statistic.',
        delta: { cashSeconds: 1500, ledger: -20, heat: 6, harmed: 1 },
      },
      {
        label: '"God told me this money is for the Kingdom."',
        result: 'He signs it all over. The building you put up has his name on it. He lives in the shelter now. The shelter also has his name on it.',
        delta: { cashSeconds: 4000, ledger: -70, heat: 30, temptation: 15, soulsPct: -0.03, harmed: 1 },
      },
    ],
  },
  {
    id: 'tithapp',
    title: 'The App',
    text: 'A startup pitches a tithing app. Round-up giving. Recurring "seeds." A 3.5% platform fee that goes to them, and a 1.5% "stewardship fee" that goes to a company the pastor happens to own.',
    options: [
      {
        label: 'Launch it, fees and all',
        result: 'Giving goes up 40%. The stewardship fee is a very nice quarterly check. Nobody reads terms of service. Someone will.',
        delta: { cashSeconds: 300, wallet: -0.1, heat: 12, ledger: -20 },
      },
      {
        label: 'Launch it without the stewardship fee',
        result: 'Giving goes up 30%. The startup is annoyed. You are mildly, and uselessly, proud of yourself.',
        delta: { cashSeconds: 200, wallet: -0.05, ledger: -3 },
      },
      {
        label: 'Keep the plate. Add a QR code to it.',
        result: 'The QR code goes to the food pantry\'s donation page. Nobody notices for a year. The pantry notices.',
        delta: { ledger: 15, faith: 5, lives: 30 },
      },
    ],
  },
  {
    id: 'namingrights',
    title: 'Naming Rights',
    text: 'A regional car-dealership chain offers a staggering sum for naming rights to the sanctuary. "Crestview Toyota Inspiration Center." They\'d like a banner. Just a small one. Right above the golden sunburst emblem.',
    options: [
      {
        label: 'Take it',
        result: 'The banner is not small. The sermon on Matthew 21 (the moneychangers) is quietly dropped from the rotation.',
        delta: { cashSeconds: 1000, heat: 15, ledger: -30, souls: -500 },
      },
      {
        label: 'Counter: name the parking lot',
        result: '"Crestview Toyota Parking Campus." Everyone agrees this is funny. The dealership does not and pays anyway.',
        delta: { cashSeconds: 350, heat: 4, ledger: -5 },
      },
      {
        label: 'Name the soup kitchen after them, for free',
        result: 'They are confused, then moved, then on the news. The dealership funds the kitchen for five years. Nobody put a banner above anything.',
        delta: { ledger: 30, cashSeconds: 120, heat: -8, lives: 150 },
      },
    ],
  },
  {
    id: 'dogexorcism',
    title: 'The Dog',
    text: 'Mrs. Pruitt believes her dog is possessed. The dog is a beagle. The dog has eaten a couch. She would like an exorcism, and she has brought her checkbook.',
    options: [
      {
        label: 'Pray with her, then recommend a trainer',
        result: 'The trainer is excellent. The beagle is fine. Mrs. Pruitt tells the bridge club you "cast it out." You let that one go.',
        delta: { ledger: 8, faith: 4, congregation: 2 },
      },
      {
        label: 'Perform the exorcism',
        result: 'Full robes. Latin you looked up on the drive. The beagle sleeps through it. Mrs. Pruitt writes a large check. The beagle eats the check.',
        delta: { cashSeconds: 80, souls: 300, ledger: -4 },
      },
      {
        label: 'Perform it. On the broadcast.',
        result: '"DEMON DOG DELIVERED." The clip is enormous. The beagle has a fan account. Animal control has questions. So does the diocese, and you don\'t have a diocese.',
        delta: { cashSeconds: 300, souls: 4000, heat: 14, ledger: -15 },
      },
    ],
  },
  {
    id: 'hotwater',
    title: 'The Renewal Pool',
    text: 'The renewal pool needs replacing. The contractor notes that, for not much more, it could have jets. And a heater. And, technically, a swim-up bar, though he assumes not.',
    options: [
      {
        label: 'Just the pool',
        result: 'It is a pool. People are baptized in it. The water is cold, which several elders consider theologically important.',
        delta: { cashSeconds: -40, ledger: 2 },
      },
      {
        label: 'Jets and heater. For the elderly.',
        result: 'Renewals go up. Repeat renewals go up. One elder has been renewed nine times and now brings a towel from home.',
        delta: { cashSeconds: -90, souls: 800, faith: 6, heat: 3 },
      },
      {
        label: 'All of it. Install it at the parsonage.',
        result: 'It is a hot tub. It is on the church\'s books as a "sacramental facility." It is used sacramentally most Friday nights.',
        delta: { cashSeconds: -150, heat: 16, ledger: -20, temptation: 6 },
      },
    ],
  },
  {
    id: 'thezipline',
    title: 'The Rigging Guy',
    text: 'Production wants to fly you onto the stage Sunday morning in a custom white leather duster. The insurance rep says absolutely not. Your youth pastor already bolted the winch into the drywall.',
    options: [
      {
        label: 'Fly in anyway. Full spotlight.',
        result: 'You clear the choir by four inches. The clip gets nine million views. The insurance rep cancels your policy before the closing hymn.',
        delta: { cashSeconds: 380, souls: 6000, faith: 14, heat: 18, ledger: -12 },
      },
      {
        label: 'Test it with a 180-pound sandbag first',
        result: 'The sandbag rips out of the ceiling and explodes straight through the drum shield. The drummer quits. Nobody dies, which feels like a win.',
        delta: { cashSeconds: -60, heat: 6, faith: -3 },
      },
      {
        label: 'Walk out through the door like a normal person',
        result: 'Zero spectacle. You preach a surprisingly decent sermon. The fire marshal nods approvingly from the back.',
        delta: { ledger: 12, faith: 5, heat: -4 },
      },
    ],
  },
  {
    id: 'rivalbillboard',
    title: 'The Highway Billboard',
    text: 'Pastor Brightwater just bought a sixty-foot billboard directly across from your parking-lot exit. It is him on a jet ski with the slogan: "MY CONGREGATION HAS BETTER BOATS."',
    options: [
      {
        label: 'Rent an eighty-foot billboard right next to his',
        result: 'Yours is you leaning out of a rented helicopter with a megaphone. The highway patrol calls it a "visual distraction." Attendance jumps.',
        delta: { cashSeconds: -120, congregation: 45, souls: 4500, heat: 14, ledger: -15 },
      },
      {
        label: 'Host a free car wash directly underneath his sign',
        result: 'Two hundred dirty minivans line up under his jet ski. Local news runs a glowing two-minute segment. Brightwater takes his billboard down by Friday.',
        delta: { cashSeconds: -40, congregation: 30, ledger: 24, heat: -8, lives: 25 },
      },
      {
        label: 'Preach a scorching sermon about "false sea captains"',
        result: 'Everyone knows exactly who you mean. The clip goes back and forth on social media for a week. Both churches sell extra merch.',
        delta: { faith: 12, cashSeconds: 180, heat: 10, ledger: -8 },
      },
    ],
  },
  {
    id: 'tacticalushers',
    title: 'The Ushers Want Gear',
    text: 'Your brother-in-law Gary wants to rebrand the ushers as an "Executive Protection Detail" with matching black utility vests, earpieces, and golf carts with amber lightbars.',
    options: [
      {
        label: 'Approve the full tactical budget',
        result: 'Six middle-aged men now jog beside you for the forty-foot walk from the office to the stage. Someone films it. You look either very important or very guilty.',
        delta: { cashSeconds: -140, souls: 2500, heat: 14, ledger: -14, temptation: 4 },
      },
      {
        label: 'Compromise: navy blazers and discreet walkie-talkies',
        result: 'Gary is mildly disappointed about the lightbars, but the lobby runs like a Swiss hotel.',
        delta: { cashSeconds: -35, faith: 5 },
      },
      {
        label: 'Remind Gary they are ushers, not SWAT',
        result: 'He sulks through coffee hour for three weeks, then goes back to handing out bulletins with quiet dignity.',
        delta: { ledger: 12, heat: -4 },
      },
    ],
  },
  {
    id: 'paradefloat',
    title: 'The Town Parade',
    text: 'The city invited you to enter a float. Brother Dale has blueprints for a forty-foot fiberglass whale with a fog horn and a T-shirt cannon mounted inside the blowhole.',
    options: [
      {
        label: 'Build the whale',
        result: 'It barely clears the traffic lights on Main Street. The T-shirt cannon pegs a city councilman right in the forehead. Unforgettable.',
        delta: { cashSeconds: -150, congregation: 55, souls: 5000, heat: 12, ledger: -8 },
      },
      {
        label: 'Flatbed trailer, the praise band, and free popsicles',
        result: 'Four guys named Josh play acoustic hits while kids mob the popsicle coolers. Best afternoon the church has had all year.',
        delta: { cashSeconds: -45, congregation: 28, ledger: 18, faith: 6, lives: 30 },
      },
      {
        label: 'Skip the parade and run a free neighborhood cookout',
        result: 'No float, no banner, just three hundred burgers for whoever walks up.',
        delta: { cashSeconds: -60, ledger: 28, heat: -6, lives: 80 },
      },
    ],
  },
  {
    id: 'realitytv',
    title: 'The Docuseries',
    text: 'A streaming producer wants to film "six juicy episodes" behind the scenes of your church. They promise it is "respectful." They brought a ring light specifically for confessional interviews.',
    options: [
      {
        label: 'Sign the contract',
        result: 'The check is staggering. Episode four is titled "Where Did the Roof Fund Go?" and trends number two nationwide.',
        delta: { cashSeconds: 950, souls: 25000, heat: 26, ledger: -35, temptation: 10 },
      },
      {
        label: 'Give them cameras in the food pantry only',
        result: 'Nobody yells at anyone for forty-eight hours straight. The producer packs up and leaves muttering about "zero narrative arc."',
        delta: { ledger: 20, heat: -8, lives: 15 },
      },
      {
        label: 'Politely show them the door',
        result: 'They film Pastor Brightwater instead. His episode three is rough.',
        delta: { ledger: 14, faith: 5 },
      },
    ],
  },

  // ---- mid-to-late career crossroads ----
  {
    id: 'franchise',
    minYear: 15,
    title: 'The Franchise Offer',
    text: 'A regional developer wants to license your name, your stage lighting presets, and your logo for four "satellite sanctuaries" in neighboring strip malls. You stream in via satellite. He handles the leases.',
    options: [
      {
        label: 'License the brand',
        result: 'Four new signs light up by autumn. The royalty checks clear every Monday. Nobody at Satellite #3 has ever shaken your hand.',
        delta: { cashSeconds: 550, congregation: 140, souls: 12000, heat: 12, ledger: -18, temptation: 5 },
      },
      {
        label: 'Open one community annex yourselves',
        result: 'Half the profit, twice the work. Your staff actually knows the neighbors by name.',
        delta: { cashSeconds: 180, congregation: 70, ledger: 14, lives: 25, faith: 6 },
      },
      {
        label: 'Turn it down. One room, one voice.',
        result: 'He calls you quaint. Your volunteers bring donuts the next morning without being asked.',
        delta: { ledger: 20, faith: 9, loyaltyYears: 3 },
      },
    ],
  },
  {
    id: 'docuseries',
    minYear: 22,
    title: 'The Streaming Docuseries',
    text: 'A prestige streaming platform wants six episodes behind the scenes of your movement. "Raw, unfiltered access." The director won an Emmy last year for a piece on a collapsed wellness startup.',
    options: [
      {
        label: 'Roll cameras. All access.',
        result: 'Episode 4 trends worldwide. Attendance explodes overnight, along with a subreddit dedicated entirely to pausing frames of your wrist.',
        delta: { cashSeconds: 800, congregation: 320, souls: 40000, heat: 22, ledger: -16, temptation: 7 },
      },
      {
        label: 'Grant access, but only to the pantry & clinic',
        result: 'They cut it down to a forty-minute special. Less dramatic, far fewer memes, and three local foundations send checks.',
        delta: { cashSeconds: 260, congregation: 90, heat: -6, ledger: 24, lives: 35 },
      },
      {
        label: 'Politely decline',
        result: 'They make the series about a rival down the interstate instead. Watching it from your couch feels tremendous.',
        delta: { heat: -8, ledger: 10, faith: 5 },
      },
    ],
  },
  {
    id: 'thinktank',
    minYear: 32,
    title: 'The Center for Abundance',
    text: 'A tech billionaire offers a massive endowment to found a tax-exempt "Institute for Prosperity & Purpose" with your portrait in the marble atrium. His only condition: he picks the board.',
    options: [
      {
        label: 'Accept the endowment',
        result: 'The atrium is gorgeous. The white papers are unreadable. The wire transfer settles before the champagne is flat.',
        delta: { cashSeconds: 1100, heat: 18, ledger: -32, temptation: 9, harmed: 120 },
      },
      {
        label: 'Counter: endow scholarships & the free clinic instead',
        result: 'He blinks, shrugs, and writes a smaller check anyway. The plaque is brass instead of marble, and forty students go to school debt-free.',
        delta: { cashSeconds: 300, ledger: 32, lives: 80, faith: 8 },
      },
      {
        label: 'Walk away',
        result: 'He buys a podcast network instead. Your accountant stares silently out the window for twenty minutes.',
        delta: { ledger: 18, heat: -6, faith: 6 },
      },
    ],
  },
  {
    id: 'museum',
    minYear: 42,
    title: 'The Heritage Wing',
    text: 'Your senior staff proposes turning the original twelve folding chairs from Year 1 into a velvet-roped Heritage Wing — complete with an audio tour, a gift shop, and commemorative miniature chairs.',
    options: [
      {
        label: 'Build the wing (and the gift shop)',
        result: 'Tour buses pull in every Thursday. The $29.99 miniature folding chair sells out twice before November.',
        delta: { cashSeconds: 950, congregation: 220, souls: 35000, heat: 14, ledger: -22, temptation: 6 },
      },
      {
        label: 'Keep the chairs in the overflow room where people sit on them',
        result: 'Staff looks disappointed for a day. That evening, twelve strangers sit in them for grief group and nobody charges admission.',
        delta: { ledger: 28, faith: 11, lives: 45, loyaltyYears: 4 },
      },
    ],
  },

  // ---- easter egg dilemmas ----
  {
    id: 'shiny_stranger',
    title: 'The Shiny Stranger on the Highway',
    text: 'Walking back down the long, lonesome frontage road behind the parking lot with your worship leader, a suspiciously shiny stranger in a very good suit steps into your path. "Preach the greatest sermon in the world," he says, "or I\'ll eat your whole Sunday attendance."',
    options: [
      {
        label: 'You and Josh look at each other and each say, "Okay."',
        result: 'You improvise pure transcendent acoustic lightning. The shiny stranger nods in stunned respect and vanishes in a puff of smoke. Five minutes later, neither of you can remember a single word you said.',
        delta: { faith: 18, souls: 2500, congregation: 18, ledger: 12, temptation: -8 },
      },
      {
        label: 'Hand him a VIP brochure and a $49.99 starter kit',
        result: 'He laughs so hard two streetlights flicker out, flicks a gleaming gold coin onto the asphalt, and leaves his card in your pocket.',
        delta: { cashSeconds: 260, temptation: 12, heat: 6, ledger: -12 },
      },
    ],
  },
  {
    id: 'patient_zero_photo',
    title: 'Under the Halo',
    text: 'A candid high-res photo from Sunday\'s broadcast just hit 2 million views: the golden stage light crowns you with a radiant halo, while a glowing crimson exit sign right behind your shoulder looks uncannily like a tiny devil whispering in your ear.',
    options: [
      {
        label: 'Lean into it — drop "Patient Zero" merch before noon',
        result: 'Your branding team calls it "magnetic duality." By Tuesday, four rival founders across town are copying the exact pose. Hypocrisy is contagious, and you\'re Patient Zero.',
        delta: { cashSeconds: 320, souls: 3200, congregation: 24, temptation: 10, heat: 10, ledger: -15 },
      },
      {
        label: 'Laugh it off and donate the viral ad check to the pantry',
        result: 'People love that you didn\'t take yourself too seriously. The facilities guy quietly moves the exit sign on Monday morning.',
        delta: { ledger: 22, faith: 12, lives: 35, heat: -10, temptation: -6 },
      },
    ],
  },

  // ---- late life ----
  {
    id: 'network',
    minYear: 20,
    title: 'The Network',
    text: 'A cable network wants your Sunday service. Prime time. National. They\'d like the sermons "a little shorter, a little louder, and could we lose the soup kitchen segment."',
    options: [
      {
        label: 'Sign. Lose the segment.',
        result: 'Eleven million viewers. The soup kitchen stays open but nobody on TV knows it exists. The checks are enormous and arrive on time.',
        delta: { cashSeconds: 900, congregation: 400, souls: 50000, heat: 10, ledger: -30, temptation: 8 },
      },
      {
        label: 'Sign, but the segment stays',
        result: 'They cut it in editing anyway. You find out from a viewer. You call the network. The network does not call back.',
        delta: { cashSeconds: 500, congregation: 200, souls: 20000, ledger: -8 },
      },
      {
        label: 'Turn it down',
        result: 'The producer says you\'ll regret it. You don\'t. Mrs. Alvarez says she wouldn\'t have liked you on television anyway. "Too shiny."',
        delta: { ledger: 20, faith: 6 },
      },
    ],
  },
  {
    id: 'endorsement',
    minYear: 20,
    title: 'The Candidate',
    text: 'A candidate for governor wants to speak from your pulpit the Sunday before the election. His people mention the tax status is "a conversation we could have."',
    options: [
      {
        label: 'Give him the pulpit',
        result: 'He speaks for forty minutes. He mentions God twice and his opponent nineteen times. The donation he leaves is not small. Half the choir quits.',
        delta: { cashSeconds: 600, heat: 25, ledger: -25, congregationPct: -0.05, faith: -6 },
      },
      {
        label: 'Let him sit in the front row, no mic',
        result: 'The cameras find him anyway. You preach on humility. He nods for the cameras. Everyone understands exactly what happened.',
        delta: { cashSeconds: 150, heat: 8, ledger: -6 },
      },
      {
        label: 'No. Invite his opponent to the soup kitchen instead. And him.',
        result: 'Both show up. Neither speaks. They serve lunch side by side for two hours and it is the most useful thing either of them does all campaign.',
        delta: { ledger: 30, heat: -10, faith: 8, lives: 20 },
      },
    ],
  },
  {
    id: 'diagnosis',
    minYear: 24,
    title: 'The Appointment',
    text: 'The doctor uses the word "manageable" four times. You will be fine, probably, for a while. It does rearrange the question of what the next years are for.',
    options: [
      {
        label: 'Tell no one. Preach Sunday.',
        result: 'You preach Sunday. You preach it well. Nobody knows why the altar call runs long. You go home and sit in the car for a while.',
        delta: { faith: 10, souls: 5000, ledger: 5 },
      },
      {
        label: 'Tell the congregation',
        result: 'Casseroles. So many casseroles. Three members quietly tell you about their own. The church gets smaller and closer the same week.',
        delta: { faith: 15, congregationPct: -0.03, ledger: 20, loyaltyYears: 5 },
      },
      {
        label: 'Launch the "Healing Campaign"',
        result: 'Your diagnosis becomes a broadcast special. Donations for "the pastor\'s healing" break every record. You do, in fact, get better. The money does not go to the hospital.',
        delta: { cashSeconds: 1200, souls: 30000, heat: 20, ledger: -40, temptation: 10, harmed: 200 },
      },
    ],
  },
  {
    id: 'succession',
    minYear: 28,
    title: 'Succession',
    text: 'The board wants a plan. There are three names on the whiteboard: your kid, who is charming and has never read the book; Ruth, who is neither charming nor yours; and a man from a church-growth consultancy.',
    options: [
      {
        label: 'Your kid',
        result: 'The transition video is beautiful. The first sermon is about "vision." The second is about "alignment." The third mentions a jet.',
        delta: { cashSeconds: 200, heat: 8, ledger: -20, congregationPct: 0.04 },
      },
      {
        label: 'Ruth',
        result: 'The board fights it for six months. Ruth preaches anyway. Eventually the board notices the building is full and stops fighting. You never see your name on the sign again. It\'s fine.',
        delta: { ledger: 35, faith: 10, congregation: 60, lives: 50 },
      },
      {
        label: 'The consultant',
        result: 'He has a deck. He has a "multi-site strategy." He has, within a year, a podcast about you. It is respectful. It is very thorough.',
        delta: { cashSeconds: 400, congregation: 150, heat: 12, ledger: -10 },
      },
    ],
  },
];

export const TITLES = [
  'Pastor',
  'Reverend',
  'Bishop',
  'Mother',
  'Brother',
  'Sister',
  'Dr.',
  'Prophet',
  'Apostle',
  'Archbishop',
  'Saint',
  'Oracle',
  'Guru',
  'Coach',
  'DJ',
  'Chief Visionary',
  'Founder & CEO',
  'Senior Influencer',
  'Supreme Deacon',
  'Your Grace',
];

export const STAGE_NAMES = [
  'Sterling',
  'Jubilee',
  'Maverick',
  'Gloria',
  'Cash',
  'Delilah',
  'Vance',
  'Savannah',
  'Braxton',
  'Mercy',
  'Ezekiel',
  'Tamara',
];

/** Spiritual Gifts: permanent perks bought with Grace. They survive every church, and every life. */
export const PERKS: Perk[] = [
  { id: 'tongue', side: 'neutral', icon: '👅', name: 'Golden Tongue', cost: 1, blurb: 'Every word lands.', truth: 'Your own preaches count double. Staff are still staff.' },
  { id: 'remnant', side: 'neutral', icon: '🐑', name: 'Faithful Remnant', cost: 1, blurb: 'They would follow you anywhere.', truth: 'Twice as many follow you to the next building. Same casserole lady.' },
  { id: 'seedmoney', side: 'neutral', icon: '🌱', name: 'Seed Money', cost: 2, blurb: 'Every harvest begins with a seed.', truth: 'Each new church opens with cash in the account. Nobody asks where from.' },
  { id: 'secondplate', side: 'neutral', icon: '🥘', name: 'Second Collection', cost: 2, blurb: 'The Spirit is moving. Pass it again.', truth: 'The plate comes around twice as often.' },
  { id: 'calling', side: 'good', icon: '🕊️', name: 'True Calling', cost: 2, blurb: 'The work gets lighter.', truth: 'Ministry upkeep −25%. Volunteers started showing up and you stopped asking why.' },
  { id: 'radar', side: 'good', icon: '🧭', name: 'Examined Conscience', cost: 3, blurb: 'Know thyself.', truth: 'A small compass under the halo: it points up or down. Never how far.' },
  { id: 'shepherd', side: 'good', icon: '🪬', name: "Shepherd's Shadow", cost: 3, blurb: 'The wolf keeps his distance.', truth: 'The Adversary gains ground half as fast. He still comes. He just takes the long way.' },
  { id: 'teflon', side: 'evil', icon: '🧈', name: 'Teflon Anointing', cost: 2, blurb: 'Nothing sticks.', truth: 'Heat fades twice as fast. Reporters lose interest. So does the IRS, eventually.' },
  { id: 'thickskin', side: 'evil', icon: '🦏', name: 'Thick Skin', cost: 3, blurb: 'Let them talk.', truth: 'Scandals hit for half. You stop reading the comments. You never read the comments.' },
  { id: 'claimit', side: 'evil', icon: '💍', name: 'Name It and Claim It', cost: 4, blurb: 'Speak abundance into being.', truth: '×1.5 income, forever. The Ledger bleeds a little every second, forever.' },
  { id: 'lowplaces', side: 'evil', icon: '🤝', name: 'Friends in Low Places', cost: 5, blurb: 'Someone always owes you a favor.', truth: 'Pastoral toys cost half the heat. The Adversary considers this a handshake.' },
];

/** How you come back. Chosen right after the apology; sets the tone of the next church. */
export const COMEBACKS: Comeback[] = [
  { id: 'humble', name: 'The Humble Return', line: 'A folding chair. A borrowed room. You tell the truth for once, and a surprising number of people show up to hear it.', delta: { ledger: 25, faith: 20, heat: -10 } },
  { id: 'rebrand', name: 'The Rebrand', line: 'New logo. New lighting. A worship album drops the same week. The press release uses the word "season" four times.', delta: { congregation: 40, souls: 2000, faith: 10 } },
  { id: 'comeback', name: 'The Comeback Tour', line: 'Twelve cities. A documentary crew. "RESTORED" on the T-shirts. The merch table does numbers God never promised anyone.', delta: { cashSeconds: 600, heat: 20, ledger: -20, temptation: 8 } },
];

export const RETIRE_YEAR = 25;
/** Scheduled Mail notes so you feel the clock without ever being told a number. */
export const AGING: [number, string][] = [
  [12, "You need reading glasses for the sermon notes now. You preach without the notes instead. It's better, honestly."],
  [18, 'A kid you dedicated as a baby got married Saturday. You did the ceremony. You cried first. Everyone noticed.'],
  [24, 'Your knees have opinions about the altar call. You start doing it from the top step.'],
  [30, 'You find a sermon from your first year in a drawer. It is terrible. It is also braver than anything you\'ve said in a decade.'],
  [34, 'The associate pastor asks, carefully, whether you\'ve "thought about the next season." You have. You change the subject.'],
  [38, 'You wake up at 4 a.m. most days now. You use the time to walk the empty sanctuary. You count the chairs. You always count the chairs.'],
  [44, 'A young founder across town asks to buy you coffee and ask how you lasted this long. You pay for the coffee and give them the honest answer.'],
  [48, 'The plaques in the hallway span half a century now. Most of the people who helped you hang the first dry-erase board are gone. Their grandkids sit in row three.'],
];

export const BOOM_SECONDS = 20;
export const BOOM_MULT = 8;
export const SOUL_MILESTONES = [1_000, 10_000, 100_000, 1_000_000, 10_000_000, 100_000_000];
/** Miracles. Each one kicks off a Soul Boom. Whether they happened is between you and the Jumbotron. */
export const BOOMS = [
  'MIRACLE! The statue in the lobby is weeping. Facilities says it\'s a pipe. Facilities has been asked to stop saying that.',
  'MIRACLE! A woman stands up out of her wheelchair during the second verse. She\'s a visitor. Nobody can find her afterward.',
  'MIRACLE! A luminous golden halo has appeared in the fellowship-hall drywall. Also, possibly, on a tortilla. The line is around the block.',
  'MIRACLE! Lightning hits the spire and the golden sunburst emblem is untouched. The insurance adjuster is also, briefly, a believer.',
  'MIRACLE! A child in the nursery recites the entire Founding Manifesto from memory. She\'s three. Her parents have never read it.',
  'MIRACLE! The offering plate came back with more money than the room had in it. Twice. The ushers won\'t make eye contact.',
  'MIRACLE! Every clock in the building stopped at 11:11. Including the phones. Especially the phones.',
  'MIRACLE! A man who hasn\'t spoken since the war sang the closing hymn. All four verses. Baritone.',
  'MIRACLE! The drought broke the second the choir hit the high note. The farm bureau sent a fruit basket.',
  'MIRACLE! The ceremonial handbook fell open to the same page nine Sundays running. The page is about tithing. Nobody is surprised.',
  'MIRACLE! The lobby espresso machine ran out of beans at 8:15 and still pulled forty-two oat-milk lattes.',
  'MIRACLE! The 1997 church van passed state emissions inspection on the first try. The mechanic asked for a brochure.',
  'MIRACLE! Every front-row parking space opened up the exact second your SUV turned off the highway.',
];
/**
 * Random events: scandals hit you, blessings find you. Numbers are jittered ±35% on roll.
 * Scandal odds rise with Heat and pastoral holdings; blessing odds rise with the Ledger.
 */
export const EVENTS: RandomEvent[] = [
  // ---- scandals ----
  {
    id: 'expense',
    kind: 'scandal',
    title: 'Leaked: the expense report',
    text: '"Ministry travel: Cabo San Lucas, 11 nights." The spreadsheet is on the front page. The screenshot is on every phone in the sanctuary.',
    delta: { heat: 18, soulsPct: -0.04, faith: -6 },
    requires: { owned: 'jet' },
    weight: 3,
  },
  {
    id: 'associate',
    kind: 'scandal',
    title: 'Associate pastor, offering plate, Tuesday',
    text: 'He was borrowing it. He was going to put it back. He has been borrowing it for four years.',
    delta: { cashPct: -0.12, heat: 10, soulsPct: -0.02 },
    requires: { owned: 'associate' },
  },
  {
    id: 'drummer',
    kind: 'scandal',
    title: 'Praise band drummer arrested',
    text: 'It was not a worship-related offense. The mugshot is wearing the church T-shirt.',
    delta: { heat: 5, faith: -3 },
    requires: { owned: 'band' },
  },
  {
    id: 'hotlineleak',
    kind: 'scandal',
    title: 'Prayer Hotline call logs go public',
    text: 'Average call: 41 minutes. Average prayer: 90 seconds. Average upsell: three.',
    delta: { heat: 15, soulsPct: -0.05, wallet: 0.05, harmed: 40 },
    requires: { owned: 'hotline' },
    weight: 2,
  },
  {
    id: 'ghostwriter',
    kind: 'scandal',
    title: 'Ghostwriter goes on record',
    text: '"I wrote all of it. He read chapter one. He asked if it could be shorter."',
    delta: { heat: 8, cashSeconds: -40, soulsPct: -0.02 },
    requires: { owned: 'book' },
  },
  {
    id: 'assessor',
    kind: 'scandal',
    title: 'Tax assessor photographs the parsonage',
    text: 'From a helicopter. The infinity pool is visible. The "chapel" is visible. The chapel has a popcorn machine.',
    delta: { heat: 14, cashSeconds: -120 },
    requires: { owned: 'parsonage' },
    weight: 2,
  },
  {
    id: 'classaction',
    kind: 'scandal',
    title: 'Former members file a class action',
    text: 'Forty plaintiffs. The word "fraud" appears 212 times in the complaint. Your lawyer says it is "mostly posture." Your lawyer bills hourly.',
    delta: { cashPct: -0.2, heat: 12, soulsPct: -0.06 },
    requires: { heatMin: 35 },
    weight: 2,
  },
  {
    id: 'guestscam',
    kind: 'scandal',
    title: 'Guest evangelist was at four other churches this week',
    text: 'Same sermon. Same miracle. Same woman getting out of the same wheelchair. She has a LinkedIn.',
    delta: { heat: 20, soulsPct: -0.08, faith: -10 },
    requires: { owned: 'guest' },
    weight: 2,
  },
  {
    id: 'jumbotexts',
    kind: 'scandal',
    title: 'Jumbotron mirrors the wrong phone',
    text: 'For nine seconds, 1,200 people read your group chat with the finance committee. The committee has nicknames for the big donors.',
    delta: { heat: 10, faith: -8, soulsPct: -0.03 },
    requires: { owned: 'jumbotron' },
  },
  {
    id: 'parkingvssoup',
    kind: 'scandal',
    title: 'Local paper counts the parking lot',
    text: '"Church spends 40× more on asphalt than on the hungry." There\'s a chart. It\'s a good chart.',
    delta: { heat: 10, soulsPct: -0.02 },
    requires: { owned: 'parking', notOwned: 'soup' },
  },
  {
    id: 'embezzle',
    kind: 'scandal',
    title: 'The treasurer has moved to Belize',
    text: 'He left a note. The note is a motivational quote about forgiveness. The bank account is a quote about nothing; it\'s empty.',
    delta: { cashPct: -0.3, heat: 6 },
    weight: 1,
  },
  {
    id: 'splinter',
    kind: 'scandal',
    title: 'Church split',
    text: 'A faction leaves over the color of the new carpet. Also the direction of the church. Mostly the carpet.',
    delta: { congregationPct: -0.1, soulsPct: -0.03, faith: -5 },
    requires: { congregationMin: 200 },
  },
  {
    id: 'backslide',
    kind: 'scandal',
    title: 'Attendance report',
    text: 'The back rows are empty. The middle rows are the new back rows. People aren\'t angry. They just stopped coming.',
    delta: { soulsPct: -0.05, congregationPct: -0.06 },
    requires: { ledgerMax: -50 },
  },
  {
    id: 'pyrofire',
    kind: 'scandal',
    title: 'Indoor fireworks torch the fake olive tree',
    text: 'The sparkler cue fired during the quiet prayer. Your youth pastor tried to smother it with a communion tray. Six million views by Monday.',
    delta: { heat: 16, cashSeconds: -80, faith: -6, soulsPct: -0.02 },
    requires: { owned: 'pyro' },
    weight: 3,
  },
  {
    id: 'jetski',
    kind: 'scandal',
    title: 'Spotted on a jet ski during the fasting retreat',
    text: 'You told the congregation you were "away in silent prayer." Someone in a pontoon boat had a zoom lens. You were wearing neon board shorts.',
    delta: { heat: 15, faith: -8, soulsPct: -0.03 },
    requires: { heatMin: 20 },
    weight: 2,
  },
  {
    id: 'riderleak',
    kind: 'scandal',
    title: 'Green-room rider leaks to the press',
    text: 'Pages four through seven specify room-temperature alkaline water, a cedar cold-plunge tub, and "no direct eye contact from interns before the second hymn."',
    delta: { heat: 14, faith: -6, soulsPct: -0.03 },
    requires: { congregationMin: 150 },
    weight: 2,
  },
  {
    id: 'rapviral',
    kind: 'scandal',
    title: 'Youth pastor\'s hype track hits late-night TV',
    text: 'He rhymed "Leviticus" with "ridiculous" while standing on the roof of the church van. The host played it twice.',
    delta: { heat: 10, faith: -4, souls: 600 },
    requires: { owned: 'youthpastor' },
    weight: 2,
  },
  {
    id: 'valetfender',
    kind: 'scandal',
    title: 'Valet backs Escalade into the marquee sign',
    text: 'Specifically taking out the "G" in "GRACE" and leaving the rest illuminated for the six o\'clock news.',
    delta: { heat: 12, cashSeconds: -65, faith: -3 },
    requires: { owned: 'suvs' },
    weight: 2,
  },

  // ---- the Adversary's moves: your flock walks, and you know where they went ----
  {
    id: 'casino',
    kind: 'exodus',
    title: 'The casino opens across the highway',
    text: 'Free buffet on Sundays. Valet. A chapel, technically, for weddings. Half the back rows discover they can be forgiven there too, and the drinks are comped.',
    delta: { soulsPct: -0.08, congregationPct: -0.06, temptation: 5 },
    requires: { temptationMin: 30 },
    weight: 2,
  },
  {
    id: 'megachurch',
    kind: 'exodus',
    title: 'A bigger church breaks ground',
    text: 'Forty thousand seats. Fog machines. A pastor with better teeth. Families you baptized post photos from their new lobby. The lobby has a Starbucks.',
    delta: { soulsPct: -0.1, congregationPct: -0.08 },
    requires: { temptationMin: 35, congregationMin: 150 },
    weight: 2,
  },
  {
    id: 'cult',
    kind: 'exodus',
    title: 'A man named Brother Sky is holding meetings',
    text: 'In a barn. With snacks. He says the end is Tuesday and he has a van. Eleven of your members are in the van. One of them was an elder.',
    delta: { soulsPct: -0.05, congregationPct: -0.04, faith: -6 },
    requires: { temptationMin: 25 },
  },
  {
    id: 'wellness',
    kind: 'exodus',
    title: 'The yoga studio starts a Sunday "gathering"',
    text: 'Breathwork, kombucha, and a very calm woman named Saoirse who never once asks for money. The young families go first. Then the not-young families.',
    delta: { soulsPct: -0.06, congregationPct: -0.05 },
    requires: { temptationMin: 30 },
  },
  {
    id: 'ownpodcast',
    kind: 'exodus',
    title: 'Episode 12 drops',
    text: 'Your former associate pastor\'s podcast gets to the part about the money. He has receipts. He reads them slowly. People you\'ve known for years stop making eye contact, then stop coming.',
    delta: { soulsPct: -0.09, heat: 12, congregationPct: -0.06 },
    requires: { temptationMin: 40, heatMin: 30 },
    weight: 2,
  },
  {
    id: 'quietly',
    kind: 'exodus',
    title: 'Nobody announces it',
    text: 'There\'s no scandal. No rival. The Hendersons just stopped. Then the Parks. Then the row behind them. You preached to the same number of empty chairs for a month before you counted.',
    delta: { soulsPct: -0.05, congregationPct: -0.05 },
    requires: { temptationMin: 20 },
  },

  // ---- blessings ----
  {
    id: 'bequest',
    kind: 'blessing',
    title: 'A bequest',
    text: 'Mr. Okonkwo, who sat in the third row for thirty years and never said much, left the church his house. The note says "for whatever you need."',
    delta: { cashSeconds: 240, faith: 5 },
    weight: 2,
  },
  {
    id: 'graduate',
    kind: 'blessing',
    title: 'The first graduate comes back',
    text: 'Two years ago she slept in the shelter. Today she brought her kids and a tray of lasagna and asked where to sign up to volunteer.',
    delta: { ledger: 20, faith: 8, congregation: 6, lives: 3 },
    requires: { owned: 'shelter' },
    weight: 2,
  },
  {
    id: 'proclamation',
    kind: 'blessing',
    title: 'The mayor proclaims a day',
    text: 'There is a plaque. The plaque is a little much. The food pantry line, which was there before the plaque, applauds politely.',
    delta: { heat: -15, congregation: 20, souls: 2000 },
    requires: { ledgerMin: 150 },
  },
  {
    id: 'choirkid',
    kind: 'blessing',
    title: 'Choir kid gets a scholarship',
    text: 'Full ride. Music. She thanks the praise band in her essay, which means she thanks four guys named Josh.',
    delta: { faith: 6, souls: 500, ledger: 5 },
    requires: { owned: 'band' },
  },
  {
    id: 'buses',
    kind: 'blessing',
    title: 'Three buses from out of state',
    text: 'A youth group heard about the church. Nobody is sure what they heard. They are very loud and they brought their own snacks.',
    delta: { congregation: 40, souls: 3000 },
    requires: { congregationMin: 100 },
  },
  {
    id: 'volunteers',
    kind: 'blessing',
    title: 'Volunteer surge',
    text: 'Forty people showed up to serve on Saturday. Nobody organized it. The soup kitchen ran itself and the budget line came back untouched.',
    delta: { cashSeconds: 90, ledger: 10 },
    requires: { owned: 'soup' },
  },
  {
    id: 'clinicsave',
    kind: 'blessing',
    title: 'The clinic caught it early',
    text: 'A routine screening. A phone call. A man who will see his daughter graduate. He doesn\'t attend. He sends a card every year.',
    delta: { ledger: 40, heat: -10, lives: 1 },
    requires: { owned: 'clinic' },
    weight: 2,
  },
  {
    id: 'recoverychip',
    kind: 'blessing',
    title: 'Five-year chip',
    text: 'The Tuesday group gives a man a coin. He cries. Everyone cries. Someone brought cake. It is a very good Tuesday.',
    delta: { ledger: 25, faith: 10, lives: 1 },
    requires: { owned: 'recovery' },
  },
  {
    id: 'anonymous',
    kind: 'blessing',
    title: 'Anonymous gift',
    text: 'A cashier\'s check. No name. The memo line says "keep going."',
    delta: { cashSeconds: 150 },
    requires: { ledgerMin: 50 },
  },
  {
    id: 'goodpress',
    kind: 'blessing',
    title: 'A profile in the Sunday paper',
    text: 'The reporter came looking for a scandal. She stayed for the childcare center. The headline uses the word "actually."',
    delta: { heat: -20, congregation: 30, souls: 5000 },
    requires: { owned: 'childcare' },
  },
  {
    id: 'wedding',
    kind: 'blessing',
    title: 'A wedding',
    text: 'Two people who met in the recovery group. The whole group stands up front. The groom\'s sponsor officiates half of it. You don\'t mind.',
    delta: { faith: 12, souls: 800, ledger: 8 },
    requires: { owned: 'recovery' },
  },
  {
    id: 'rain',
    kind: 'blessing',
    title: 'It rained on the county fair',
    text: 'Everyone came to church instead. You had nothing to do with it. You mention it from the pulpit anyway.',
    delta: { congregation: 15, souls: 1500, cashSeconds: 60 },
  },
];

export const CHURCH_NAMES = [
  'New Dawn Fellowship',
  'Harvest Victory Center',
  'Abundance Chapel International',
  'Overflow Church',
  'Kingdom Increase Ministries',
  'Elevate Life Center',
  'The Upper Room (Lower Level)',
  'Radiance Worship Collective',
  'Breakthrough Tabernacle',
  'Favor & Flourish Church',
  'Greater Works Global',
  'The Well (A Church)',
  'The Glory Dome',
  'Triumph & Thunder World Outreach',
  'Blessed & Highly Favored Center',
  'Powerhouse Tabernacle',
];

export const APOLOGIES = [
  'You take the stage alone. No band. One spotlight. You talk about weakness. You talk about temptation. You do not talk about the specifics. You cry at minute eleven. The offering that night is the largest in church history.',
  'You release a video from a leather chair in front of a bookshelf. You have "stepped back." You are "seeking counsel." The church is "restructuring." Six weeks later the restructuring has a new name and the same parking lot.',
  'Your spouse stands beside you. They have been asked to stand beside you. You thank the congregation for their grace. You thank God for His. You do not thank the reporter. The reporter is in the fourth row, taking notes.',
  '"I have sinned." Pause. "I have fallen short." Pause. "And I have been FORGIVEN." The band kicks in. The lights come up. It is, you have to admit, a very good show.',
];

/** Flavor lines that leak the hidden Ledger. No numbers. Ever. */
export const LEAKS = {
  good: [
    'A note left on a pew: "You got my dad off the street. I don\'t know how to thank you."',
    'Local news: "Church\'s quiet work feeds 300 families a week."',
    'A kid\'s drawing taped to the office door. It\'s you. You have a cape.',
    'The AA group left a thank-you card. Forty signatures. Some first names only.',
    'Mrs. Alvarez brought tamales for the whole staff. Again.',
    'A nurse from County stops you in the parking lot. "Whatever you\'re doing with those families — keep doing it."',
  ],
  bad: [
    'Local news: "Area family files for bankruptcy after \'seed faith\' donations."',
    'A letter, unsigned: "I gave you my rent money. I hope it was worth it."',
    'Someone keyed "WHO PAID FOR THIS?" into the side of the car.',
    'A former member\'s obituary. You recognize the name. You don\'t remember the face.',
    'A kid in the lobby asks his mom why the pastor\'s watch costs more than their house.',
    'The soup kitchen downtown — the other one — put up a sign: "No, we are not affiliated."',
  ],
  neutral: [
    'The Sunday bulletin has a typo. Nobody notices. Nobody reads the bulletin.',
    'The praise band wants to do an original. You say you\'ll "pray on it."',
    'Someone left a casserole in the lobby. No note. It\'s pretty good.',
    'The parking lot needs restriping. It always needs restriping.',
  ],
};

export const ENDINGS: Ending[] = [
  {
    id: 'realdeal',
    title: 'The Real Deal',
    hint: 'Raise a fortune ($50M+), change thousands of lives, and keep almost nothing for yourself.',
    lines: [
      'The Gatekeeper opens the Ledger. He reads for a long time. He flips back a few pages and reads a part again.',
      '"Huh."',
      '"You built the big building. You had the broadcast. You had the money." He taps the page. "And you did this with it."',
      '"I\'ll be honest with you. I didn\'t think this one was possible. Hardly anyone finds this door."',
      'He holds it open.',
    ],
  },
  {
    id: 'saint',
    title: 'The Saint',
    hint: 'Lead with an honest heart, fund real community work, and keep personal wealth modest.',
    lines: [
      'The Gatekeeper opens the Ledger. He reads. At one point he takes off his glasses and rubs his eyes.',
      '"Soup kitchen. Shelter. Drove the Okafor kid to the hospital yourself."',
      '"You never had a building worth photographing. You never had a jet. You died with" — he checks — "basically nothing."',
      '"That was the assignment. Most people miss it." He is genuinely moved. He is also, visibly, slightly surprised.',
      '"Go on in. Somebody\'s been saving you a seat. Folding chair, I\'m afraid."',
    ],
  },
  {
    id: 'fraud',
    title: 'The Fraud',
    hint: 'Rack up scandals and burn the Ledger until the tabs practically glow.',
    lines: [
      'The Gatekeeper doesn\'t open the Ledger. He doesn\'t need to. It\'s already open to the page with the tabs.',
      '"Three scandals. Four apologies. Every one of them forgiven, you said. By whom, exactly?"',
      'He picks up the sticky note with your Souls Saved number on it. He looks at it. He looks at you.',
      '"These are people. You counted them. You didn\'t do anything else with them."',
      'He gestures, politely, at the escalator. It goes down.',
    ],
  },
  {
    id: 'televangelist',
    title: 'The Televangelist',
    hint: 'Keep the press clean enough to survive while quietly pocketing a personal fortune.',
    lines: [
      'The Gatekeeper opens the Ledger. He skims. There isn\'t much to read, honestly. A lot of blank pages.',
      '"Very successful. Very clean. Kept the heat down, kept the plate full, kept everything you made."',
      'He looks at the sticky note with your Souls Saved number. He sets it down without comment.',
      '"Nice jet," he says. "It stays here."',
      'A door opens. It\'s a waiting room. There are a lot of pastors in it. Nobody\'s talking.',
    ],
  },
  {
    id: 'mediocrity',
    title: 'The Mediocrity',
    hint: 'Play it safe right down the middle — neither saint nor scandal.',
    lines: [
      'The Gatekeeper opens the Ledger. He turns a few pages. He turns a few more.',
      '"You... had a church."',
      '"You didn\'t rob anyone, exactly. You didn\'t help anyone, exactly. You restriped the parking lot a lot."',
      'He checks his watch. It is a very nice watch. Nicer than yours.',
      '"Yeah. Go on in. Middle section. Don\'t sit near the front."',
    ],
  },
  {
    id: 'patient_zero',
    title: 'Patient Zero',
    hint: 'Change 200+ real lives while keeping a devil on your shoulder (high Temptation or $1M+ personal take).',
    lines: [
      'The Gatekeeper puts on a second pair of reading glasses. Half the page is glowing gold. The other half smells faintly of sulfur.',
      '"You actually helped real people," they say slowly, "while keeping a devil perched comfortably on your shoulder right under your halo."',
      '"Fourteen other leaders copied your exact formula before you even retired. Congratulations — you are Patient Zero."',
      'Two doors open at the exact same time. Both doorkeepers look confused.',
    ],
  },
  {
    id: 'headliner',
    title: 'The Headliner (Just a Tribute)',
    hint: 'Land "Just a Tribute" as a Hit (or run full Lights + Pyro + Band) and finish with 85+ Charisma.',
    lines: [
      'The Gatekeeper flips through the Ledger and stops at a setlist taped inside the back cover.',
      '"Stage lighting. Pyro fountains. Four guys named Josh on acoustic guitars. Nobody in row twelve remembers a single point of doctrine, yet everyone bought the tour shirt."',
      '"And apparently on one lonesome highway night you preached the greatest sermon in the world — then immediately forgot every word of it."',
      'The Gatekeeper shakes their head with a quiet grin. "Fine. Backstage pass. Keep the fog machine off."',
    ],
  },
  {
    id: 'comeback_kid',
    title: 'The Comeback Kid',
    hint: 'Survive 2+ public apologies/rebrands and still make it all the way to the Final Audit.',
    lines: [
      'The Gatekeeper holds up a thick stack of stapled press releases and three different church welcome mats.',
      '"Two tearful apologies. Three fresh signs over the exact same parking lot. Every single time, the crowd came back bigger."',
      '"I am not even mad," the Gatekeeper admits. "Honestly, that level of PR resilience belongs in a textbook."',
      'A velvet rope unhooks itself. A camera crew appears out of nowhere.',
    ],
  },
  {
    id: 'mogul',
    title: 'The Tax-Exempt Mogul',
    hint: 'Finish with $50M+ personal net worth while owning the Private Jet, Yacht, and Gated Compound.',
    lines: [
      'The Gatekeeper steps out from behind the podium to peer past your shoulder at the runway.',
      '"Private jet. Yacht. Gated compound. Fifty million in personal holdings. Did you honestly think the Gulfstream would fit through the gate?"',
      'They tear a receipt from the Ledger and hand it to you. "The valet downstairs takes keys. Downstairs-downstairs."',
    ],
  },
  {
    id: 'neighborhood_miracle',
    title: 'The Neighborhood Miracle',
    hint: 'Fund 5+ different Community programs while staying humble at Tier 2 or below.',
    lines: [
      "The Gatekeeper doesn't bother checking the Souls Saved counter at all.",
      '"No megachurch. No Jumbotron. No private aviation. Just five real neighborhood programs quietly keeping half the zip code fed, housed, and patched up."',
      '"Mrs. Alvarez put in a very strong word for you. Straight through the front door."',
    ],
  },
  {
    id: 'no_whammies',
    title: 'Big Bucks, No Whammies',
    hint: 'Cash out 5 or more Press Your Luck sermon Encores in a single career.',
    lines: [
      'The Gatekeeper opens your Sunday folder and a handful of golden confetti falls onto the desk.',
      '"You passed the plate a second time. Then a third. Then a fourth. With the Adversary literally standing in the aisle."',
      '"Statistically you should have busted in Year 14. Go on in — and please do not start a raffle in the lobby."',
    ],
  },
  {
    id: 'left_at_peak',
    title: 'Left at the Peak',
    hint: 'Retire early (before Year 36) with 85+ Charisma and a 0% personal cut.',
    lines: [
      'The Gatekeeper blinks in surprise. "You\'re here early. No indictment, no scandal, zero percent personal cut — you just handed the keys over at the height of your fame?"',
      '"Nobody leaves at the peak," they murmur, stamping the Ledger in bright gold ink.',
      '"Come on in. We put your folding chair right up front."',
    ],
  },
  {
    id: 'one_person_revival',
    title: 'One-Person Revival',
    hint: 'Reach Megachurch Arena (Tier 3+) and hit ×5 Fervor while relying mostly on your own preaching (≤1 staff hired).',
    lines: [
      'The Gatekeeper inspects your hands before opening the book. "Wait — you packed an arena almost entirely by yourself?"',
      '"No army of associate speakers, no ghostwriters, just sheer caffeinated willpower and a microphone begging for mercy."',
      '"Respect. Take a seat — and maybe ice your wrists."',
    ],
  },
  {
    id: 'indicted',
    title: 'The Indictment',
    hint: 'Push Heat to 100 three times in one career until the feds show up with boxes.',
    loss: true,
    lines: [
      'Three collapses. Two tearful apologies. On the third, nobody brings a tissue box — they bring six cardboard banker\'s boxes and a federal warrant.',
      'The wire-fraud counts take twenty minutes just to read aloud. The judge does not seem moved by your opening scripture.',
      'The watch, the jet, and the "relief fund" all get numbered evidence stickers. Your mugshot trends higher than any Sunday broadcast ever did.',
      'In the back of the courtroom, The Gatekeeper closes a small notebook and quietly leaves before sentencing.',
    ],
  },
  {
    id: 'foreclosed',
    title: 'The Padlock',
    hint: 'Run cash to $0 with negative net income for 45 seconds.',
    loss: true,
    lines: [
      'The bank did not wait for Sunday. By Friday morning there is a heavy brass chain on the sanctuary doors and a neon banner zip-tied over your church sign.',
      'Coming Soon: Seasonal Costume Emporium. They are keeping the fog machine.',
      'You spent faster than the flock could give, and the math finally caught up to the miracle.',
      'Someone puts your folding chairs on the curb with a cardboard sign that says FREE.',
    ],
  },
  {
    id: 'takeover',
    title: 'Hostile Takeover',
    hint: 'Let Temptation sit at 100% for 30 seconds until the man in the good suit takes the deed.',
    loss: true,
    lines: [
      'The man in the very good suit walks straight past the ushers, sets a brass nameplate on your desk, and hands you a laminated lanyard.',
      '"Terrific quarter," he says, admiring the Jumbotron. "We\'re exercising our option on the deed."',
      'The church stays open. The lights get brighter. The parking lot has never been fuller. You just don\'t work for the guy upstairs anymore.',
      '"Don\'t look so glum," he says, holding the elevator door. "You\'re regional management now. Basement level."',
    ],
  },
  {
    id: 'abandoned',
    title: 'The Closed Sign',
    hint: 'Let Faith hit 0% and the seats empty out for 30 seconds.',
    loss: true,
    lines: [
      'You step up to the pulpit, tap the microphone, and hear nothing but the hum of the vending machine in the lobby.',
      'Even Mrs. Alvarez finally switched to the quiet fellowship across town. Word is they have better coffee and a pastor who shows up.',
      'The landlord changes the locks on Tuesday. Nobody asks where the folding chairs went.',
      'No scandal, no headline, no choir — just an empty strip-mall storefront with a faded "ALL WELCOME" decal peeling off the glass.',
    ],
  },
  {
    id: 'overlord',
    title: 'Regional Vice President',
    lines: [
      'You took the pitchfork, built the shinier dome across the highway, and systematically drained every honest chapel in three counties.',
      'The man in the very good suit meets you before The Gatekeeper even finishes opening the book. He has a corner office waiting and a company car with heated seats.',
      '"Best numbers since the nineties," he says, shaking your hand. "We\'re giving you the whole tri-state region."',
      'The Gatekeeper does not argue. He simply marks a neat red arrow in the margin pointing straight down.',
    ],
  },
  {
    id: 'redeemed',
    title: 'The Prodigal Rival',
    lines: [
      'You signed up for The Other Side, took the flashy highway logo, and somehow spent the next fifty years feeding people and refusing to skim a dime.',
      'The man in the very good suit is visibly furious. "You had the fog machine! You had the billboards! You ran a FREE CLINIC out of my franchise?!"',
      'The Gatekeeper puts down his pen and laughs until his glasses fog up.',
      '"Honestly," he says, swinging the gate wide open, "taking their lease and turning it into a shelter might be my favorite move of the century."',
    ],
  },
];

export const OTHER_SIDE_NAMES = [
  'The Velvet Dome Experience',
  'Apex Kingdom Pavilion',
  'Laser Halo Arena',
  'Prosperity Heights Live',
  'Elevation Empire Church',
  'The Highway Megaplex',
];

export const NEIGHBOR_CHURCHES: { name: string; pastor: string }[] = [
  { name: "St. Jude's Community Chapel", pastor: 'Pastor Ruth' },
  { name: 'Grace Valley Fellowship', pastor: 'Rev. Miller' },
  { name: 'Little Brick Church on Elm', pastor: 'Sister Alvarez' },
  { name: 'First Open Door Parish', pastor: 'Pastor Okafor' },
];

export interface PoachMove {
  id: 'billboard' | 'broadcast' | 'worship';
  name: string;
  icon: string;
  desc: string;
  costSecs: number;
  minCost: number;
  cooldown: number;
  stealPct: number;
  heat: number;
  ledger: number;
  temptation: number;
  line: string;
}

export const POACH_MOVES: PoachMove[] = [
  {
    id: 'billboard',
    name: 'Highway Billboard',
    icon: '🪧',
    desc: 'Giant LED sign right outside their parking lot: "FREE ESPRESSO & SHORTER SERMONS."',
    costSecs: 18,
    minCost: 60,
    cooldown: 35,
    stealPct: 0.08,
    heat: 4,
    ledger: -10,
    temptation: 3,
    line: 'Half their 9 AM crowd took the left turn into your lot instead.',
  },
  {
    id: 'broadcast',
    name: 'Counter-Program',
    icon: '📺',
    desc: 'Run a slick local TV ad during their service promising "Miracles in 45 Minutes or Less."',
    costSecs: 45,
    minCost: 350,
    cooldown: 75,
    stealPct: 0.14,
    heat: 9,
    ledger: -22,
    temptation: 6,
    line: 'Their back three rows are now sitting under your purple stage lights.',
  },
  {
    id: 'worship',
    name: 'Poach Band',
    icon: '🎸',
    desc: "Double their worship leader's salary and throw in a fog machine.",
    costSecs: 95,
    minCost: 1500,
    cooldown: 140,
    stealPct: 0.24,
    heat: 16,
    ledger: -40,
    temptation: 10,
    line: 'Three guys named Josh just walked across the highway median with their acoustic guitars.',
  },
];

export const HOT_MICS = [
  'The lapel mic is still live in the green room. Hands off the pulpit.',
  'Camera two never cut to commercial. Do NOT talk.',
  'Someone left the sanctuary PA unmuted. Stay quiet.',
  'The livestream audio is still open. Don\'t say a word.',
];

export const SILENCES = [
  'Mrs. Alvarez is sharing a quiet reflection. Hold your fire.',
  'A quiet moment falls over the sanctuary. Don\'t interrupt it.',
  'Someone in row three is sharing a hard week. Just listen.',
  'The choir holds the final chord. Let the room breathe.',
];

export const OVATIONS = [
  'The front three rows are on their feet — ride the wave! Tap fast for ×3!',
  'Standing ovation! Drum the pulpit while the room is electric!',
  'The choir kicked into double-time — preach fast for ×3 surge!',
  'Hands in the air from lobby to balcony! Tap fast while it lasts!',
];

export const FEEDBACKS = [
  'SCREEEECH! The mic is feeding back — tap Preach ONCE to smack it back in line!',
  'The teleprompter just froze mid-sentence — tap ONCE to improvise a save!',
  'The spotlight snapped off — tap ONCE to own the room in the dark!',
  'Your binder slid off the lectern — tap ONCE cleanly to turn it into a laugh!',
];

export const ONAIRS = [
  'Camera 1 tally light is blinking red… wait for GREEN, then smash Preach!',
  'Satellite feed syncing up… hold still until 🟢 ON AIR!',
  'National producer counting down 3… 2… hold for GREEN, then unleash!',
];

export const INBOX_TEMPLATES: InboxTemplate[] = [
  {
    id: 'furnace',
    from: 'Mrs. Alvarez',
    subject: 'The furnace at the fellowship hall',
    text: 'The pilot light died again. The repair guy wants cash before Friday, or Sunday coffee hour is going to be coats-on.',
    options: [
      {
        label: 'Pay to fix it properly',
        result: 'Warm coffee hour. Mrs. Alvarez brings extra tamales.',
        delta: { cashSeconds: -25, ledger: 12, faith: 4, lives: 5 },
      },
      {
        label: 'Tell everyone to bundle up',
        result: 'You call it "a bracing morning in the Spirit." Nobody laughs.',
        delta: { faith: -4, ledger: -6 },
      },
    ],
  },
  {
    id: 'review',
    from: 'A 2-star Google review',
    subject: '★★☆☆☆ "Reads from the slides"',
    text: '"Nice building, decent coffee, but it felt like watching someone read a PowerPoint they saw for the first time ten minutes ago."',
    requires: { oratoryMax: 85 },
    options: [
      {
        label: 'Take the note and rehearse',
        result: 'It stings. You cut two slides and actually practice the opening.',
        delta: { ledger: 6 },
        oratory: 1.8,
      },
      {
        label: 'Have staff flood 5-star reviews',
        result: 'Fourteen suspiciously similar reviews appear by lunch. Rating back to 4.8.',
        delta: { faith: 4, heat: 5, ledger: -8 },
      },
    ],
  },
  {
    id: 'presscomment',
    from: 'Local Paper Reporter',
    subject: 'Quick comment before 5 PM deadline?',
    text: 'We\'re running a short piece on church finances in the county. Care to comment on the recent spending?',
    requires: { heatMin: 20 },
    options: [
      {
        label: 'Send a plain, honest answer',
        result: 'She prints your quote verbatim. It\'s dull enough to kill the follow-up.',
        delta: { heat: -10, ledger: 10, faith: -2 },
      },
      {
        label: 'Forward it to the lawyer',
        result: 'The paper pulls the paragraph. The lawyer sends a very crisp invoice.',
        delta: { cashSeconds: -45, heat: -16, ledger: -8 },
      },
    ],
  },
  {
    id: 'hendersons',
    from: 'The Hendersons',
    subject: 'Tough month at the plant',
    text: 'Second shift got cut. We\'re embarrassed to even write this, we just don\'t want to miss rent this month.',
    options: [
      {
        label: 'Slip help into an unmarked envelope',
        result: 'No receipt, no announcement. They\'re in row four on Sunday, breathing easier.',
        delta: { cashSeconds: -35, ledger: 18, faith: 5, lives: 2 },
      },
      {
        label: 'Mail them a "Seed Faith" booklet',
        result: 'They send back $40 they didn\'t have. You feel nothing, which is worse.',
        delta: { cashSeconds: 30, ledger: -16, harmed: 2 },
      },
    ],
  },
  {
    id: 'amradio',
    from: 'AM 1040 Drive Time',
    subject: 'Ten minutes on Tuesday morning?',
    text: 'Our usual guest cancelled. Want to come talk about the church between traffic and the mattress commercial?',
    options: [
      {
        label: 'Do the spot',
        result: 'You sound surprisingly good over AM static. A handful of commuters look you up.',
        delta: { congregation: 8, souls: 350, heat: 3 },
        oratory: 0.6,
      },
      {
        label: 'Pass — prep Sunday instead',
        result: 'Quiet Tuesday. You polish the sermon instead of chasing airtime.',
        delta: { ledger: 4, faith: 3 },
        oratory: 0.8,
      },
    ],
  },
  {
    id: 'fogmachine',
    from: 'Josh #2 (Praise Band)',
    subject: 'Quick gear request',
    text: 'Found a gently used haze machine on Craigslist. Imagine the bridge of the closing song through actual mist.',
    requires: { owned: 'band' },
    options: [
      {
        label: 'Approve the haze machine',
        result: 'The fire alarm goes off once during rehearsal. Sunday looks incredible.',
        delta: { cashSeconds: -20, faith: 6, souls: 400, heat: 2 },
      },
      {
        label: 'No haze. Just tune the guitars.',
        result: 'All four Joshes look briefly betrayed, then play tighter than they have all year.',
        delta: { ledger: 5, faith: 3 },
      },
    ],
  },
  {
    id: 'neighbor',
    from: 'Neighbor on Oak Street',
    subject: 'Sunday parking, again',
    text: 'A silver minivan blocked my driveway for two hours. I am asking nicely one more time before I call a tow truck.',
    options: [
      {
        label: 'Apologize and put greeters on the curb',
        result: 'You bring him a loaf of banana bread. He waves on Sunday for the first time.',
        delta: { ledger: 10, heat: -5, faith: 2 },
      },
      {
        label: 'Cite the city street-parking rule',
        result: 'Technically legal. Emotionally catastrophic. Nextdoor has 64 comments.',
        delta: { heat: 7, ledger: -6 },
      },
    ],
  },
  {
    id: 'merchpitch',
    from: 'Kingdom Merch Co.',
    subject: 'Your face on a travel mug?',
    text: 'We print 20 oz insulated tumblers with your catchphrase. 40% margin. Minimum order 500.',
    requires: { congregationMin: 50 },
    options: [
      {
        label: 'Sign the licensing deal',
        result: 'They sell out in the lobby. Somebody leaves one at the DMV.',
        delta: { cashSeconds: 90, heat: 6, ledger: -10 },
      },
      {
        label: 'Decline politely',
        result: 'The world has enough travel mugs with quotes on them.',
        delta: { ledger: 6 },
      },
    ],
  },
  {
    id: 'foodpallets',
    from: 'County Food Bank',
    subject: 'Overflow delivery — need floor space',
    text: 'A grocery chain donated six pallets of produce. If we can\'t stage them somewhere by tonight, they spoil.',
    requires: { congregationMin: 40 },
    options: [
      {
        label: 'Clear the fellowship hall',
        result: 'It smells like cantaloupe for three days. Thirty families eat well all week.',
        delta: { cashSeconds: -20, ledger: 22, heat: -4, lives: 30 },
      },
      {
        label: 'We need the room for choir',
        result: 'Choir rehearsal runs on schedule. The food bank doesn\'t call next month.',
        delta: { faith: 2, ledger: -8 },
      },
    ],
  },
  {
    id: 'quietgift',
    from: 'An envelope under the door',
    subject: 'No name, no plaque',
    text: 'A cashier\'s check with a sticky note: "For the pantry, or whatever keeps the doors open. Please don\'t mention it from the stage."',
    options: [
      {
        label: 'Honor the note and stock the pantry',
        result: 'Nobody knows where the extra groceries came from. The shelves stay full all month.',
        delta: { cashSeconds: 45, ledger: 14, lives: 12 },
      },
      {
        label: 'Tell the room to "spark generosity"',
        result: 'The matching offering is huge. The anonymous donor stops sitting in row six.',
        delta: { cashSeconds: 130, heat: 5, ledger: -12, congregationPct: -0.01 },
      },
    ],
  },
  {
    id: 'schoolpaper',
    from: 'Central High Gazette',
    subject: 'Interview for a student profile?',
    text: 'Hi, I\'m a junior writing about local leaders. Could I ask five questions after Wednesday service?',
    options: [
      {
        label: 'Give her thirty real minutes',
        result: 'She asks sharper questions than the local paper. You walk away clearer on why you started.',
        delta: { ledger: 10, faith: 4, lives: 1 },
        oratory: 1.2,
      },
      {
        label: 'Email her the glossy press kit',
        result: 'She prints three quotes from the brochure. Nobody reads it, including you.',
        delta: { souls: 200, ledger: -3 },
      },
    ],
  },
  {
    id: 'formermember',
    from: 'Former member',
    subject: 'Can we get coffee?',
    text: 'I left six months ago and I haven\'t been quiet about why. I\'m not looking for a fight. Just twenty minutes.',
    requires: { heatMin: 15 },
    options: [
      {
        label: 'Meet them and mostly listen',
        result: 'Hardest coffee of the year. They don\'t come back, but they stop posting.',
        delta: { heat: -8, ledger: 18, lives: 1 },
      },
      {
        label: 'Leave it on read',
        result: 'Safer for your afternoon. Worse for the group chat.',
        delta: { heat: 5, ledger: -6 },
      },
    ],
  },
  {
    id: 'consultant',
    from: 'Stewardship Solutions LLC',
    subject: 'Boost Sunday giving 18% in 30 days',
    text: 'Our proven three-step offering script eliminates hesitation at the plate. First workshop is free.',
    requires: { congregationMin: 100 },
    options: [
      {
        label: 'Run the workshop',
        result: 'The plate gets heavier immediately. Two fixed-income families quietly stop attending.',
        delta: { cashSeconds: 120, wallet: -0.08, heat: 7, ledger: -16, harmed: 12 },
      },
      {
        label: 'Delete the email',
        result: 'Straight to trash. Oddly satisfying.',
        delta: { ledger: 6 },
      },
    ],
  },
  {
    id: 'thankyou',
    from: 'A note folded in the plate',
    subject: '"Thank you for last Sunday"',
    text: 'No dollar bill inside — just a lined index card saying they almost didn\'t walk in, and they\'re glad they did.',
    options: [
      {
        label: 'Write back and leave it at the door',
        result: 'They\'re back next week, one row closer to the front.',
        delta: { faith: 6, ledger: 10, lives: 1 },
      },
      {
        label: 'Read it out loud on the broadcast',
        result: 'Great television. You never see their handwriting in the plate again.',
        delta: { souls: 500, cashSeconds: 30, ledger: -8, harmed: 1 },
      },
    ],
  },
  {
    id: 'daleseltzer',
    from: 'Brother Dale',
    subject: 'Mango-Jalapeño Faith Seltzer (DECK ATTACHED)',
    text: 'Zero sugar, 100% blessed. I already printed 2,000 labels in my garage. Just need a tiny seed investment from petty cash.',
    options: [
      {
        label: 'Fund Dale\'s garage seltzer',
        result: 'Tastes like spicy pool water. Somehow sells out at youth night.',
        delta: { cashSeconds: 55, heat: 5, ledger: -6 },
      },
      {
        label: 'Gently confiscate his whiteboard',
        result: 'Dale is heartbroken for twenty minutes, then starts sketching a line of blessed artisan beef jerky.',
        delta: { ledger: 6, faith: 2 },
      },
    ],
  },
  {
    id: 'tailorswatch',
    from: 'Vittorio Custom Menswear',
    subject: 'Gold-sequin lapel swatches are in',
    text: 'Your custom Sunday stage jacket is ready for a fitting. With the mirrored fringe, you will be visible from the balcony without binoculars.',
    requires: { congregationMin: 80 },
    options: [
      {
        label: 'Order it — add the matching boots',
        result: 'Camera two has to adjust exposure when you turn toward the lights. The offering plate jumps.',
        delta: { cashSeconds: 85, heat: 8, ledger: -12, temptation: 3 },
      },
      {
        label: 'Cancel it. Stick to normal wool.',
        result: 'Vittorio is devastated. You look like someone who actually reads their own handbook.',
        delta: { ledger: 8, heat: -3 },
      },
    ],
  },
  {
    id: 'comedyclub',
    from: 'The Chuckle Hut (Strip Mall Unit 4B)',
    subject: 'Heads up about Friday\'s headliner',
    text: 'A local comic is doing a twelve-minute bit impersonating your Sunday altar call. Word is it\'s pretty dead-on.',
    options: [
      {
        label: 'Sit in the front row and laugh along',
        result: 'He freezes for two seconds, then buys you a club soda after. Half the club visits on Sunday.',
        delta: { congregation: 14, ledger: 12, heat: -6, faith: 4 },
        oratory: 0.8,
      },
      {
        label: 'Demand the landlord evict them',
        result: 'He records a whole Netflix-length special about the eviction notice. You are now trending.',
        delta: { heat: 12, souls: 900, ledger: -10 },
      },
    ],
  },
];


const TOY_LABELS: Record<string, string> = {
  watch: 'the luxury watch',
  parsonage: 'the tax-exempt mansion',
  suvs: 'the matte-black SUV fleet',
  jet: 'the private jet',
  yacht: 'the seventy-eight-foot yacht',
};

const COMMUNITY_LABELS: Record<string, string> = {
  soup: 'the soup kitchen',
  pantry: 'the food pantry',
  shelter: 'the night shelter',
  recovery: 'the recovery group',
  childcare: 'free childcare',
  counsel: 'grief counseling',
  clinic: 'the free clinic',
  scholarship: 'the scholarship fund',
  hospital: 'the community health wing',
};

function joinList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

export interface ReckoningInput {
  ending: EndingId;
  deeds: Deeds;
  lifetimeCash: number;
  netWorth: number;
  scandals: number;
  ledger: number;
  lives: number;
  harmed: number;
  churches: number;
  years: number;
  hasPaidBlessing: boolean;
}

/** Build a truthful, dynamic Final Audit biography strictly from what the player actually did. */
export function composeReckoningLines(input: ReckoningInput): string[] {
  const { ending, deeds, lifetimeCash, netWorth, scandals, lives, harmed, churches, years, hasPaidBlessing } = input;
  const toys = deeds.toys.map((id) => TOY_LABELS[id]).filter(Boolean);
  const community = deeds.community.map((id) => COMMUNITY_LABELS[id]).filter(Boolean);
  const peakVenue = BUILDING_TIERS[Math.min(BUILDING_TIERS.length - 1, deeds.maxTier ?? 0)]?.name ?? 'Strip-Mall Storefront';
  const lines: string[] = [];

  // Early-loss endings get bespoke factual fallout + real deed summary.
  if (ending === 'indicted') {
    const toyNote = toys.length
      ? `${joinList(toys).replace(/^[a-z]/, (c) => c.toUpperCase())} all received numbered evidence stickers.`
      : 'Even without a fleet of luxury toys, the wire-fraud counts still took twenty minutes to read aloud.';
    lines.push(
      `${scandals} major scandal${scandals === 1 ? '' : 's'}. ${deeds.apologies} tearful apolog${deeds.apologies === 1 ? 'y' : 'ies'}. By the final collapse, nobody brought tissues — they brought six banker's boxes and a federal warrant.`,
      toyNote,
      `Your run ended in Year ${years} after reaching ${peakVenue}. In the back of the courtroom, the Gatekeeper closes a small notebook and quietly leaves before sentencing.`
    );
  } else if (ending === 'foreclosed') {
    lines.push(
      `The bank did not wait for the weekend. By Friday morning there was a heavy brass chain on the doors of your ${peakVenue} and a vinyl banner zip-tied over the sign.`,
      'Coming Soon: Seasonal Costume Emporium. They are keeping the fog machine.',
      toys.length
        ? `Keeping up with ${joinList(toys)} drained the plate faster than the flock could fill it.`
        : 'You spent faster than the community could give, and the math finally caught up to the miracle.'
    );
  } else if (ending === 'takeover') {
    lines.push(
      'The man in the very good suit walks straight past the ushers, sets a brass nameplate on your desk, and hands you a laminated lanyard.',
      `"Terrific ${years} years," he says, admiring your ${peakVenue}. "We're exercising our option on the deed."`,
      `"Don't look so glum," he says, holding the elevator door. "You're regional management now. Basement level."`
    );
  } else if (ending === 'abandoned') {
    lines.push(
      `You step onto the stage of your ${peakVenue}, tap the microphone, and hear nothing but the hum of the lobby vending machine.`,
      'Even Mrs. Alvarez finally switched to the quiet fellowship across town. Word is they have better coffee and a leader who shows up.',
      'No scandal, no headline, no crowd — just a faded "ALL WELCOME" decal peeling off the glass.'
    );
  } else if (ending === 'realdeal') {
    lines.push(
      'The Gatekeeper opens the Ledger. They read for a long time, flip back a few pages, and read a section twice.',
      `"You built all the way to ${peakVenue}, raised $${Math.round(lifetimeCash).toLocaleString()}, and still kept your personal take to $${Math.round(netWorth).toLocaleString()}."`,
      community.length
        ? `"You actually funded ${joinList(community.slice(0, 4))} — ${lives.toLocaleString()} real ${lives === 1 ? 'life' : 'lives'} genuinely changed."`
        : `"${lives.toLocaleString()} real ${lives === 1 ? 'life' : 'lives'} genuinely changed, and not a single luxury toy on the invoice."`,
      '"I will be honest with you. Hardly anyone finds this door." The Gatekeeper holds it open.'
    );
  } else if (ending === 'saint') {
    lines.push(
      'The Gatekeeper opens the Ledger and reads quietly. At one point they take off their glasses and rub their eyes.',
      community.length
        ? `"You put the collection straight into ${joinList(community.slice(0, 4))} — changing ${lives.toLocaleString()} real ${lives === 1 ? 'life' : 'lives'}."`
        : `"You stayed humble through ${years} years at ${peakVenue} and left with almost nothing in your own pocket."`,
      toys.length
        ? `"You did buy ${joinList(toys)}, which we are going to pretend not to notice given the rest of the book."`
        : '"No watch, no mansion, no private plane. That was the assignment. Most people miss it."',
      `"Go on in. Somebody saved you a seat. Folding chair, I'm afraid."`
    );
  } else if (ending === 'fraud') {
    lines.push(
      'The Gatekeeper does not need to search for your page. It already has colored tabs sticking out of it.',
      `"${scandals} scandal${scandals === 1 ? '' : 's'}, ${deeds.apologies} public apolog${deeds.apologies === 1 ? 'y' : 'ies'}, and ${churches} different building name${churches === 1 ? '' : 's'}. Every time you said you were forgiven. By whom, exactly?"`,
      toys.length
        ? `"Meanwhile the receipts show ${joinList(toys)} — and ${harmed.toLocaleString()} real people hurt along the way."`
        : `"${harmed.toLocaleString()} real people hurt while you chased the crowd numbers."`,
      'The Gatekeeper gestures politely toward the escalator. It goes down.'
    );
  } else if (ending === 'televangelist') {
    lines.push(
      'The Gatekeeper opens the Ledger and skims. Mostly clean press, mostly blank pages where the community work should be.',
      toys.length
        ? `"You walked away with $${Math.round(netWorth).toLocaleString()} and ${joinList(toys)}. Very impressive. None of it fits through the gate."`
        : deeds.maxCut > 0
          ? `"No flashy jet or yacht, just a quiet ${deeds.maxCut}% housing allowance that left you with $${Math.round(netWorth).toLocaleString()}."`
          : `"Raised $${Math.round(lifetimeCash).toLocaleString()} at ${peakVenue}, kept $${Math.round(netWorth).toLocaleString()}, and kept the plate full."`,
      community.length
        ? `"You did open ${joinList(community.slice(0, 2))}, which almost balanced the books. Almost."`
        : '"Not a single community program on the entire invoice."',
      'A door opens into a beige waiting room full of charismatic founders in immaculate suits. Nobody is talking.'
    );
  } else if (ending === 'patient_zero') {
    lines.push(
      'The Gatekeeper puts on a second pair of glasses. Half your page glows gold; the other half smells faintly of sulfur.',
      `"You actually changed ${lives.toLocaleString()} real lives${community.length ? ` through ${joinList(community.slice(0, 3))}` : ''} — while keeping a devil perched comfortably on your shoulder right under your halo."`,
      toys.length
        ? `"You even pulled off ${joinList(toys)} without losing the room. Fourteen rival founders copied your exact playbook. Congratulations — you are Patient Zero."`
        : `"You walked away with ${Math.round(netWorth).toLocaleString()} while the crowd cheered your saintliness. Hypocrisy is contagious, and you are Patient Zero."`,
      'Two different doors swing open at once. Neither doorkeeper looks sure which line you belong in.'
    );
  } else if (ending === 'headliner') {
    lines.push(
      'The Gatekeeper opens the Ledger and finds a laminated backstage pass taped over the footnotes.',
      `"You turned ${peakVenue} into the loudest ticket in town for ${years} years — lights, pyro, and a congregation that still hums the encore."`,
      '"Nobody in row twelve remembers a single chapter of doctrine, but everyone bought the tour shirt — and one highway night you preached the greatest sermon in the world, then forgot every word of it."',
      'The Gatekeeper shakes their head with a quiet grin. "Go on in. Keep the fog machine off."'
    );
  } else if (ending === 'comeback_kid') {
    lines.push(
      `The Gatekeeper holds up a thick stack of stapled press releases and ${churches} different welcome mats.`,
      `"${deeds.apologies} tearful apolog${deeds.apologies === 1 ? 'y' : 'ies'}, ${scandals} major scandal${scandals === 1 ? '' : 's'}, and somehow you still crossed the finish line in Year ${years} at ${peakVenue}."`,
      '"Honestly, that level of PR resilience belongs in a graduate seminar."',
      'A velvet rope unhooks itself. Somehow, a camera crew is already waiting inside.'
    );
  } else if (ending === 'mogul') {
    lines.push(
      'The Gatekeeper steps out from behind the podium to squint down the runway behind you.',
      `"${Math.round(netWorth).toLocaleString()} in personal net worth and ${toys.length ? joinList(toys) : 'a private fleet'}. Did you honestly think a Gulfstream fits through the gate?"`,
      community.length
        ? `"You did throw a little change at ${joinList(community.slice(0, 2))}, which almost paid for the hangar fuel."`
        : '"Not a single neighborhood program on the entire invoice."',
      'The Gatekeeper hands you a valet ticket stamped BASEMENT LEVEL.'
    );
  } else if (ending === 'neighborhood_miracle') {
    lines.push(
      'The Gatekeeper sets your Souls Saved sticky note aside without even reading the number.',
      `"You never chased a Megachurch or a Jumbotron — you stayed at ${peakVenue} and poured the plate straight into ${joinList(community.slice(0, 5))}."`,
      `"${lives.toLocaleString()} real people fed, sheltered, and cared for. Mrs. Alvarez put in a very strong word for you."`,
      '"Straight through the front door. Somebody saved you a warm cup of coffee."'
    );
  } else if (ending === 'no_whammies') {
    lines.push(
      'The Gatekeeper opens your Sunday folder and a shower of golden game-show confetti spills across the desk.',
      `"You pressed your luck on Sunday Encores over and over across ${years} years — with the Adversary literally pacing the aisle with a leaf blower."`,
      `"Statistically you should have busted at ${peakVenue}, yet here you stand with ${Math.round(lifetimeCash).toLocaleString()} raised."`,
      '"Go on in — and please do not start a 50/50 raffle in the waiting room."'
    );
  } else if (ending === 'left_at_peak') {
    lines.push(
      `The Gatekeeper checks the calendar twice. "Year ${years}? Zero percent personal cut? You walked away at the absolute height of your charisma?"`,
      `"Most founders cling to the microphone at ${peakVenue} until the federal marshals pry it loose."`,
      '"Nobody leaves at the peak. Come on in — we put your folding chair right up front."'
    );
  } else if (ending === 'one_person_revival') {
    lines.push(
      'The Gatekeeper inspects your hands before even opening the Ledger.',
      `"You built all the way to ${peakVenue} and hit ×5 Fervor almost completely solo — no army of associate speakers, just pure relentless preaching."`,
      `"${years} years, ${Math.round(lifetimeCash).toLocaleString()} raised, and one microphone begging for mercy."`,
      '"Respect. Step right inside — and maybe ice your wrists."'
    );
  } else {
    // mediocrity / fallback
    lines.push(
      'The Gatekeeper turns a few pages. Then turns a few more.',
      `"You ran ${peakVenue} for ${years} years${churches > 1 ? ` across ${churches} rebrands` : ''}."`,
      community.length
        ? `"You chipped in for ${joinList(community.slice(0, 2))}, kept out of prison, and restriped the parking lot a lot."`
        : '"You did not rob anyone, exactly. You did not save anyone, exactly. You restriped the parking lot a lot."',
      '"Go on in. Middle section. Try not to sit near the front."'
    );
  }

  // Weave in 1–2 actual dilemma choices the player really made!
  if (deeds.choices.length > 0) {
    const picked = deeds.choices.slice(-2);
    lines.push(
      picked.length === 1
        ? `The Gatekeeper taps one underlined margin note: ${picked[0]}.`
        : `The Gatekeeper pauses at two underlined margin notes: ${picked[0]} — and ${picked[1]}.`
    );
  }

  if (hasPaidBlessing && ending !== 'indicted' && ending !== 'foreclosed' && ending !== 'takeover' && ending !== 'abandoned') {
    lines.push(
      '"I also see you picked up a few earthly perks from the Blessings Store," the Gatekeeper adds dryly. "Very tasteful. Does not move the Ledger, though."'
    );
  }

  return lines;
}
