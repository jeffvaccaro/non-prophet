export type GoalTrackId = 'action' | 'growth' | 'mastery';
export type GoalMode = 'delta' | 'milestone';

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
  hype3Hits: number;
  hype4Hits: number;
  hype5Hits: number;
  sermonHits: number;
  encoreWins: number;
  pulpitWins: number;
  inboxAnswered: number;
  lightsOwned: number;
  soundOwned: number;
  pyroOwned: number;
  hasBroadcast: boolean;
  staffCount: number;
  ministryCount: number;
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
  mode: GoalMode;
  icon: string;
  title: string;
  target: number;
  /** Underlying counter. For 'delta' goals, progress = metric(snap) - baseline; for 'milestone' goals, progress = metric(snap). */
  metric: (snap: GoalSnapshot) => number;
  reward: GoalReward;
}

export const TRACK_META: Record<GoalTrackId, { icon: string; name: string }> = {
  action: { icon: '🔥', name: 'Pulpit & Action' },
  growth: { icon: '🏛️', name: 'Empire & Venues' },
  mastery: { icon: '✨', name: 'Wildcards & Ministry' },
};

// Track 0: Pulpit, Fervor, Sermons, Encores & Live Moments
// 100% DELTA ('do X from now') so goals NEVER pre-complete in the background or stack!
export const ACTION_GOALS: BoardGoal[] = [
  {
    id: 'a_taps250',
    track: 'action',
    mode: 'delta',
    icon: '🙌',
    title: 'Deliver 250 manual Preaches',
    target: 250,
    metric: (s) => s.taps,
    reward: { cashSecs: 28, minCash: 600, faith: 8, label: '+Cash & +8 Faith' },
  },
  {
    id: 'a_hit2',
    track: 'action',
    mode: 'delta',
    icon: '📣',
    title: 'Land 2 Hit Weekly Messages',
    target: 2,
    metric: (s) => s.sermonHits,
    reward: { cashSecs: 35, minCash: 1200, charisma: 1.5, label: '+Cash & +1.5% Charisma' },
  },
  {
    id: 'a_hype3',
    track: 'action',
    mode: 'delta',
    icon: '🔥',
    title: 'Ignite a ×3.0 Fervor combo by rapid preaching',
    target: 1,
    metric: (s) => s.hype3Hits,
    reward: { faith: 10, charisma: 1.5, label: '+10 Faith & +1.5% Charisma' },
  },
  {
    id: 'a_encore2',
    track: 'action',
    mode: 'delta',
    icon: '🎲',
    title: 'Cash out 2 Press Your Luck sermon Encores',
    target: 2,
    metric: (s) => s.encoreWins,
    reward: { cashSecs: 40, minCash: 2500, heat: -8, label: '+Cash & −8 Heat' },
  },
  {
    id: 'a_pulpit2',
    track: 'action',
    mode: 'delta',
    icon: '🎙️',
    title: 'Ace 2 live Pulpit Moments or Telethons',
    target: 2,
    metric: (s) => s.pulpitWins,
    reward: { miniBoomSecs: 10, heat: -10, label: '10s Mini Boom & −10 Heat!' },
  },
  {
    id: 'a_taps500',
    track: 'action',
    mode: 'delta',
    icon: '⚡',
    title: 'Deliver 500 manual Preaches',
    target: 500,
    metric: (s) => s.taps,
    reward: { cashSecs: 40, minCash: 5000, members: 40, label: 'Offering Surge + 40 Members' },
  },
  {
    id: 'a_hype4',
    track: 'action',
    mode: 'delta',
    icon: '💫',
    title: 'Ignite ×4.0 Fervor combo twice on Preach',
    target: 2,
    metric: (s) => s.hype4Hits,
    reward: { charisma: 2, faith: 12, label: '+2% Charisma & +12 Faith' },
  },
  {
    id: 'a_hit4',
    track: 'action',
    mode: 'delta',
    icon: '✨',
    title: 'Land 4 Hit Weekly Messages',
    target: 4,
    metric: (s) => s.sermonHits,
    reward: { cashSecs: 45, minCash: 10000, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'a_encore3',
    track: 'action',
    mode: 'delta',
    icon: '🎰',
    title: 'Win 3 Press Your Luck sermon Encores',
    target: 3,
    metric: (s) => s.encoreWins,
    reward: { miniBoomSecs: 12, faith: 10, label: '12s Boom & +10 Faith!' },
  },
  {
    id: 'a_hype5',
    track: 'action',
    mode: 'delta',
    icon: '👑',
    title: 'Hit overdrive ×5.0 Fervor MAX twice',
    target: 2,
    metric: (s) => s.hype5Hits,
    reward: { charisma: 2.5, heat: -12, label: '+2.5% Charisma & −12 Heat' },
  },
  {
    id: 'a_pulpit3',
    track: 'action',
    mode: 'delta',
    icon: '🏆',
    title: 'Ace 3 live Pulpit Moments or Telethons',
    target: 3,
    metric: (s) => s.pulpitWins,
    reward: { cashSecs: 50, minCash: 25000, heat: -14, label: 'Cash Surge & −14 Heat' },
  },
  {
    id: 'a_taps1000',
    track: 'action',
    mode: 'delta',
    icon: '🔥',
    title: 'Deliver 1,000 manual Preaches',
    target: 1000,
    metric: (s) => s.taps,
    reward: { miniBoomSecs: 12, charisma: 2.5, label: '12s Boom & +2.5% Charisma!' },
  },
  {
    id: 'a_hit6',
    track: 'action',
    mode: 'delta',
    icon: '📣',
    title: 'Land 6 Hit Weekly Messages',
    target: 6,
    metric: (s) => s.sermonHits,
    reward: { cashSecs: 55, minCash: 45000, members: 120, label: 'Big Cash & +120 Members' },
  },
  {
    id: 'a_encore5',
    track: 'action',
    mode: 'delta',
    icon: '💎',
    title: 'Win 5 Press Your Luck sermon Encores',
    target: 5,
    metric: (s) => s.encoreWins,
    reward: { miniBoomSecs: 14, charisma: 2.5, label: '14s Mega Boom & +2.5% Charisma!' },
  },
];

// Track 1: Empire, Stage Tech, Staff & Earned Building Tiers
// Strict frontier MILESTONES — when advancing, any already-passed milestone auto-skips to your real next frontier!
export const GROWTH_GOALS: BoardGoal[] = [
  {
    id: 'g_lights2',
    track: 'growth',
    mode: 'milestone',
    icon: '💡',
    title: 'Install 2 × Stage Lighting in your Chapel',
    target: 2,
    metric: (s) => s.lightsOwned,
    reward: { cashSecs: 30, minCash: 1500, faith: 8, label: '+Cash & +8 Faith' },
  },
  {
    id: 'g_tier2',
    track: 'growth',
    mode: 'milestone',
    icon: '🏫',
    title: 'Move up to Brick Community Church (Tier 2)',
    target: 2,
    metric: (s) => s.buildingTier,
    reward: { cashSecs: 40, minCash: 5000, members: 45, label: 'Ribbon-Cut Cash + 45 Members' },
  },
  {
    id: 'g_cong500',
    track: 'growth',
    mode: 'milestone',
    icon: '👥',
    title: 'Grow your Congregation to 500 members',
    target: 500,
    metric: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 40, minCash: 10000, faith: 10, label: 'Cash Surge & +10 Faith' },
  },
  {
    id: 'g_staff4',
    track: 'growth',
    mode: 'milestone',
    icon: '🤖',
    title: 'Build a preaching staff of 4 Auto-Preachers',
    target: 4,
    metric: (s) => s.staffCount,
    reward: { charisma: 2, cashSecs: 40, minCash: 15000, label: '+2% Charisma & Cash' },
  },
  {
    id: 'g_sound2',
    track: 'growth',
    mode: 'milestone',
    icon: '🔊',
    title: 'Install 2 × Concert Sound System',
    target: 2,
    metric: (s) => s.soundOwned,
    reward: { miniBoomSecs: 10, faith: 10, label: '10s Soundcheck Boom & +10 Faith!' },
  },
  {
    id: 'g_broadcast',
    track: 'growth',
    mode: 'milestone',
    icon: '📺',
    title: 'Go ● LIVE with Podcast, TV, or Network',
    target: 1,
    metric: (s) => (s.hasBroadcast ? 1 : 0),
    reward: { members: 90, charisma: 2, label: '+90 Members & +2% Charisma' },
  },
  {
    id: 'g_pyro1',
    track: 'growth',
    mode: 'milestone',
    icon: '🎇',
    title: 'Install Indoor Pyrotechnics on your stage',
    target: 1,
    metric: (s) => s.pyroOwned,
    reward: { miniBoomSecs: 12, faith: 10, label: '12s Pyro Boom & +10 Faith!' },
  },
  {
    id: 'g_cong1400',
    track: 'growth',
    mode: 'milestone',
    icon: '🙌',
    title: 'Grow your Congregation to 1,400 members',
    target: 1400,
    metric: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 45, minCash: 45000, label: 'Collection Surge' },
  },
  {
    id: 'g_tier3',
    track: 'growth',
    mode: 'milestone',
    icon: '🏛️',
    title: 'Move up to The Megachurch (Tier 3)',
    target: 3,
    metric: (s) => s.buildingTier,
    reward: { miniBoomSecs: 12, members: 180, label: '12s Boom & +180 Members!' },
  },
  {
    id: 'g_staff8',
    track: 'growth',
    mode: 'milestone',
    icon: '🎙️',
    title: 'Expand your staff to 8 Auto-Preachers',
    target: 8,
    metric: (s) => s.staffCount,
    reward: { cashSecs: 50, minCash: 90000, heat: -10, label: 'Payroll Surplus & −10 Heat' },
  },
  {
    id: 'g_cong3500',
    track: 'growth',
    mode: 'milestone',
    icon: '🌟',
    title: 'Pack 3,500 members into your sanctuary',
    target: 3500,
    metric: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 55, minCash: 200000, charisma: 2.5, label: 'Big Cash + 2.5% Charisma' },
  },
  {
    id: 'g_char76',
    track: 'growth',
    mode: 'milestone',
    icon: '👑',
    title: 'Reach 76% personal Charisma (Campus ready)',
    target: 76,
    metric: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 55, minCash: 350000, faith: 12, label: 'Big Cash & +12 Faith' },
  },
  {
    id: 'g_tier4',
    track: 'growth',
    mode: 'milestone',
    icon: '🏟️',
    title: 'Move up to Global Campus (Tier 4)',
    target: 4,
    metric: (s) => s.buildingTier,
    reward: { miniBoomSecs: 15, cashSecs: 60, minCash: 500000, label: '15s Grand Opening Boom!' },
  },
  {
    id: 'g_cong10000',
    track: 'growth',
    mode: 'milestone',
    icon: '🌐',
    title: 'Reach 10,000 Congregation members',
    target: 10000,
    metric: (s) => Math.floor(s.congregation),
    reward: { cashSecs: 60, minCash: 750000, charisma: 3, label: 'Global Surge & +3% Charisma' },
  },
  {
    id: 'g_staff15',
    track: 'growth',
    mode: 'milestone',
    icon: '🎧',
    title: 'Lead a preaching network of 15 Auto-Preachers',
    target: 15,
    metric: (s) => s.staffCount,
    reward: { miniBoomSecs: 14, faith: 15, label: '14s Boom & +15 Faith!' },
  },
  {
    id: 'g_cong25000',
    track: 'growth',
    mode: 'milestone',
    icon: '👑',
    title: 'Reach 25,000 Congregation members',
    target: 25000,
    metric: (s) => Math.floor(s.congregation),
    reward: { miniBoomSecs: 16, charisma: 3, label: '16s Revival Boom & +3% Charisma!' },
  },
];

// Track 2: Wildcards, Fly-Bys, Mail Inbox, Ministry & Soul Harvest
// 100% DELTA ('do X from now') so goals NEVER stack or cascade-complete!
export const MASTERY_GOALS: BoardGoal[] = [
  {
    id: 'm_catch2',
    track: 'mastery',
    mode: 'delta',
    icon: '🕊️',
    title: 'Snipe 2 swooping Doves, Drones, or Spider-Cams',
    target: 2,
    metric: (s) => s.platesCaught,
    reward: { cashSecs: 30, minCash: 1000, charisma: 1.5, label: '+Cash & +1.5% Charisma' },
  },
  {
    id: 'm_inbox2',
    track: 'mastery',
    mode: 'delta',
    icon: '✉️',
    title: 'Answer 2 letters in your Mail Inbox',
    target: 2,
    metric: (s) => s.inboxAnswered,
    reward: { charisma: 2, faith: 8, label: '+2% Charisma & +8 Faith' },
  },
  {
    id: 'm_ministry2',
    track: 'mastery',
    mode: 'delta',
    icon: '🍲',
    title: 'Fund 2 Community upgrades (Spend → Ministry)',
    target: 2,
    metric: (s) => s.ministryCount,
    reward: { heat: -14, faith: 12, label: '−14 Heat & +12 Faith' },
  },
  {
    id: 'm_souls35k',
    track: 'mastery',
    mode: 'delta',
    icon: '✦',
    title: 'Save 35,000 new Souls',
    target: 35_000,
    metric: (s) => Math.floor(s.souls),
    reward: { cashSecs: 35, minCash: 6000, members: 45, label: '+Cash & +45 Members' },
  },
  {
    id: 'm_catch4',
    track: 'mastery',
    mode: 'delta',
    icon: '🎯',
    title: 'Catch 4 indoor swoopers in the rafters',
    target: 4,
    metric: (s) => s.platesCaught,
    reward: { cashSecs: 40, minCash: 14000, heat: -10, label: 'Cash Surge & −10 Heat' },
  },
  {
    id: 'm_inbox3',
    track: 'mastery',
    mode: 'delta',
    icon: '📬',
    title: 'Answer 3 letters in your Mail Inbox',
    target: 3,
    metric: (s) => s.inboxAnswered,
    reward: { charisma: 2, cashSecs: 40, minCash: 18000, label: '+2% Charisma & Cash' },
  },
  {
    id: 'm_lives50',
    track: 'mastery',
    mode: 'delta',
    icon: '💚',
    title: 'Genuinely change 50 more real lives',
    target: 50,
    metric: (s) => Math.floor(s.lives),
    reward: { heat: -16, faith: 12, charisma: 2, label: '−16 Heat · +12 Faith · +2% Charisma' },
  },
  {
    id: 'm_souls200k',
    track: 'mastery',
    mode: 'delta',
    icon: '🌟',
    title: 'Save 200,000 new Souls',
    target: 200_000,
    metric: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 12, members: 100, label: '12s Boom & +100 Members!' },
  },
  {
    id: 'm_ministry3',
    track: 'mastery',
    mode: 'delta',
    icon: '🏥',
    title: 'Fund 3 more Community upgrades',
    target: 3,
    metric: (s) => s.ministryCount,
    reward: { heat: -18, charisma: 2.5, label: '−18 Heat & +2.5% Charisma' },
  },
  {
    id: 'm_catch6',
    track: 'mastery',
    mode: 'delta',
    icon: '🛸',
    title: 'Catch 6 indoor swoopers in the rafters',
    target: 6,
    metric: (s) => s.platesCaught,
    reward: { cashSecs: 50, minCash: 65000, heat: -12, label: 'Big Cash & −12 Heat' },
  },
  {
    id: 'm_inbox4',
    track: 'mastery',
    mode: 'delta',
    icon: '✉️',
    title: 'Answer 4 letters in your Mail Inbox',
    target: 4,
    metric: (s) => s.inboxAnswered,
    reward: { charisma: 2.5, faith: 12, label: '+2.5% Charisma & +12 Faith' },
  },
  {
    id: 'm_souls1m',
    track: 'mastery',
    mode: 'delta',
    icon: '✨',
    title: 'Save 1,000,000 new Souls',
    target: 1_000_000,
    metric: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 14, members: 220, label: '14s Mega Boom & +220 Members!' },
  },
  {
    id: 'm_lives180',
    track: 'mastery',
    mode: 'delta',
    icon: '❤️',
    title: 'Genuinely change 180 more real lives',
    target: 180,
    metric: (s) => Math.floor(s.lives),
    reward: { heat: -22, charisma: 3, miniBoomSecs: 14, label: '−22 Heat · +3% Charisma · 14s Boom!' },
  },
];

export const GOAL_TRACKS: BoardGoal[][] = [ACTION_GOALS, GROWTH_GOALS, MASTERY_GOALS];

/** Return the active goal for a given track (0 = Action, 1 = Growth, 2 = Mastery), with endless scaling! */
export function getTrackGoal(trackIdx: number, stepIdx: number): BoardGoal {
  const list = GOAL_TRACKS[trackIdx] ?? ACTION_GOALS;
  if (stepIdx < list.length) return list[stepIdx];

  const extra = stepIdx - list.length + 1;
  if (trackIdx === 0) {
    const cycle = extra % 3;
    if (cycle === 1) {
      const tgt = 4 + Math.min(8, extra);
      return {
        id: `stretch_a_hit_${stepIdx}`,
        track: 'action',
        mode: 'delta',
        icon: '📣',
        title: `Land ${tgt} Hit Weekly Messages`,
        target: tgt,
        metric: (s) => s.sermonHits,
        reward: { miniBoomSecs: 12, charisma: 1.5, label: '12s Boom & +1.5% Charisma' },
      };
    }
    if (cycle === 2) {
      const tgt = 3 + Math.min(5, Math.floor(extra / 2));
      return {
        id: `stretch_a_enc_${stepIdx}`,
        track: 'action',
        mode: 'delta',
        icon: '🎲',
        title: `Win ${tgt} Press Your Luck Encores`,
        target: tgt,
        metric: (s) => s.encoreWins,
        reward: { cashSecs: 50, minCash: 80000, heat: -10, label: 'Big Cash & −10 Heat' },
      };
    }
    const tgt = 800 + extra * 250;
    return {
      id: `stretch_a_tap_${stepIdx}`,
      track: 'action',
      mode: 'delta',
      icon: '⚡',
      title: `Deliver ${tgt.toLocaleString()} manual Preaches`,
      target: tgt,
      metric: (s) => s.taps,
      reward: { cashSecs: 50, minCash: 100000, charisma: 2, label: 'Big Cash & +2% Charisma' },
    };
  }

  if (trackIdx === 1) {
    const tgt = 25000 + extra * 15000;
    return {
      id: `stretch_g_cong_${stepIdx}`,
      track: 'growth',
      mode: 'milestone',
      icon: '🏟️',
      title: `Reach ${tgt.toLocaleString()} Congregation members`,
      target: tgt,
      metric: (s) => Math.floor(s.congregation),
      reward: { cashSecs: 55, minCash: 250000, faith: 12, label: 'Massive Offering Surge' },
    };
  }

  const cycle = extra % 3;
  if (cycle === 1) {
    const tgt = 5 + Math.min(8, extra);
    return {
      id: `stretch_m_catch_${stepIdx}`,
      track: 'mastery',
      mode: 'delta',
      icon: '🕊️',
      title: `Catch ${tgt} indoor swoopers`,
      target: tgt,
      metric: (s) => s.platesCaught,
      reward: { cashSecs: 50, minCash: 80000, heat: -12, label: 'Big Cash & −12 Heat' },
    };
  }
  if (cycle === 2) {
    const tgt = 3 + Math.min(5, Math.floor(extra / 2));
    return {
      id: `stretch_m_inbox_${stepIdx}`,
      track: 'mastery',
      mode: 'delta',
      icon: '✉️',
      title: `Answer ${tgt} Mail Inbox letters`,
      target: tgt,
      metric: (s) => s.inboxAnswered,
      reward: { charisma: 2, heat: -14, label: '+2% Charisma & −14 Heat' },
    };
  }
  const tgt = 1_500_000 * extra;
  return {
    id: `stretch_m_souls_${stepIdx}`,
    track: 'mastery',
    mode: 'delta',
    icon: '✦',
    title: `Save ${tgt.toLocaleString()} new Souls`,
    target: tgt,
    metric: (s) => Math.floor(s.souls),
    reward: { miniBoomSecs: 14, members: 250, label: '14s Boom & +250 Members!' },
  };
}
