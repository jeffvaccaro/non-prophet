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
  platesCaught: number;
  peakHypeMult: number;
  sermonHits: number;
  pulpitWins: number;
  inboxAnswered: number;
  chairsOwned: number;
  staffCount: number;
  communityTypes: number;
  buildingTier: number;
  oratory: number;
}

export interface BoardGoal {
  id: string;
  icon: string;
  title: string;
  target: number;
  progress: (snap: GoalSnapshot) => number;
  reward: GoalReward;
}

export const BOARD_GOALS: BoardGoal[] = [
  {
    id: 'hype_15',
    icon: '🔥',
    title: 'Drum up ×1.5 Fervor combo on Preach',
    target: 1.5,
    progress: (s) => s.peakHypeMult,
    reward: { cashSecs: 45, minCash: 150, faith: 8, label: '+Cash & +8 Faith' },
  },
  {
    id: 'catch_1',
    icon: '🕊️',
    title: 'Snipe 1 swooping Dove or Drone',
    target: 1,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 60, minCash: 250, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'sermon_hit_1',
    icon: '📣',
    title: 'Land 1 Hit Weekly Message',
    target: 1,
    progress: (s) => s.sermonHits,
    reward: { miniBoomSecs: 10, label: '10s Mini Soul Boom!' },
  },
  {
    id: 'staff_1',
    icon: '🤖',
    title: 'Hire your first Auto-Preacher (Build → Staff)',
    target: 1,
    progress: (s) => s.staffCount,
    reward: { cashSecs: 70, minCash: 400, charisma: 2, label: '+Cash & +2% Charisma' },
  },
  {
    id: 'hype_2',
    icon: '⚡',
    title: 'Ignite ×2.0 Fervor combo by rapid preaching',
    target: 2,
    progress: (s) => s.peakHypeMult,
    reward: { members: 18, faith: 10, label: '+18 Members & +10 Faith' },
  },
  {
    id: 'inbox_2',
    icon: '✉️',
    title: 'Answer 2 letters in your Mail Inbox',
    target: 2,
    progress: (s) => s.inboxAnswered,
    reward: { charisma: 3, cashSecs: 65, minCash: 500, label: '+3% Charisma & Cash' },
  },
  {
    id: 'pulpit_win_1',
    icon: '🎙️',
    title: 'Ace 1 live Pulpit Moment (Mic, Silence, Cue, or Ovation)',
    target: 1,
    progress: (s) => s.pulpitWins,
    reward: { heat: -10, charisma: 2.5, label: '−10 Heat & +2.5% Charisma' },
  },
  {
    id: 'chairs_10',
    icon: '🪑',
    title: 'Max out Folding Chairs (10/10)',
    target: 10,
    progress: (s) => s.chairsOwned,
    reward: { cashSecs: 90, minCash: 800, label: 'Big Collection Surge' },
  },
  {
    id: 'hype_3',
    icon: '🌟',
    title: 'Hit ×3.0 Fervor combo on Preach',
    target: 3,
    progress: (s) => s.peakHypeMult,
    reward: { miniBoomSecs: 12, label: '12s Mini Soul Boom!' },
  },
  {
    id: 'hype_5',
    icon: '👑',
    title: 'Reach overdrive ×5.0 Fervor combo on Preach',
    target: 5,
    progress: (s) => s.peakHypeMult,
    reward: { miniBoomSecs: 16, charisma: 2, label: '16s Soul Boom & +2% Charisma!' },
  },
  {
    id: 'community_2',
    icon: '🍲',
    title: 'Fund 2 different Community programs (Spend → Ministry)',
    target: 2,
    progress: (s) => s.communityTypes,
    reward: { heat: -14, faith: 12, label: '−14 Heat & +12 Faith' },
  },
  {
    id: 'tier_2',
    icon: '🏛️',
    title: 'Move up to Brick Community Church (Tier 2)',
    target: 2,
    progress: (s) => s.buildingTier,
    reward: { cashSecs: 120, minCash: 3500, members: 40, label: 'Big Cash + 40 Members' },
  },
  {
    id: 'catch_4',
    icon: '🎯',
    title: 'Catch 4 swooping Doves or Drones',
    target: 4,
    progress: (s) => s.platesCaught,
    reward: { cashSecs: 130, minCash: 4000, charisma: 2.5, label: 'Cash Surge + 2.5% Charisma' },
  },
  {
    id: 'charisma_50',
    icon: '✨',
    title: 'Build personal Charisma to 50%',
    target: 50,
    progress: (s) => Math.floor(s.oratory),
    reward: { members: 65, miniBoomSecs: 12, label: '+65 Members & 12s Boom!' },
  },
  {
    id: 'sermon_hit_4',
    icon: '🔥',
    title: 'Land 4 Hit Weekly Messages',
    target: 4,
    progress: (s) => s.sermonHits,
    reward: { cashSecs: 150, minCash: 8000, charisma: 3, label: 'Huge Cash & +3% Charisma' },
  },
  {
    id: 'pulpit_win_3',
    icon: '🏆',
    title: 'Ace 3 live Pulpit Moments',
    target: 3,
    progress: (s) => s.pulpitWins,
    reward: { miniBoomSecs: 14, heat: -12, label: '14s Boom & −12 Heat' },
  },
  {
    id: 'tier_3',
    icon: '🏟️',
    title: 'Move up to The Megachurch (Tier 3)',
    target: 3,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 15, members: 140, label: '15s Boom & +140 Members' },
  },
  {
    id: 'charisma_70',
    icon: '👑',
    title: 'Build personal Charisma to 70%',
    target: 70,
    progress: (s) => Math.floor(s.oratory),
    reward: { cashSecs: 200, minCash: 35000, label: 'Massive Collection Surge' },
  },
  {
    id: 'tier_4',
    icon: '🌐',
    title: 'Move up to Global Campus (Tier 4)',
    target: 4,
    progress: (s) => s.buildingTier,
    reward: { miniBoomSecs: 18, cashSecs: 240, minCash: 150000, label: '18s Mega Boom + Cash!' },
  },
];

/** Endless stretch goals once the 18 main Board Goals are completed. */
export function getActiveBoardGoal(idx: number): BoardGoal {
  if (idx < BOARD_GOALS.length) return BOARD_GOALS[idx];
  const cycle = idx - BOARD_GOALS.length;
  const kind = cycle % 3;
  const tier = Math.floor(cycle / 3) + 1;
  if (kind === 0) {
    const tgt = 6 + tier * 3;
    return {
      id: `stretch_dove_${idx}`,
      icon: '🕊️',
      title: `Catch ${tgt} total Doves or Drones`,
      target: tgt,
      progress: (s) => s.platesCaught,
      reward: { cashSecs: 160, minCash: 10000, label: 'Collection Surge' },
    };
  }
  if (kind === 1) {
    const tgt = 5 + tier * 2;
    return {
      id: `stretch_hit_${idx}`,
      icon: '📣',
      title: `Land ${tgt} total Hit Weekly Messages`,
      target: tgt,
      progress: (s) => s.sermonHits,
      reward: { miniBoomSecs: 12, label: '12s Mini Soul Boom!' },
    };
  }
  const tgt = 4 + tier * 2;
  return {
    id: `stretch_pulpit_${idx}`,
    icon: '🎙️',
    title: `Ace ${tgt} total live Pulpit Moments`,
    target: tgt,
    progress: (s) => s.pulpitWins,
    reward: { heat: -12, charisma: 2, label: '−12 Heat & +2% Charisma' },
  };
}
