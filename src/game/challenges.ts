import type { ChallengeId } from './types';

export interface ChallengeMeta {
  id: ChallengeId;
  icon: string;
  name: string;
  short: string;
  badge: string;
  rules: string;
}

export const CHALLENGES: ChallengeMeta[] = [
  {
    id: 'standard',
    icon: '🏛️',
    name: 'Standard Career',
    short: 'Standard',
    badge: '',
    rules: 'Classic 50 to 65 year career. Full build, spend, and ending balance.',
  },
  {
    id: 'speedrun',
    icon: '⏱️',
    name: '20-Year Sprint',
    short: '20Y Sprint',
    badge: '⏱️ 20Y SPRINT',
    rules: 'Final Audit arrives at Year 20 (early Retire at Year 12). 1.8× crowd growth & 1.5× faster sermons.',
  },
  {
    id: 'poverty',
    icon: '🕊️',
    name: 'Vow of Poverty',
    short: 'Poverty',
    badge: '🕊️ VOW OF POVERTY',
    rules: 'Pastoral luxuries & Pastor Cut locked at 0%. 1.5× Ministry Ledger & Lives Changed, +35% Heat cool-down.',
  },
  {
    id: 'highroller',
    icon: '🎰',
    name: 'High Roller',
    short: 'High Roller',
    badge: '🎰 HIGH ROLLER',
    rules: '2× Cash Income, 2× Heat Gain from every scandal, grift, and luxury purchase. High-wire televangelism.',
  },
];

export const CHALLENGE_BY_ID: Record<ChallengeId, ChallengeMeta> = {
  standard: CHALLENGES[0],
  speedrun: CHALLENGES[1],
  poverty: CHALLENGES[2],
  highroller: CHALLENGES[3],
};
