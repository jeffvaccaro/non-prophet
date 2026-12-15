import type { Comeback, Dilemma, Ending, Gossip, Item, Perk, RandomEvent, Sermon } from './types';

export const SECONDS_PER_YEAR = 60;
export const TAPS_PER_SERMON = 50;
export const SERMON_IDLE_SECONDS = 90;

export const ITEMS: Item[] = [
  // ---- Generators: the idle backbone ----
  {
    id: 'chairs',
    category: 'generator',
    name: 'Folding Chairs',
    icon: '🪑',
    blurb: 'Room for more of the flock.',
    truth: "They're from Costco. The tithes are not.",
    baseCost: 15,
    growth: 1.12,
    effects: { capacity: 10 },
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
    truth: 'The 2014 Easter sermon has aired 300 times. Nobody has noticed. Nobody will.',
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
    effects: { oratoryPerSec: 0.01 },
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
    effects: { oratoryPerSec: 0.03 },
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
    effects: { oratoryPerSec: 0.06, ledgerPerSec: -0.005 },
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

  // ---- Church: the "correct" tycoon move. Morally inert. ----
  {
    id: 'pews',
    category: 'church',
    unlock: { congregation: 40 },
    name: 'Pews',
    icon: '⛪',
    blurb: 'Proper seating for a proper congregation.',
    truth: 'Chairs, but holier.',
    baseCost: 300,
    growth: 1.25,
    effects: { capacity: 40 },
  },
  {
    id: 'lights',
    category: 'church',
    unlock: { owned: ['pews', 2] },
    name: 'Stage Lighting',
    icon: '💡',
    blurb: 'Let there be light.',
    truth: 'Purple. Lots of purple. Haze machine sold separately.',
    baseCost: 1200,
    growth: 1.4,
    effects: { faithRegen: 0.08, soulsPerTap: 2 },
  },
  {
    id: 'parking',
    category: 'church',
    unlock: { congregation: 200 },
    name: 'Parking Lot',
    icon: '🅿️',
    blurb: 'Make it easy to come home.',
    truth: 'The single most effective evangelism tool ever devised.',
    baseCost: 5000,
    growth: 1.4,
    effects: { attraction: 0.6 },
  },
  {
    id: 'sanctuary',
    category: 'church',
    unlock: { congregation: 800 },
    name: 'Sanctuary Expansion',
    icon: '🏛️',
    blurb: 'Build His house bigger.',
    truth: 'Build your house bigger.',
    baseCost: 40000,
    growth: 1.4,
    effects: { capacity: 500, faithRegen: 0.1 },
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
    growth: 1.6,
    effects: { incomeMult: 1.2 },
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
    growth: 1.8,
    effects: { incomeMult: 1.5, upkeep: 6 },
    onBuy: { heat: 15, ledger: -15 },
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
    growth: 2,
    effects: { incomeMult: 1.8, upkeep: 50, heatPerSec: 0.08, ledgerPerSec: -0.05 },
    onBuy: { heat: 25, ledger: -25 },
  },
  {
    id: 'yacht',
    category: 'pastoral',
    unlock: { lifetimeCash: 1500000 },
    name: 'Floating Chapel',
    icon: '🛥️',
    blurb: 'Ministry on the water.',
    truth: 'It is a yacht. It has a hot tub. The hot tub is not consecrated.',
    baseCost: 900000,
    growth: 2,
    effects: { incomeMult: 2, upkeep: 220, heatPerSec: 0.15, ledgerPerSec: -0.1 },
    onBuy: { heat: 35, ledger: -40 },
  },
];

export const SERMONS: Sermon[] = [
  // ---- the grift ----
  { id: 'prosperity', tone: 'grift', title: 'Prosperity Gospel', text: 'Malachi 3:10', line: '"God wants you rich. He just needs you to prove you believe it. With your wallet."', delta: { cashSeconds: 40, wallet: -0.08, ledger: -5, harmedPct: 0.004 } },
  { id: 'seed', tone: 'grift', title: 'Seed Faith', text: 'Luke 6:38', line: '"Plant a $1,000 seed tonight and God WILL return it tenfold. He told me. Just now."', delta: { cashSeconds: 120, wallet: -0.2, heat: 12, ledger: -12, harmedPct: 0.02 } },
  { id: 'firstfruits', tone: 'grift', title: 'First Fruits', text: 'Proverbs 3:9', line: '"Your January paycheck belongs to God. All of it. I\'ll hold it for Him."', delta: { cashSeconds: 90, wallet: -0.15, heat: 6, ledger: -8, harmedPct: 0.01 } },
  { id: 'vow', tone: 'grift', title: 'The Vow', text: 'Ecclesiastes 5:4', line: '"Write a number on the card. Not what you can give. What you\'re *believing* for. Now sign it."', delta: { cashSeconds: 60, wallet: -0.1, faith: 5, ledger: -6, harmedPct: 0.006 } },
  { id: 'enemy', tone: 'grift', title: 'The Enemy Is Among Us', text: 'Ephesians 6:12', line: '"Someone in this room has been talking to a reporter. God knows who. So do I."', delta: { faith: 12, heat: -8, ledger: -10, congregationPct: -0.02 } },

  // ---- fear ----
  { id: 'hellfire', tone: 'fear', title: 'Hellfire', text: 'Revelation 20:15', line: '"I\'m not saying your neighbor is going to Hell. I\'m saying look at his lawn."', delta: { faith: 25, heat: 3, ledger: -1 } },
  { id: 'endtimes', tone: 'fear', title: 'The End Is Near', text: 'Matthew 24:36', line: '"The signs are everywhere. Gas prices. The weather. That new building downtown. Be ready. Be *generous*."', delta: { faith: 18, cashSeconds: 30, wallet: -0.04, ledger: -4 } },
  { id: 'persecution', tone: 'fear', title: 'They Hate Us', text: 'John 15:18', line: '"The world is against this church. The paper. The IRS. The HOA. Stand with me."', delta: { faith: 20, heat: -5, loyaltyYears: 1, ledger: -3 } },
  { id: 'purity', tone: 'fear', title: 'Purity', text: '1 Thessalonians 4:3', line: '"I will not name names. I will describe them in detail."', delta: { faith: 15, congregationPct: -0.03, ledger: -6 } },

  // ---- the show ----
  { id: 'miracle', tone: 'show', title: 'Expect a Miracle', text: 'Mark 11:24', line: '"Somebody in this room is about to be healed. I feel it. Camera three, be ready."', delta: { faith: 15, souls: 300, cashSeconds: 25, heat: 4, ledger: -4 } },
  { id: 'testimony', tone: 'show', title: 'A Testimony', text: 'Psalm 66:16', line: 'A man you met twenty minutes ago describes how this church saved his marriage. It is very moving. It is also his third church this month.', delta: { faith: 12, souls: 200, ledger: -2 } },
  { id: 'vision', tone: 'show', title: 'The Vision', text: 'Habakkuk 2:2', line: '"God showed me a building. Forty thousand seats. A food court. He was very specific about the food court."', delta: { faith: 10, cashSeconds: 50, ledger: -3 } },
  { id: 'altarcall', tone: 'show', title: 'Altar Call', text: 'Romans 10:9', line: 'The band plays the same four chords for eleven minutes. People come forward. You count them out loud.', delta: { souls: 600, faith: 8 } },

  // ---- the real thing ----
  { id: 'neighbor', tone: 'sincere', title: 'Love Thy Neighbor', text: 'Luke 10:27', line: '"This week, skip the plate. Give it to someone who needs it."', delta: { faith: 15, cashSeconds: -15, ledger: 6 } },
  { id: 'comfort', tone: 'sincere', title: 'Sit With Them', text: 'Job 2:13', line: '"I don\'t have a verse for this one. I\'m just going to sit here with you for a while."', delta: { faith: 8, ledger: 5, loyaltyYears: 1 } },
  { id: 'doubt', tone: 'sincere', title: 'Honest Doubt', text: 'Mark 9:24', line: '"I don\'t know. I\'ve never known. I think maybe that\'s the point."', delta: { faith: -10, ledger: 8, loyaltyYears: 2 } },
  { id: 'forgive', tone: 'sincere', title: 'Seventy Times Seven', text: 'Matthew 18:22', line: '"Somebody here needs to make a phone call this week. You know who you are. So does the person you need to call."', delta: { faith: 10, heat: -4, ledger: 6 } },
  { id: 'widowsmite', tone: 'sincere', title: "The Widow's Mite", text: 'Mark 12:42', line: '"If you gave until it hurt this month — stop. That\'s not what this is. Keep your rent."', delta: { wallet: 0.1, cashSeconds: -20, faith: 10, ledger: 8, lives: 3 } },
  { id: 'sabbath', tone: 'sincere', title: 'Rest', text: 'Exodus 20:8', line: '"Go home. Take a nap. That\'s the sermon. That\'s the whole sermon."', delta: { faith: 6, congregation: 3, ledger: 3 } },
  { id: 'camel', tone: 'sincere', title: 'The Camel and the Needle', text: 'Matthew 19:24', line: 'You preach it straight. The donors in the front row shift in their seats. You do not look away from them.', delta: { faith: 8, cashSeconds: -30, heat: -6, ledger: 12 } },

  // ---- wildcards ----
  { id: 'rambling', tone: 'wild', title: 'The One About the Boat', text: 'Jonah 1:4', line: 'You lose the thread around minute twelve. You find a different thread. It\'s about your father. Nobody is sure how it ended, but three people are crying.', delta: { faith: 5, souls: 100, congregation: 2 } },
  { id: 'guestpreach', tone: 'wild', title: 'Hand It Off', text: '1 Corinthians 12:4', line: 'You give the pulpit to a volunteer. She\'s nervous. She\'s better than you. People notice both.', delta: { faith: 12, ledger: 4, congregation: 4 } },
  { id: 'politics', tone: 'wild', title: 'The Election Sermon', text: 'Romans 13:1', line: '"I\'m not allowed to tell you who to vote for. But I can tell you who *God* would vote for. It rhymes with—"', delta: { faith: 15, cashSeconds: 60, heat: 15, congregationPct: -0.04, ledger: -8 } },
];

export const REACTIONS = {
  grift: ['The plate comes back heavy.', 'Checkbooks open. A few jaws tighten.', 'An usher needs a second basket.', 'Someone in the back does math on their phone and leaves.'],
  fear: ['Nobody checks their phone.', 'The room is very still.', 'A child asks her mother a question and is shushed.', 'Three people come forward. Two of them look terrified.'],
  show: ['Standing ovation. Camera two gets it.', 'The clip is online before the benediction.', 'Someone faints. It might be the heat.', 'The band kicks in right on cue.'],
  sincere: ['It\'s quiet after. The good kind.', 'An older man shakes your hand and doesn\'t let go.', 'The plate is light. The parking lot empties slowly.', 'Someone hugs a stranger. Nobody films it.'],
  wild: ['Nobody\'s sure what just happened.', 'Mixed reviews.', 'The praise band looks at each other.', 'Two people leave. Four people stay later than usual.'],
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
  { quality: 'flop', tone: 'grift', from: 'the back row', text: '"He asked for money again." "He always asks for money." "Yeah but this time he was *boring* about it."' },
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
        delta: { cashPct: -0.33, gamble: 0.4, gambleWin: 1.0 },
      },
      {
        label: 'Put in a small amount, for Dale',
        result: 'A tenth. Dale is thrilled. The treasurer is not.',
        delta: { cashPct: -0.1, gamble: 0.45, gambleWin: 0.3 },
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
    text: 'A regional car-dealership chain offers a staggering sum for naming rights to the sanctuary. "Crestview Toyota Worship Center." They\'d like a banner. Just a small one. Above the cross.',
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
    title: 'The Baptistry',
    text: 'The baptismal pool needs replacing. The contractor notes that, for not much more, it could have jets. And a heater. And, technically, a swim-up bar, though he assumes not.',
    options: [
      {
        label: 'Just the pool',
        result: 'It is a pool. People are baptized in it. The water is cold, which several elders consider theologically important.',
        delta: { cashSeconds: -40, ledger: 2 },
      },
      {
        label: 'Jets and heater. For the elderly.',
        result: 'Baptisms go up. Repeat baptisms go up. One deacon has been baptized nine times and now brings a towel from home.',
        delta: { cashSeconds: -90, souls: 800, faith: 6, heat: 3 },
      },
      {
        label: 'All of it. Install it at the parsonage.',
        result: 'It is a hot tub. It is on the church\'s books as a "sacramental facility." It is used sacramentally most Friday nights.',
        delta: { cashSeconds: -150, heat: 16, ledger: -20, temptation: 6 },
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

export const TITLES = ['Pastor', 'Reverend', 'Bishop', 'Prophet', 'Apostle', 'Mother', 'Brother', 'Sister', 'Dr.'];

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
  [18, 'A kid you baptized got married Saturday. You did the ceremony. You cried first. Everyone noticed.'],
  [24, 'Your knees have opinions about the altar call. You start doing it from the top step.'],
  [30, 'You find a sermon from your first year in a drawer. It is terrible. It is also braver than anything you\'ve said in a decade.'],
  [34, 'The associate pastor asks, carefully, whether you\'ve "thought about the next season." You have. You change the subject.'],
  [38, 'You wake up at 4 a.m. most days now. You use the time to walk the empty sanctuary. You count the chairs. You always count the chairs.'],
];

export const BOOM_SECONDS = 20;
export const BOOM_MULT = 8;
export const SOUL_MILESTONES = [1_000, 10_000, 100_000, 1_000_000, 10_000_000, 100_000_000];
/** Miracles. Each one kicks off a Soul Boom. Whether they happened is between you and the Jumbotron. */
export const BOOMS = [
  'MIRACLE! The statue in the lobby is weeping. Facilities says it\'s a pipe. Facilities has been asked to stop saying that.',
  'MIRACLE! A woman stands up out of her wheelchair during the second verse. She\'s a visitor. Nobody can find her afterward.',
  'MIRACLE! The face of Christ has appeared in the fellowship-hall drywall. Also, possibly, on a tortilla. The line is around the block.',
  'MIRACLE! Lightning hits the steeple and the cross is untouched. The insurance adjuster is also, briefly, a believer.',
  'MIRACLE! A child in the nursery recites the whole Sermon on the Mount. She\'s three. Her parents have never heard it.',
  'MIRACLE! The offering plate came back with more money than the room had in it. Twice. The ushers won\'t make eye contact.',
  'MIRACLE! Every clock in the building stopped at 3:16. Including the phones. Especially the phones.',
  'MIRACLE! A man who hasn\'t spoken since the war sang the closing hymn. All four verses. Baritone.',
  'MIRACLE! The drought broke the second the choir hit the high note. The farm bureau sent a fruit basket.',
  'MIRACLE! The old pastor\'s Bible fell open to the same page nine Sundays running. The page is about tithing. Nobody is surprised.',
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
    text: 'He left a note. The note is a Bible verse about forgiveness. The account is a Bible verse about nothing; it\'s empty.',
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
    'Someone keyed "LUKE 18:25" into the side of the car.',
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
    lines: [
      'St. Peter opens the Ledger. He reads for a long time. He flips back a few pages and reads a part again.',
      '"Huh."',
      '"You built the big building. You had the broadcast. You had the money." He taps the page. "And you did this with it."',
      '"I\'ll be honest with you. I didn\'t think this one was possible. Hardly anyone finds this door."',
      'He holds it open.',
    ],
  },
  {
    id: 'saint',
    title: 'The Saint',
    lines: [
      'St. Peter opens the Ledger. He reads. At one point he takes off his glasses and rubs his eyes.',
      '"Soup kitchen. Shelter. Drove the Okafor kid to the hospital yourself."',
      '"You never had a building worth photographing. You never had a jet. You died with" — he checks — "basically nothing."',
      '"That was the assignment. Most people miss it." He is genuinely moved. He is also, visibly, slightly surprised.',
      '"Go on in. Somebody\'s been saving you a seat. Folding chair, I\'m afraid."',
    ],
  },
  {
    id: 'fraud',
    title: 'The Fraud',
    lines: [
      'St. Peter doesn\'t open the Ledger. He doesn\'t need to. It\'s already open to the page with the tabs.',
      '"Three scandals. Four apologies. Every one of them forgiven, you said. By whom, exactly?"',
      'He picks up the sticky note with your Souls Saved number on it. He looks at it. He looks at you.',
      '"These are people. You counted them. You didn\'t do anything else with them."',
      'He gestures, politely, at the escalator. It goes down.',
    ],
  },
  {
    id: 'televangelist',
    title: 'The Televangelist',
    lines: [
      'St. Peter opens the Ledger. He skims. There isn\'t much to read, honestly. A lot of blank pages.',
      '"Very successful. Very clean. Kept the heat down, kept the plate full, kept everything you made."',
      'He looks at the sticky note with your Souls Saved number. He sets it down without comment.',
      '"Nice jet," he says. "It stays here."',
      'A door opens. It\'s a waiting room. There are a lot of pastors in it. Nobody\'s talking.',
    ],
  },
  {
    id: 'mediocrity',
    title: 'The Mediocrity',
    lines: [
      'St. Peter opens the Ledger. He turns a few pages. He turns a few more.',
      '"You... had a church."',
      '"You didn\'t rob anyone, exactly. You didn\'t help anyone, exactly. You restriped the parking lot a lot."',
      'He checks his watch. It is a very nice watch. Nicer than yours.',
      '"Yeah. Go on in. Middle section. Don\'t sit near the front."',
    ],
  },
];
