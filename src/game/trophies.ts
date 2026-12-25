import type { EndingId } from './types';

export type TrophyTier = 'celestial' | 'showbiz' | 'secret' | 'notorious' | 'downfall' | 'otherside';

export interface TrophyMeta {
  icon: string;
  tier: TrophyTier;
  tierLabel: string;
  /** Ultra-short 3–5 word teaser shown under locked medallions on the shelf. */
  teaser: string;
  /** Fallback riddle if the ending entry itself has no hint field. */
  clue?: string;
}

export const TROPHY_META: Record<EndingId, TrophyMeta> = {
  realdeal: {
    icon: '🌟',
    tier: 'celestial',
    tierLabel: 'Celestial',
    teaser: 'Huge fortune, pure heart',
  },
  saint: {
    icon: '🕊️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    teaser: 'Humble life, real deeds',
  },
  neighborhood_miracle: {
    icon: '🏘️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    teaser: 'Small venue, 5 ministries',
  },
  left_at_peak: {
    icon: '⛰️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    teaser: 'Walk away at the top',
  },
  headliner: {
    icon: '🎸',
    tier: 'secret',
    tierLabel: 'Secret',
    teaser: 'Greatest sermon in the world',
  },
  patient_zero: {
    icon: '🎭',
    tier: 'secret',
    tierLabel: 'Secret',
    teaser: 'Devil under your halo',
  },
  no_whammies: {
    icon: '🎰',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    teaser: 'Press Your Luck legend',
  },
  one_person_revival: {
    icon: '⚡',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    teaser: 'Pack an arena solo',
  },
  comeback_kid: {
    icon: '🎤',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    teaser: 'Survive two rebrands',
  },
  mediocrity: {
    icon: '🪑',
    tier: 'showbiz',
    tierLabel: 'Classic',
    teaser: 'Right down the middle',
  },
  televangelist: {
    icon: '📺',
    tier: 'notorious',
    tierLabel: 'Notorious',
    teaser: 'Clean press, full pockets',
  },
  mogul: {
    icon: '✈️',
    tier: 'notorious',
    tierLabel: 'Notorious',
    teaser: 'Jet, yacht, $50M personal',
  },
  fraud: {
    icon: '🔥',
    tier: 'notorious',
    tierLabel: 'Notorious',
    teaser: 'Scandals & a glowing Ledger',
  },
  indicted: {
    icon: '⚖️',
    tier: 'downfall',
    tierLabel: 'Downfall',
    teaser: 'Three strikes at 100% Heat',
  },
  foreclosed: {
    icon: '🔒',
    tier: 'downfall',
    tierLabel: 'Downfall',
    teaser: 'Bankrupt for 45 seconds',
  },
  takeover: {
    icon: '🔱',
    tier: 'downfall',
    tierLabel: 'Downfall',
    teaser: 'Temptation hits 100%',
  },
  abandoned: {
    icon: '🚪',
    tier: 'downfall',
    tierLabel: 'Downfall',
    teaser: 'Empty pews, 0% Faith',
  },
  overlord: {
    icon: '👔',
    tier: 'otherside',
    tierLabel: 'Other Side',
    teaser: 'Rule from across the highway',
    clue: 'Finish a New Game+ run on The Other Side by draining rival churches.',
  },
  redeemed: {
    icon: '🌅',
    tier: 'otherside',
    tierLabel: 'Other Side',
    teaser: 'Flip the devil’s franchise',
    clue: 'Sign up for The Other Side — then secretly run an honest, charitable ministry.',
  },
};
