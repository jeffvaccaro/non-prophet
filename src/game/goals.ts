export type GoalTrackId = 'action' | 'growth' | 'mastery';

export interface GoalReward {
  cashSecs?: number;
  minCash?: number;
  charisma?: number;
  members?: number;
  faith?: number;
  heat?: number;
  miniBoomSecs?: number;
  label: string;
}

export interface GoalSnapshot {
  taps: number;
  platesCaught: number;
  peakHypeMult: number;
  sermonHits: number;
  encoreWins: number;
  pulpitWins: number;
  inboxAnswered: number;
  rebukes: number;
  chairsOwned: number;
  pewsOwned: number;
  lightsOwned: number;
  pyroOwned: number;
  hasBroadcast: boolean;
  staffCount: number;
  communityTypes: number;
  buildingTier: number;
  oratory: number;
  congregation: number;
  souls: number;
  lives: number;
  lifetimeCash: number;
}

export interface BoardGoal {
  id: string;
  track: GoalTrackId;
  icon: string;
  title: string;
  target: number;
  progress: (snap: GoalSnapshot) => number;
  reward: GoalReward;
}

export const TRACK_META: Record<GoalTrackId, { icon: string; name: string }> = {
  action: { icon: '🔥', name: 'Pulpit & Action' },
  growth: { icon: '🏛️', name: 'Empire & Stage' },
  mastery: { icon: '✨', name: 'Wildcards & Soul' },
};

// Track 0: Pulpit, Fervor, Sermons, Encores & Live Moments (16 well-spaced Chapter 5+ goals + endless)
export const ACTION_GOALS: BoardGoal[] = [
  {
    id: 'a_hype3',
    track: 'action',
    icon: '🔥',
    title: 'Ignite a ×3.0 Fervor combo by rapid preaching',
    target: 3,
    progress: (s) => s.peakHypeMult,
    reward: { cashSecs: 60, minCash: 600, faith: 8, label: '+Cash & +8 Faith' },
  },
  {
    id: 'a_encore2',
    track: 'action',
    icon: '🎲',
    title: 'Cash out 2 Press Your Luck sermon Encores',
    target: 2,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 85, minCash: 1500, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'a_hit3',
    track: 'action',
    icon: '📣',
    title: 'Land 3 Hit Weekly Messages',
    target: 3,
    progress: (s) => s.sermonHits,
    reward: { miniBoomSecs: 10, label: '10s Mini Soul Boom!' },
  },
  {
    id: 'a_pulpit2',
    track: 'action',
    icon: '🎙️',
    title: 'Ace 2 live Pulpit Moments or Telethons',
    target: 2,
    progress: (s) => s.pulpitWins,
    reward: { heat: -12, charisma: 2.5, label: '−12 Heat & +2.5% Charisma' },
  },
  {
    id: 'a_taps600',
    track: 'action',
    icon: '🙌',
    title: 'Deliver 600 manual Preaches',
    target: 600,
    progress: (s) => s.taps,
    reward: { cashSecs: 100, minCash: 4000, members: 40, label: 'Collection Surge + 40 Members' },
  },
  {
    id: 'a_hype4',
    track: 'action',
    icon: '💫',
    title: 'Reach ×4.0 Fervor combo on Preach',
    target: 4,
    progress: (s) => s.peakHypeMult,
    reward: { miniBoomSecs: 12, charisma: 2, label: '12s Boom & +2% Charisma!' },
  },
  {
    id: 'a_encore5',
    track: 'action',
    icon: '🎰',
    title: 'Win 5 Press Your Luck sermon Encores',
    target: 5,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 130, minCash: 12000, faith: 12, label: 'Big Cash & +12 Faith' },
  },
  {
    id: 'a_hit7',
    track: 'action',
    icon: '✨',
    title: 'Land 7 Hit Weekly Messages',
    target: 7,
    progress: (s) => s.sermonHits,
    reward: { cashSecs: 140, minCash: 18000, charisma: 3, label: 'Big Cash & +3% Charisma' },
  },
  {
    id: 'a_hype5',
    track: 'action',
    icon: '👑',
    title: 'Hit overdrive ×5.0 Fervor MAX on Preach',
    target: 5,
    progress: (s) => s.peakHypeMult,
    reward: { miniBoomSecs: 16, charisma: 3, label: '16s Mega Boom & +3% Charisma!' },
  },
  {
    id: 'a_pulpit5',
    track: 'action',
    icon: '🏆',
    title: 'Ace 5 live Pulpit Moments or Telethons',
    target: 5,
    progress: (s) => s.pulpitWins,
    reward: { miniBoomSecs: 14, heat: -16, label: '14s Boom & −16 Heat' },
  },
  {
    id: 'a_taps1800',
    track: 'action',
    icon: '⚡',
    title: 'Deliver 1,800 manual Preaches',
    target: 1800,
    progress: (s) => s.taps,
    reward: { charisma: 3.5, miniBoomSecs: 14, label: '+3.5% Charisma & 14s Boom!' },
  },
  {
    id: 'a_encore10',
    track: 'action',
    icon: '💎',
    title: 'Win 10 Press Your Luck sermon Encores',
    target: 10,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 190, minCash: 65000, miniBoomSecs: 15, label: 'Jackpot Cash & 15s Boom!' },
  },
  {
    id: 'a_hit14',
    track: 'action',
    icon: '🔥',
    title: 'Land 14 Hit Weekly Messages',
    target: 14,
    progress: (s) => s.sermonHits,
    reward: { members: 220, charisma: 3.5, label: '+220 Members & +3.5% Charisma' },
  },
  {
    id: 'a_pulpit9',
    track: 'action',
    icon: '🎙️',
    title: 'Ace 9 live Pulpit Moments or Telethons',
    target: 9,
    progress: (s) => s.pulpitWins,
    reward: { heat: -22, miniBoomSecs: 16, label: '−22 Heat & 16s Mega Boom!' },
  },
  {
    id: 'a_taps4000',
    track: 'action',
    icon: '🌟',
    title: 'Deliver 4,000 manual Preaches',
    target: 4000,
    progress: (s) => s.taps,
    reward: { cashSecs: 240, minCash: 180000, charisma: 4, label: 'Massive Surge & +4% Charisma!' },
  },
  {
    id: 'a_hit22',
    track: 'action',
    icon: '👑',
    title: 'Land 22 Hit Weekly Messages',
    target: 22,
    progress: (s) => s.sermonHits,
    reward: { miniBoomSecs: 18, members: 400, label: '18s Revival Boom & +400 Members!' },
  },
];

// Track 1: Empire, Stage Tech, Staff & Venues (16 well-spaced milestones aligned to rebalanced Building Tiers!)
export const GROWTH_GOALS: BoardGoal[] = [
  {
    id: 'g_lights1',
    track: 'growth',
    icon: '💡',
    title: 'Install Stage Lighting (light up the sanctuary!)',
    target: 1,
    progress: (s) => s.lightsOwned,
    reward: { miniBoomSecs: 10, faith: 8, label: '10s Spotlight Boom & +8 Faith!' },
  },
  {
    id: 'g_tier2',
    track: 'growth',
    icon: '🏛️',
    title: 'Move up to Brick Community Church (Tier 2)',
    target: 2,
    progress: (s) => s.buildingTier,
    reward: { cashSecs: 100, minCash: 6000, members: 45, label: 'Big Cash + 45 Members' },
  },
  {
    id: 'g_cong350',
    track: 'growth',
    icon: '👥',
    title: 'Fill the room with 350 Congregation members',
    target: 350,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 110, minCash: 10000, faith: 10, label: 'Cash Surge & +10 Faith' },
  },
  {
    id: 'g_staff3',
    track: 'growth',
    icon: '🤖',
    title: 'Build a preaching staff of 3 Auto-Preachers',
    target: 3,
    progress: (s) => s.staffCount,
    reward: { cashSecs: 120, minCash: 16000, charisma: 2, label: 'Cash Surge & +2% Charisma' },
  },
  {
    id: 'g_broadcast',
    track: 'growth',
    icon: '📺',
    title: 'Go ● LIVE with Podcast, TV, or Network',
    target: 1,
    progress: (s) => (s.hasBroadcast ? 1 : 0),
    reward: { members: 90, charisma: 2.5, label: '+90 Members & +2.5% Charisma' },
  },
  {
    id: 'g_pyro1',
    track: 'growth',
    icon: '🎇',
    title: 'Install Stage Pyro fountains on your stage',
    target: 1,
    progress: (s) => s.pyroOwned,
    reward: { miniBoomSecs: 14, faith: 12, label: '14s Pyro Boom & +12 Faith!' },
  },
  {
    id: 'g_cong900',
    track: 'growth',
    icon: '🙌',
    title: 'Grow your Congregation to 900 members',
    target: 900,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 140, minCash: 35000, label: 'Huge Collection Surge' },
  },
  {
    id: 'g_tier3',
    track: 'growth',
    icon: '🏟️',
    title: 'Move up to The Megachurch Arena (Tier 3)',
    target: 3,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 15, members: 200, label: '15s Boom & +200 Members' },
  },
  {
    id: 'g_staff7',
    track: 'growth',
    icon: '🎙️',
    title: 'Expand your staff to 7 Auto-Preachers',
    target: 7,
    progress: (s) => s.staffCount,
    reward: { cashSecs: 160, minCash: 90000, label: 'Big Payroll Surplus' },
  },
  {
    id: 'g_cash1500k',
    track: 'growth',
    icon: '💰',
    title: 'Raise $1,500,000 lifetime offering',
    target: 1_500_000,
    progress: (s) => Math.floor(s.lifetimeCash),
    reward: { miniBoomSecs: 14, heat: -14, label: '14s Boom & −14 Heat' },
  },
  {
    id: 'g_cong2800',
    track: 'growth',
    icon: '🌟',
    title: 'Pack 2,800 members into your arena',
    target: 2800,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 180, minCash: 200000, charisma: 3, label: 'Massive Cash + 3% Charisma' },
  },
  {
    id: 'g_tier4',
    track: 'growth',
    icon: '🌐',
    title: 'Move up to Global Mega-Campus (Tier 4)',
    target: 4,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 18, cashSecs: 240, minCash: 500000, label: '18s Mega Boom + Cash!' },
  },
  {
    id: 'g_cash15m',
    track: 'growth',
    icon: '💎',
    title: 'Raise $15,000,000 lifetime offering',
    target: 15_000_000,
    progress: (s) => Math.floor(s.lifetimeCash),
    reward: { miniBoomSecs: 16, heat: -18, label: '16s Boom & −18 Heat' },
  },
  {
    id: 'g_cong8000',
    track: 'growth',
    icon: '🏟️',
    title: 'Reach 8,000 Congregation members',
    target: 8000,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 220, minCash: 750000, charisma: 3.5, label: 'Jackpot Surge & +3.5% Charisma' },
  },
  {
    id: 'g_staff14',
    track: 'growth',
    icon: '🎙️',
    title: 'Lead a preaching network of 14 Auto-Preachers',
    target: 14,
    progress: (s) => s.staffCount,
    reward: { miniBoomSecs: 18, faith: 15, label: '18s Boom & +15 Faith!' },
  },
  {
    id: 'g_cong25000',
    track: 'growth',
    icon: '👑',
    title: 'Reach 25,000 Congregation members',
    target: 25000,
    progress: (s) => Math.floor(s.congregation),
    reward: { miniBoomSecs: 20, charisma: 4, label: '20s Revival Boom & +4% Charisma!' },
  },
];

// Track 2: Wildcards, Fly-Bys, Mail Inbox, Community, Charisma & Souls (16 well-spaced Chapter 5+ goals + endless)
export const MASTERY_GOALS: BoardGoal[] = [
  {
    id: 'm_catch2',
    track: 'mastery',
    icon: '🕊️',
    title: 'Snipe 2 swooping Doves, Drones, or Spider-Cams',
    target: 2,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 75, minCash: 1200, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'm_inbox3',
    track: 'mastery',
    icon: '✉️',
    title: 'Answer 3 letters in your Mail Inbox',
    target: 3,
    progress: (s) => s.inboxAnswered,
    reward: { charisma: 3, cashSecs: 80, minCash: 2500, label: '+3% Charisma & Cash' },
  },
  {
    id: 'm_comm2',
    track: 'mastery',
    icon: '🍲',
    title: 'Fund 2 different Community programs (Spend → Ministry)',
    target: 2,
    progress: (s) => s.communityTypes,
    reward: { heat: -14, faith: 12, label: '−14 Heat & +12 Faith' },
  },
  {
    id: 'm_char50',
    track: 'mastery',
    icon: '✨',
    title: 'Build personal Charisma to 50%',
    target: 50,
    progress: (s) => Math.floor(s.oratory),
    reward: { members: 65, miniBoomSecs: 12, label: '+65 Members & 12s Boom!' },
  },
  {
    id: 'm_souls50k',
    track: 'mastery',
    icon: '✦',
    title: 'Reach 50,000 Souls Saved',
    target: 50_000,
    progress: (s) => Math.floor(s.souls),
    reward: { cashSecs: 110, minCash: 12000, label: 'Revival Collection Surge' },
  },
  {
    id: 'm_catch6',
    track: 'mastery',
    icon: '🎯',
    title: 'Catch 6 indoor swoopers in the rafters',
    target: 6,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 130, minCash: 24000, heat: -10, label: 'Cash Surge & −10 Heat' },
  },
  {
    id: 'm_inbox7',
    track: 'mastery',
    icon: '📬',
    title: 'Answer 7 letters in your Mail Inbox',
    target: 7,
    progress: (s) => s.inboxAnswered,
    reward: { cashSecs: 145, minCash: 35000, charisma: 3, label: 'Big Cash & +3% Charisma' },
  },
  {
    id: 'm_char65',
    track: 'mastery',
    icon: '👑',
    title: 'Build personal Charisma to 65%',
    target: 65,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 165, minCash: 55000, miniBoomSecs: 14, label: 'Big Cash & 14s Boom!' },
  },
  {
    id: 'm_comm4',
    track: 'mastery',
    icon: '🏥',
    title: 'Fund 4 different Community programs',
    target: 4,
    progress: (s) => s.communityTypes,
    reward: { miniBoomSecs: 15, heat: -20, label: '15s Boom & −20 Heat!' },
  },
  {
    id: 'm_souls300k',
    track: 'mastery',
    icon: '🌟',
    title: 'Reach 300,000 Souls Saved',
    target: 300_000,
    progress: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 15, members: 140, label: '15s Boom & +140 Members' },
  },
  {
    id: 'm_lives150',
    track: 'mastery',
    icon: '💚',
    title: 'Genuinely change 150 real lives',
    target: 150,
    progress: (s) => Math.floor(s.lives),
    reward: { heat: -18, faith: 15, charisma: 3, label: '−18 Heat · +15 Faith · +3% Charisma' },
  },
  {
    id: 'm_catch12',
    track: 'mastery',
    icon: '🛸',
    title: 'Catch 12 total indoor swoopers',
    target: 12,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 190, minCash: 120000, heat: -14, label: 'Huge Cash & −14 Heat' },
  },
  {
    id: 'm_char80',
    track: 'mastery',
    icon: '🔥',
    title: 'Build personal Charisma to 80%',
    target: 80,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 220, minCash: 250000, label: 'Massive Collection Surge' },
  },
  {
    id: 'm_souls2m',
    track: 'mastery',
    icon: '✨',
    title: 'Reach 2,000,000 Souls Saved',
    target: 2_000_000,
    progress: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 18, members: 320, label: '18s Mega Boom & +320 Members!' },
  },
  {
    id: 'm_lives500',
    track: 'mastery',
    icon: '❤️',
    title: 'Genuinely change 500 real lives',
    target: 500,
    progress: (s) => Math.floor(s.lives),
    reward: { heat: -24, charisma: 4, miniBoomSecs: 18, label: '−24 Heat · +4% Charisma · 18s Boom!' },
  },
  {
    id: 'm_char92',
    track: 'mastery',
    icon: '🏆',
    title: 'Build personal Charisma to 92%',
    target: 92,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 260, minCash: 600000, miniBoomSecs: 20, label: 'Jackpot Surge & 20s Boom!' },
  },
];

export const GOAL_TRACKS: BoardGoal[][] = [ACTION_GOALS, GROWTH_GOALS, MASTERY_GOALS];

/** Return the active goal for a given track (0 = Action, 1 = Growth, 2 = Mastery), with endless scaling beyond 48 goals! */
export function getTrackGoal(trackIdx: number, stepIdx: number): BoardGoal {
  const list = GOAL_TRACKS[trackIdx] ?? ACTION_GOALS;
  if (stepIdx < list.length) return list[stepIdx];

  const extra = stepIdx - list.length + 1;
  if (trackIdx === 0) {
    if (extra % 2 === 1) {
      const tgt = 22 + extra * 5;
      return {
        id: `stretch_a_hit_${stepIdx}`,
        track: 'action',
        icon: '📣',
        title: `Land ${tgt} total Hit Weekly Messages`,
        target: tgt,
        progress: (s) => s.sermonHits,
        reward: { miniBoomSecs: 15, charisma: 2, label: '15s Boom & +2% Charisma' },
      };
    }
    const tgt = 10 + extra * 3;
    return {
      id: `stretch_a_enc_${stepIdx}`,
      track: 'action',
      icon: '🎲',
      title: `Win ${tgt} total Press Your Luck Encores`,
      target: tgt,
      progress: (s) => s.encoreWins,
      reward: { cashSecs: 210, minCash: 150000, miniBoomSecs: 15, label: 'Huge Cash & 15s Boom!' },
    };
  }

  if (trackIdx === 1) {
    const tgt = 25000 + extra * 15000;
    return {
      id: `stretch_g_cong_${stepIdx}`,
      track: 'growth',
      icon: '🏟️',
      title: `Reach ${tgt.toLocaleString()} Congregation members`,
      target: tgt,
      progress: (s) => Math.floor(s.congregation),
      reward: { cashSecs: 240, minCash: 350000, faith: 12, label: 'Massive Offering Surge' },
    };
  }

  if (extra % 2 === 1) {
    const tgt = 12 + extra * 5;
    return {
      id: `stretch_m_catch_${stepIdx}`,
      track: 'mastery',
      icon: '🕊️',
      title: `Catch ${tgt} total indoor swoopers`,
      target: tgt,
      progress: (s) => s.platesCaught,
      reward: { cashSecs: 210, minCash: 140000, heat: -14, label: 'Big Cash & −14 Heat' },
    };
  }
  const tgt = 10 + extra * 4;
  return {
    id: `stretch_m_inbox_${stepIdx}`,
    track: 'mastery',
    icon: '✉️',
    title: `Answer ${tgt} total Mail Inbox letters`,
    target: tgt,
    progress: (s) => s.inboxAnswered,
    reward: { charisma: 3, heat: -16, label: '+3% Charisma & −16 Heat' },
  };
}
