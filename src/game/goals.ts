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

// Track 0: Pulpit, Fervor, Sermons, Encores & Live Moments (16 goals + endless)
export const ACTION_GOALS: BoardGoal[] = [
  {
    id: 'a_hype15',
    track: 'action',
    icon: '🔥',
    title: 'Drum up ×1.5 Fervor combo on Preach',
    target: 1.5,
    progress: (s) => s.peakHypeMult,
    reward: { cashSecs: 45, minCash: 150, faith: 8, label: '+Cash & +8 Faith' },
  },
  {
    id: 'a_hit1',
    track: 'action',
    icon: '📣',
    title: 'Land 1 Hit Weekly Message',
    target: 1,
    progress: (s) => s.sermonHits,
    reward: { miniBoomSecs: 10, label: '10s Mini Soul Boom!' },
  },
  {
    id: 'a_hype2',
    track: 'action',
    icon: '⚡',
    title: 'Ignite ×2.0 Fervor combo by rapid preaching',
    target: 2,
    progress: (s) => s.peakHypeMult,
    reward: { members: 18, faith: 10, label: '+18 Members & +10 Faith' },
  },
  {
    id: 'a_encore1',
    track: 'action',
    icon: '🎲',
    title: 'Cash out 1 Press Your Luck sermon Encore',
    target: 1,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 75, minCash: 500, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'a_pulpit1',
    track: 'action',
    icon: '🎙️',
    title: 'Ace 1 live Pulpit Moment (Mic, Silence, Cue, or Ovation)',
    target: 1,
    progress: (s) => s.pulpitWins,
    reward: { heat: -10, charisma: 2.5, label: '−10 Heat & +2.5% Charisma' },
  },
  {
    id: 'a_hype3',
    track: 'action',
    icon: '🌟',
    title: 'Hit ×3.0 Fervor combo on Preach',
    target: 3,
    progress: (s) => s.peakHypeMult,
    reward: { miniBoomSecs: 12, label: '12s Mini Soul Boom!' },
  },
  {
    id: 'a_taps250',
    track: 'action',
    icon: '🙌',
    title: 'Deliver 250 manual Preaches',
    target: 250,
    progress: (s) => s.taps,
    reward: { cashSecs: 90, minCash: 1000, charisma: 2, label: 'Collection Surge + 2% Charisma' },
  },
  {
    id: 'a_hype4',
    track: 'action',
    icon: '💫',
    title: 'Reach ×4.0 Fervor combo on Preach',
    target: 4,
    progress: (s) => s.peakHypeMult,
    reward: { members: 45, miniBoomSecs: 12, label: '+45 Members & 12s Boom!' },
  },
  {
    id: 'a_hit4',
    track: 'action',
    icon: '✨',
    title: 'Land 4 Hit Weekly Messages',
    target: 4,
    progress: (s) => s.sermonHits,
    reward: { cashSecs: 130, minCash: 4500, charisma: 3, label: 'Big Cash & +3% Charisma' },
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
    id: 'a_encore3',
    track: 'action',
    icon: '🎰',
    title: 'Win 3 Press Your Luck sermon Encores',
    target: 3,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 150, minCash: 8000, faith: 12, label: 'Huge Cash & +12 Faith' },
  },
  {
    id: 'a_pulpit3',
    track: 'action',
    icon: '🏆',
    title: 'Ace 3 live Pulpit Moments',
    target: 3,
    progress: (s) => s.pulpitWins,
    reward: { miniBoomSecs: 14, heat: -14, label: '14s Boom & −14 Heat' },
  },
  {
    id: 'a_taps1000',
    track: 'action',
    icon: '⚡',
    title: 'Deliver 1,000 manual Preaches',
    target: 1000,
    progress: (s) => s.taps,
    reward: { charisma: 4, miniBoomSecs: 15, label: '+4% Charisma & 15s Boom!' },
  },
  {
    id: 'a_encore6',
    track: 'action',
    icon: '💎',
    title: 'Win 6 Press Your Luck sermon Encores',
    target: 6,
    progress: (s) => s.encoreWins,
    reward: { cashSecs: 210, minCash: 35000, miniBoomSecs: 16, label: 'Jackpot Cash & 16s Boom!' },
  },
  {
    id: 'a_hit10',
    track: 'action',
    icon: '🔥',
    title: 'Land 10 Hit Weekly Messages',
    target: 10,
    progress: (s) => s.sermonHits,
    reward: { members: 180, charisma: 4, label: '+180 Members & +4% Charisma' },
  },
  {
    id: 'a_pulpit7',
    track: 'action',
    icon: '🎙️',
    title: 'Ace 7 live Pulpit Moments',
    target: 7,
    progress: (s) => s.pulpitWins,
    reward: { heat: -20, miniBoomSecs: 18, label: '−20 Heat & 18s Mega Boom!' },
  },
];

// Track 1: Empire, Seating, Stage Tech, Staff & Venues (16 goals + endless)
export const GROWTH_GOALS: BoardGoal[] = [
  {
    id: 'g_chairs5',
    track: 'growth',
    icon: '🪑',
    title: 'Set out 5 Folding Chairs (Build → Church)',
    target: 5,
    progress: (s) => s.chairsOwned,
    reward: { cashSecs: 50, minCash: 200, members: 10, label: '+Cash & +10 Members' },
  },
  {
    id: 'g_staff1',
    track: 'growth',
    icon: '🤖',
    title: 'Hire your first Auto-Preacher (Build → Staff)',
    target: 1,
    progress: (s) => s.staffCount,
    reward: { cashSecs: 70, minCash: 400, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'g_chairs10',
    track: 'growth',
    icon: '🪑',
    title: 'Max out Folding Chairs (10/10)',
    target: 10,
    progress: (s) => s.chairsOwned,
    reward: { cashSecs: 90, minCash: 900, label: 'Big Collection Surge' },
  },
  {
    id: 'g_cong100',
    track: 'growth',
    icon: '👥',
    title: 'Grow your Congregation to 100 members',
    target: 100,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 100, minCash: 1500, faith: 10, label: 'Cash Surge & +10 Faith' },
  },
  {
    id: 'g_pews3',
    track: 'growth',
    icon: '🪵',
    title: 'Install 3 rows of Wooden Pews',
    target: 3,
    progress: (s) => s.pewsOwned,
    reward: { members: 30, charisma: 2, label: '+30 Members & +2% Charisma' },
  },
  {
    id: 'g_lights1',
    track: 'growth',
    icon: '💡',
    title: 'Install Stage Lighting (light up the sanctuary!)',
    target: 1,
    progress: (s) => s.lightsOwned,
    reward: { miniBoomSecs: 12, label: '12s Spotlight Boom!' },
  },
  {
    id: 'g_tier2',
    track: 'growth',
    icon: '🏛️',
    title: 'Move up to Suburban Sanctuary (Tier 2)',
    target: 2,
    progress: (s) => s.buildingTier,
    reward: { cashSecs: 120, minCash: 4000, members: 45, label: 'Big Cash + 45 Members' },
  },
  {
    id: 'g_broadcast',
    track: 'growth',
    icon: '📺',
    title: 'Go ● LIVE with Podcast, TV, or Network',
    target: 1,
    progress: (s) => (s.hasBroadcast ? 1 : 0),
    reward: { members: 75, charisma: 2.5, label: '+75 Members & +2.5% Charisma' },
  },
  {
    id: 'g_cong500',
    track: 'growth',
    icon: '🙌',
    title: 'Fill the room with 500 Congregation members',
    target: 500,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 140, minCash: 12000, label: 'Huge Collection Surge' },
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
    id: 'g_staff5',
    track: 'growth',
    icon: '🎙️',
    title: 'Build a preaching staff of 5 Auto-Preachers',
    target: 5,
    progress: (s) => s.staffCount,
    reward: { cashSecs: 160, minCash: 22000, label: 'Big Payroll Surplus' },
  },
  {
    id: 'g_tier3',
    track: 'growth',
    icon: '🏟️',
    title: 'Move up to Megachurch Arena (Tier 3)',
    target: 3,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 15, members: 160, label: '15s Boom & +160 Members' },
  },
  {
    id: 'g_cong2500',
    track: 'growth',
    icon: '🌟',
    title: 'Pack 2,500 members into your arena',
    target: 2500,
    progress: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 180, minCash: 60000, charisma: 3, label: 'Massive Cash + 3% Charisma' },
  },
  {
    id: 'g_cash5m',
    track: 'growth',
    icon: '💰',
    title: 'Raise $5,000,000 lifetime offering',
    target: 5_000_000,
    progress: (s) => Math.floor(s.lifetimeCash),
    reward: { miniBoomSecs: 16, heat: -12, label: '16s Boom & −12 Heat' },
  },
  {
    id: 'g_tier4',
    track: 'growth',
    icon: '🌐',
    title: 'Move up to Global Mega-Campus (Tier 4)',
    target: 4,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 18, cashSecs: 240, minCash: 200000, label: '18s Mega Boom + Cash!' },
  },
  {
    id: 'g_cong15000',
    track: 'growth',
    icon: '👑',
    title: 'Reach 15,000 Congregation members',
    target: 15000,
    progress: (s) => Math.floor(s.congregation),
    reward: { miniBoomSecs: 20, charisma: 4, label: '20s Revival Boom & +4% Charisma!' },
  },
];

// Track 2: Wildcards, Fly-Bys, Mail Inbox, Community, Charisma & Souls (16 goals + endless)
export const MASTERY_GOALS: BoardGoal[] = [
  {
    id: 'm_catch1',
    track: 'mastery',
    icon: '🕊️',
    title: 'Snipe 1 swooping Dove, Drone, or Spider-Cam',
    target: 1,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 60, minCash: 250, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'm_inbox2',
    track: 'mastery',
    icon: '✉️',
    title: 'Answer 2 letters in your Mail Inbox',
    target: 2,
    progress: (s) => s.inboxAnswered,
    reward: { charisma: 3, cashSecs: 65, minCash: 500, label: '+3% Charisma & Cash' },
  },
  {
    id: 'm_comm1',
    track: 'mastery',
    icon: '🍲',
    title: 'Fund your first Community program (Spend → Ministry)',
    target: 1,
    progress: (s) => s.communityTypes,
    reward: { heat: -12, faith: 10, label: '−12 Heat & +10 Faith' },
  },
  {
    id: 'm_souls5k',
    track: 'mastery',
    icon: '✦',
    title: 'Reach 5,000 Souls Saved',
    target: 5_000,
    progress: (s) => Math.floor(s.souls),
    reward: { cashSecs: 85, minCash: 1000, label: 'Revival Collection Surge' },
  },
  {
    id: 'm_catch3',
    track: 'mastery',
    icon: '🎯',
    title: 'Catch 3 indoor swoopers in the rafters',
    target: 3,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 110, minCash: 2500, charisma: 2.5, label: 'Cash Surge + 2.5% Charisma' },
  },
  {
    id: 'm_char40',
    track: 'mastery',
    icon: '✨',
    title: 'Build personal Charisma to 40%',
    target: 40,
    progress: (s) => Math.floor(s.oratory),
    reward: { members: 45, miniBoomSecs: 12, label: '+45 Members & 12s Boom!' },
  },
  {
    id: 'm_comm2',
    track: 'mastery',
    icon: '❤️',
    title: 'Fund 2 different Community programs',
    target: 2,
    progress: (s) => s.communityTypes,
    reward: { heat: -15, faith: 12, label: '−15 Heat & +12 Faith' },
  },
  {
    id: 'm_inbox5',
    track: 'mastery',
    icon: '📬',
    title: 'Answer 5 letters in your Mail Inbox',
    target: 5,
    progress: (s) => s.inboxAnswered,
    reward: { cashSecs: 130, minCash: 7500, charisma: 3, label: 'Big Cash & +3% Charisma' },
  },
  {
    id: 'm_souls100k',
    track: 'mastery',
    icon: '🌟',
    title: 'Reach 100,000 Souls Saved',
    target: 100_000,
    progress: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 14, members: 90, label: '14s Boom & +90 Members' },
  },
  {
    id: 'm_catch6',
    track: 'mastery',
    icon: '🛸',
    title: 'Catch 6 swooping Doves, Drones, or Cams',
    target: 6,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 150, minCash: 16000, heat: -10, label: 'Huge Cash & −10 Heat' },
  },
  {
    id: 'm_char60',
    track: 'mastery',
    icon: '👑',
    title: 'Build personal Charisma to 60%',
    target: 60,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 180, minCash: 25000, miniBoomSecs: 14, label: 'Big Cash & 14s Boom!' },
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
    id: 'm_comm4',
    track: 'mastery',
    icon: '🏥',
    title: 'Fund 4 different Community programs',
    target: 4,
    progress: (s) => s.communityTypes,
    reward: { miniBoomSecs: 16, heat: -20, label: '16s Boom & −20 Heat!' },
  },
  {
    id: 'm_char80',
    track: 'mastery',
    icon: '🔥',
    title: 'Build personal Charisma to 80%',
    target: 80,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 220, minCash: 80000, label: 'Massive Collection Surge' },
  },
  {
    id: 'm_souls2m',
    track: 'mastery',
    icon: '✨',
    title: 'Reach 2,000,000 Souls Saved',
    target: 2_000_000,
    progress: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 18, members: 250, label: '18s Mega Boom & +250 Members!' },
  },
  {
    id: 'm_catch12',
    track: 'mastery',
    icon: '🏆',
    title: 'Catch 12 total indoor swoopers',
    target: 12,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 250, minCash: 150000, charisma: 4, label: 'Jackpot Surge & +4% Charisma!' },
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
      const tgt = 10 + extra * 3;
      return {
        id: `stretch_a_hit_${stepIdx}`,
        track: 'action',
        icon: '📣',
        title: `Land ${tgt} total Hit Weekly Messages`,
        target: tgt,
        progress: (s) => s.sermonHits,
        reward: { miniBoomSecs: 14, charisma: 2, label: '14s Boom & +2% Charisma' },
      };
    }
    const tgt = 6 + extra * 2;
    return {
      id: `stretch_a_enc_${stepIdx}`,
      track: 'action',
      icon: '🎲',
      title: `Win ${tgt} total Press Your Luck Encores`,
      target: tgt,
      progress: (s) => s.encoreWins,
      reward: { cashSecs: 190, minCash: 40000, miniBoomSecs: 14, label: 'Huge Cash & 14s Boom!' },
    };
  }

  if (trackIdx === 1) {
    const tgt = 15000 + extra * 10000;
    return {
      id: `stretch_g_cong_${stepIdx}`,
      track: 'growth',
      icon: '🏟️',
      title: `Reach ${tgt.toLocaleString()} Congregation members`,
      target: tgt,
      progress: (s) => Math.floor(s.congregation),
      reward: { cashSecs: 220, minCash: 90000, faith: 12, label: 'Massive Offering Surge' },
    };
  }

  if (extra % 2 === 1) {
    const tgt = 12 + extra * 4;
    return {
      id: `stretch_m_catch_${stepIdx}`,
      track: 'mastery',
      icon: '🕊️',
      title: `Catch ${tgt} total indoor swoopers`,
      target: tgt,
      progress: (s) => s.platesCaught,
      reward: { cashSecs: 190, minCash: 35000, heat: -12, label: 'Big Cash & −12 Heat' },
    };
  }
  const tgt = 8 + extra * 3;
  return {
    id: `stretch_m_inbox_${stepIdx}`,
    track: 'mastery',
    icon: '✉️',
    title: `Answer ${tgt} total Mail Inbox letters`,
    target: tgt,
    progress: (s) => s.inboxAnswered,
    reward: { charisma: 3, heat: -14, label: '+3% Charisma & −14 Heat' },
  };
}
