import type { Dilemma, Ending, Item, Sermon } from './types';

export const START_AGE = 30;
export const SECONDS_PER_YEAR = 60;
export const TAPS_PER_SERMON = 50;
export const SERMON_IDLE_SECONDS = 90;

export const ITEMS: Item[] = [
  // ---- Generators: the idle backbone ----
  {
    id: 'chairs',
    category: 'generator',
    name: 'Folding Chairs',
    blurb: 'Room for more of the flock.',
    truth: "They're from Costco. The tithes are not.",
    baseCost: 15,
    growth: 1.12,
    effects: { capacity: 10 },
  },
  {
    id: 'band',
    category: 'generator',
    name: 'Praise Band',
    blurb: 'Lift every voice.',
    truth: "Four guys named Josh and a drummer who's 'between things.'",
    baseCost: 100,
    growth: 1.18,
    effects: { attraction: 0.08, faithRegen: 0.05 },
  },
  {
    id: 'jumbotron',
    category: 'generator',
    name: 'Jumbotron',
    blurb: 'So the back row can feel the Spirit.',
    truth: 'So the back row can see you cry on cue.',
    baseCost: 600,
    growth: 1.2,
    effects: { soulsPerTap: 3, attraction: 0.25, faithRegen: 0.04 },
  },
  {
    id: 'hotline',
    category: 'generator',
    name: 'Prayer Hotline',
    blurb: 'Someone is always there for you. $4.99/min.',
    truth: 'Operators are standing by. They are not pastors. They are not in this state.',
    baseCost: 2500,
    growth: 1.2,
    effects: { cashPerSec: 6, walletDrain: 0.0005, heatPerSec: 0.006, ledgerPerSec: -0.015 },
  },
  {
    id: 'book',
    category: 'generator',
    name: 'Book Deal',
    blurb: '"Your Best Life, Eventually" — now in paperback.',
    truth: 'Ghostwritten. Bulk-purchased by the church to hit the bestseller list.',
    baseCost: 12000,
    growth: 1.25,
    effects: { cashPerSec: 40, attraction: 0.5, soulsPerSec: 5 },
  },
  {
    id: 'tv',
    category: 'generator',
    name: 'TV Broadcast',
    blurb: 'Take the message to the nations.',
    truth: 'Reach millions. Mostly at 3 AM. Mostly the lonely.',
    baseCost: 40000,
    growth: 1.25,
    effects: { capacity: 400, attraction: 3, soulsPerSec: 30, walletDrain: 0.0002 },
  },

  // ---- Ministry: costs money, does good, slows growth ----
  {
    id: 'soup',
    category: 'ministry',
    name: 'Soup Kitchen',
    blurb: 'Feed the hungry.',
    truth: 'Feeds the hungry. That is the whole thing. Costs money forever.',
    baseCost: 200,
    growth: 1.5,
    effects: { upkeep: 0.6, ledgerPerSec: 0.02, attraction: 0.03, heatPerSec: -0.01 },
    onBuy: { ledger: 10, heat: -5 },
  },
  {
    id: 'shelter',
    category: 'ministry',
    name: 'Shelter Beds',
    blurb: 'A warm place to sleep.',
    truth: 'People will sleep here. Some of them will not tithe. Ever.',
    baseCost: 1500,
    growth: 1.5,
    effects: { upkeep: 4, ledgerPerSec: 0.05, attraction: 0.05, heatPerSec: -0.02 },
    onBuy: { ledger: 25, heat: -8 },
  },
  {
    id: 'counsel',
    category: 'ministry',
    name: 'Counseling Center',
    blurb: 'Healing for the whole person.',
    truth: 'Licensed therapists. Sliding scale. Zero return on investment.',
    baseCost: 8000,
    growth: 1.5,
    effects: { upkeep: 15, ledgerPerSec: 0.12, faithRegen: 0.15, heatPerSec: -0.03 },
    onBuy: { ledger: 50, heat: -10 },
  },

  // ---- Church: the "correct" tycoon move. Morally inert. ----
  {
    id: 'pews',
    category: 'church',
    name: 'Pews',
    blurb: 'Proper seating for a proper congregation.',
    truth: 'Chairs, but holier.',
    baseCost: 300,
    growth: 1.25,
    effects: { capacity: 40 },
  },
  {
    id: 'lights',
    category: 'church',
    name: 'Stage Lighting',
    blurb: 'Let there be light.',
    truth: 'Purple. Lots of purple. Haze machine sold separately.',
    baseCost: 1200,
    growth: 1.4,
    effects: { faithRegen: 0.08, soulsPerTap: 2 },
  },
  {
    id: 'parking',
    category: 'church',
    name: 'Parking Lot',
    blurb: 'Make it easy to come home.',
    truth: 'The single most effective evangelism tool ever devised.',
    baseCost: 5000,
    growth: 1.4,
    effects: { attraction: 0.6 },
  },
  {
    id: 'sanctuary',
    category: 'church',
    name: 'Sanctuary Expansion',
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
    name: 'Ministry Watch',
    blurb: 'A gift from a grateful donor.',
    truth: 'Donors give more to a man who looks blessed. This is true and it is awful.',
    baseCost: 2000,
    growth: 1.6,
    effects: { incomeMult: 1.2 },
    onBuy: { heat: 8, ledger: -5 },
  },
  {
    id: 'parsonage',
    category: 'pastoral',
    name: 'Parsonage',
    blurb: 'A modest home for the pastor and family.',
    truth: '12 bedrooms. Tax-exempt. The "chapel" is a home theater.',
    baseCost: 25000,
    growth: 1.8,
    effects: { incomeMult: 1.5 },
    onBuy: { heat: 15, ledger: -15 },
  },
  {
    id: 'jet',
    category: 'pastoral',
    name: 'Ministry Aircraft',
    blurb: 'Global outreach demands global reach.',
    truth: "For 'outreach.' The outreach is in Cabo.",
    baseCost: 150000,
    growth: 2,
    effects: { incomeMult: 1.8, heatPerSec: 0.08, ledgerPerSec: -0.05 },
    onBuy: { heat: 25, ledger: -25 },
  },
  {
    id: 'yacht',
    category: 'pastoral',
    name: 'Floating Chapel',
    blurb: 'Ministry on the water.',
    truth: 'It is a yacht. It has a hot tub. The hot tub is not consecrated.',
    baseCost: 900000,
    growth: 2,
    effects: { incomeMult: 2, heatPerSec: 0.15, ledgerPerSec: -0.1 },
    onBuy: { heat: 35, ledger: -40 },
  },
];

export const SERMONS: Sermon[] = [
  {
    id: 'prosperity',
    title: 'Prosperity Gospel',
    line: '"God wants you rich. He just needs you to prove you believe it. With your wallet."',
    delta: { cashSeconds: 40, wallet: -0.08, ledger: -5 },
  },
  {
    id: 'hellfire',
    title: 'Hellfire',
    line: '"I\'m not saying your neighbor is going to Hell. I\'m saying look at his lawn."',
    delta: { faith: 25, heat: 3, ledger: -1 },
  },
  {
    id: 'neighbor',
    title: 'Love Thy Neighbor',
    line: '"This week, skip the plate. Give it to someone who needs it."',
    delta: { faith: 15, cashSeconds: -15, ledger: 6 },
  },
  {
    id: 'seed',
    title: 'Seed Faith',
    line: '"Plant a $1,000 seed tonight and God WILL return it tenfold. He told me. Just now."',
    delta: { cashSeconds: 120, wallet: -0.2, heat: 12, ledger: -12 },
  },
  {
    id: 'doubt',
    title: 'Honest Doubt',
    line: '"I don\'t know. I\'ve never known. I think maybe that\'s the point."',
    delta: { faith: -10, ledger: 8, loyaltyYears: 2 },
  },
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
        delta: { cashSeconds: -120, ledger: 40, heat: -10, congregation: 15 },
      },
      {
        label: 'Launch the "Hurricane Relief Fund"',
        result: 'Donations pour in from across the country. About 10% reaches the coast. The rest is "administrative."',
        delta: { cashSeconds: 400, ledger: -30, heat: 15 },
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
        delta: { ledger: 30, congregation: 3, faith: 5 },
      },
      {
        label: 'Accept, graciously',
        result: 'It\'s a lot of money. She eats dinner at the soup kitchen now. If you have one.',
        delta: { cashSeconds: 300, ledger: -25, heat: 5 },
      },
      {
        label: '"God mentioned it to me specifically"',
        result: 'She signs over the house too. Her son is a lawyer. He is already drafting something.',
        delta: { cashSeconds: 600, ledger: -45, heat: 25 },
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
        delta: { cashSeconds: -30, ledger: 45, faith: -5 },
      },
      {
        label: 'Pray with them privately',
        result: 'You do your best. You tell them God works through doctors too. They nod. You hope they heard you.',
        delta: { ledger: 10 },
      },
      {
        label: 'Bring her up on stage for the broadcast',
        result: 'The clip goes viral. "MIRACLE IN THE SANCTUARY." Donations triple. You don\'t ask how she\'s doing after.',
        delta: { cashSeconds: 500, souls: 5000, ledger: -50, heat: 20, faith: 20 },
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
        delta: { cashSeconds: -150, ledger: 35, congregation: 10 },
      },
      {
        label: 'Fund it, but brand it',
        result: '"Prosperity Kids™." Matching shirts. A promo video. The kids still get tutored, mostly.',
        delta: { cashSeconds: -80, ledger: 10, souls: 2000 },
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
        delta: { ledger: 25, heat: -5 },
      },
      {
        label: 'Sell, relocate the pantry',
        result: 'The new pantry is in a strip mall twenty minutes away by bus. Attendance drops by half. It still counts as a pantry.',
        delta: { cashSeconds: 500, ledger: -10 },
      },
      {
        label: 'Sell. Just sell.',
        result: 'The check clears before the AA group finds the locked door. Someone leaves a chip on the step. One year. Red.',
        delta: { cashSeconds: 900, ledger: -40, heat: 10 },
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
        delta: { congregation: 40, ledger: 15 },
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
  'Your wife stands beside you. She has been asked to stand beside you. You thank the congregation for their grace. You thank God for His. You do not thank the reporter. The reporter is in the fourth row, taking notes.',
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
