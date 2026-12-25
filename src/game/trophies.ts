import type { EndingId } from './types';

export type TrophyTier = 'celestial' | 'showbiz' | 'secret' | 'notorious' | 'downfall' | 'otherside';
export type GateVerdictTone = 'admitted' | 'special' | 'limbo' | 'denied';

export interface TrophyMeta {
  icon: string;
  tier: TrophyTier;
  tierLabel: string;
  /** Bold 1-line Gatekeeper decision stamped prominently on Form 1040-G. */
  verdict: string;
  verdictTone: GateVerdictTone;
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
    verdict: 'ADMITTED · FRONT DOOR HELD OPEN',
    verdictTone: 'admitted',
    teaser: 'Huge fortune, pure heart',
  },
  saint: {
    icon: '🕊️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    verdict: 'ADMITTED · FRONT-ROW FOLDING CHAIR',
    verdictTone: 'admitted',
    teaser: 'Humble life, real deeds',
  },
  neighborhood_miracle: {
    icon: '🏘️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    verdict: 'ADMITTED · STRAIGHT THROUGH THE FRONT DOOR',
    verdictTone: 'admitted',
    teaser: 'Small venue, 5 ministries',
  },
  left_at_peak: {
    icon: '⛰️',
    tier: 'celestial',
    tierLabel: 'Celestial',
    verdict: 'ADMITTED · STAMPED IN GOLD INK',
    verdictTone: 'admitted',
    teaser: 'Walk away at the top',
  },
  headliner: {
    icon: '🎸',
    tier: 'secret',
    tierLabel: 'Secret',
    verdict: 'ADMITTED · BACKSTAGE PASS (NO FOG MACHINE)',
    verdictTone: 'special',
    teaser: 'Greatest sermon in the world',
  },
  patient_zero: {
    icon: '🎭',
    tier: 'secret',
    tierLabel: 'Secret',
    verdict: 'SPLIT DECISION · BOTH DOORS OPENED AT ONCE',
    verdictTone: 'special',
    teaser: 'Devil under your halo',
  },
  no_whammies: {
    icon: '🎰',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    verdict: 'ADMITTED · NO RAFFLES IN THE LOBBY',
    verdictTone: 'admitted',
    teaser: 'Press Your Luck legend',
  },
  one_person_revival: {
    icon: '⚡',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    verdict: 'ADMITTED · TAKE A SEAT & ICE YOUR WRISTS',
    verdictTone: 'admitted',
    teaser: 'Pack an arena solo',
  },
  comeback_kid: {
    icon: '🎤',
    tier: 'showbiz',
    tierLabel: 'Showbiz',
    verdict: 'ADMITTED · VELVET ROPE & CAMERA CREW',
    verdictTone: 'special',
    teaser: 'Survive two rebrands',
  },
  mediocrity: {
    icon: '🪑',
    tier: 'showbiz',
    tierLabel: 'Classic',
    verdict: 'ADMITTED · MIDDLE SECTION (NOT THE FRONT)',
    verdictTone: 'limbo',
    teaser: 'Right down the middle',
  },
  televangelist: {
    icon: '📺',
    tier: 'notorious',
    tierLabel: 'Notorious',
    verdict: 'HELD IN LIMBO · THE CELESTIAL WAITING ROOM',
    verdictTone: 'limbo',
    teaser: 'Clean press, full pockets',
  },
  mogul: {
    icon: '✈️',
    tier: 'notorious',
    tierLabel: 'Notorious',
    verdict: 'DENIED · DOWNSTAIRS-DOWNSTAIRS VALET',
    verdictTone: 'denied',
    teaser: 'Jet, yacht, $50M personal',
  },
  fraud: {
    icon: '🔥',
    tier: 'notorious',
    tierLabel: 'Notorious',
    verdict: 'DENIED · ESCALATOR GOING DOWN',
    verdictTone: 'denied',
    teaser: 'Scandals & a glowing Ledger',
  },
  indicted: {
    icon: '⚖️',
    tier: 'downfall',
    tierLabel: 'Downfall',
    verdict: 'INDICTED · FEDERAL WARRANT BEFORE THE GATE',
    verdictTone: 'denied',
    teaser: 'Three strikes at 100% Heat',
  },
  foreclosed: {
    icon: '🔒',
    tier: 'downfall',
    tierLabel: 'Downfall',
    verdict: 'FORECLOSED · PADLOCKED BY THE BANK',
    verdictTone: 'denied',
    teaser: 'Bankrupt for 45 seconds',
  },
  takeover: {
    icon: '🔱',
    tier: 'downfall',
    tierLabel: 'Downfall',
    verdict: 'DENIED · REGIONAL MANAGEMENT (BASEMENT)',
    verdictTone: 'denied',
    teaser: 'Temptation hits 100%',
  },
  abandoned: {
    icon: '🚪',
    tier: 'downfall',
    tierLabel: 'Downfall',
    verdict: 'CLOSED · LOCKS CHANGED ON TUESDAY',
    verdictTone: 'denied',
    teaser: 'Empty pews, 0% Faith',
  },
  overlord: {
    icon: '👔',
    tier: 'otherside',
    tierLabel: 'Other Side',
    verdict: 'DENIED · RED ARROW STRAIGHT DOWN',
    verdictTone: 'denied',
    teaser: 'Rule from across the highway',
    clue: 'Finish a New Game+ run on The Other Side by draining rival churches.',
  },
  redeemed: {
    icon: '🌅',
    tier: 'otherside',
    tierLabel: 'Other Side',
    verdict: 'ADMITTED · GATES SWUNG WIDE OPEN',
    verdictTone: 'admitted',
    teaser: 'Flip the devil’s franchise',
    clue: 'Sign up for The Other Side — then secretly run an honest, charitable ministry.',
  },
};
