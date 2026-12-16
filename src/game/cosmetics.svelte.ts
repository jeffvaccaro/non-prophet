import { sound } from './sound';

export type HaloSkin = 'classic' | 'neon' | 'crown' | 'prism';
export type ForkSkin = 'classic' | 'gold' | 'chrome';
export type ThemeSkin = 'classic' | 'stained' | 'velvet';

export interface CosmeticItem {
  id: string;
  slot: 'halo' | 'fork' | 'theme' | 'keepsake';
  value: string;
  name: string;
  icon: string;
  priceLabel: string;
  blurb: string;
  truth: string;
  /** Optional Stripe Payment Link URL for future live monetization. */
  checkoutUrl?: string;
}

export const COSMETICS: CosmeticItem[] = [
  // ---- Halos ----
  {
    id: 'halo-classic',
    slot: 'halo',
    value: 'classic',
    name: 'Classic Gold Halo',
    icon: '😇',
    priceLabel: 'Free',
    blurb: 'Humble, timeless, understated.',
    truth: 'Standard issue. Zero watts.',
  },
  {
    id: 'halo-neon',
    slot: 'halo',
    value: 'neon',
    name: 'Megachurch Neon Halo',
    icon: '💫',
    priceLabel: '$0.99',
    blurb: 'Cyan-gold LED halo visible from the interstate.',
    truth: 'Requires a dedicated 20-amp breaker. Purely cosmetic.',
  },
  {
    id: 'halo-crown',
    slot: 'halo',
    value: 'crown',
    name: 'Televangelist Sunburst Crown',
    icon: '👑',
    priceLabel: '$1.99',
    blurb: 'Radiant golden rays for prime-time close-ups.',
    truth: 'Does not add Grace, cash, or souls. Looks fantastic in HD.',
  },
  {
    id: 'halo-prism',
    slot: 'halo',
    value: 'prism',
    name: 'Stained-Glass Prism Halo',
    icon: '🌈',
    priceLabel: '$1.99',
    blurb: 'Shifting cathedral glass spectrum.',
    truth: 'Purely cosmetic. Still cannot buy your way past St. Peter.',
  },

  // ---- Pitchforks ----
  {
    id: 'fork-classic',
    slot: 'fork',
    value: 'classic',
    name: 'Standard Crimson Fork',
    icon: '🔱',
    priceLabel: 'Free',
    blurb: 'Traditional downstairs branding.',
    truth: 'Included at no extra charge with your first bad decision.',
  },
  {
    id: 'fork-gold',
    slot: 'fork',
    value: 'gold',
    name: '24K Gold Pitchfork',
    icon: '✨',
    priceLabel: '$1.99',
    blurb: 'If you are going down, go down with tasteful trim.',
    truth: 'Purely cosmetic. St. Peter is not impressed by karat weight.',
  },
  {
    id: 'fork-chrome',
    slot: 'fork',
    value: 'chrome',
    name: 'Executive Obsidian Fork',
    icon: '🖤',
    priceLabel: '$0.99',
    blurb: 'Matte-black & chrome finish.',
    truth: 'Matches the blacked-out VIP SUVs in the parking lot.',
  },

  // ---- Sanctuary Themes ----
  {
    id: 'theme-classic',
    slot: 'theme',
    value: 'classic',
    name: 'Warm Sanctuary Gold',
    icon: '🏛️',
    priceLabel: 'Free',
    blurb: 'Candlelight and brass.',
    truth: 'The original palette.',
  },
  {
    id: 'theme-stained',
    slot: 'theme',
    value: 'stained',
    name: 'Midnight Stained Glass',
    icon: '🔷',
    priceLabel: '$1.99',
    blurb: 'Deep cathedral sapphire & gilded trim.',
    truth: 'Makes the strip mall feel vaguely European.',
  },
  {
    id: 'theme-velvet',
    slot: 'theme',
    value: 'velvet',
    name: 'Red Velvet Auditorium',
    icon: '🎭',
    priceLabel: '$1.99',
    blurb: 'Plush crimson theater drapery & warm brass.',
    truth: 'Purely visual. Zero boost to tithes or Oratory.',
  },

  // ---- The Pure Satire Keepsake ----
  {
    id: 'keepsake-thankyou',
    slot: 'keepsake',
    value: 'thankyou',
    name: 'A Genuine Thank-You Note',
    icon: '💌',
    priceLabel: '$2.99',
    blurb: 'Supports Non-Prophet and grants you an official Stewardship Thank-You Certificate.',
    truth: 'Literally gives you a thank-you note and a tiny ✨ badge. Zero gameplay advantage — buying your way to heaven does not work.',
  },
];

const COSMETICS_KEY = 'non-prophet-cosmetics';

interface CosmeticsState {
  owned: string[];
  halo: HaloSkin;
  fork: ForkSkin;
  theme: ThemeSkin;
  plateShown: boolean;
  supporter: boolean;
  thankYouNote: string | null;
}

const FREE_IDS = COSMETICS.filter((c) => c.priceLabel === 'Free').map((c) => c.id);

function loadCosmetics(): CosmeticsState {
  const def: CosmeticsState = {
    owned: [...FREE_IDS],
    halo: 'classic',
    fork: 'classic',
    theme: 'classic',
    plateShown: false,
    supporter: false,
    thankYouNote: null,
  };
  try {
    const raw = localStorage.getItem(COSMETICS_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<CosmeticsState>;
    const owned = Array.from(new Set([...FREE_IDS, ...(parsed.owned ?? [])]));
    return { ...def, ...parsed, owned };
  } catch {
    return def;
  }
}

class CosmeticsStore {
  s = $state<CosmeticsState>(loadCosmetics());

  private save() {
    try {
      localStorage.setItem(COSMETICS_KEY, JSON.stringify(this.s));
    } catch {
      // ignore storage errors
    }
  }

  has(id: string): boolean {
    return this.s.owned.includes(id);
  }

  isEquipped(item: CosmeticItem): boolean {
    if (item.slot === 'halo') return this.s.halo === item.value;
    if (item.slot === 'fork') return this.s.fork === item.value;
    if (item.slot === 'theme') return this.s.theme === item.value;
    return this.has(item.id);
  }

  /** Unlock (free preview mode on web; supports live checkoutUrl later) & immediately equip. */
  unlockAndEquip(item: CosmeticItem, pastorName: string) {
    if (item.checkoutUrl) {
      window.open(item.checkoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!this.s.owned.includes(item.id)) {
      this.s.owned = [...this.s.owned, item.id];
      sound.buy();
      sound.blessing();
    }
    if (item.slot === 'halo') this.s.halo = item.value as HaloSkin;
    else if (item.slot === 'fork') this.s.fork = item.value as ForkSkin;
    else if (item.slot === 'theme') this.s.theme = item.value as ThemeSkin;
    else if (item.slot === 'keepsake') {
      this.s.supporter = true;
      this.s.thankYouNote = `Dear ${pastorName || 'Beloved Pastor'}, thank you for planting a purely symbolic seed. The Stewardship Committee hereby acknowledges that you received zero Grace, zero cash, zero souls, and one genuinely heartfelt thank-you note. May your parking lot never need restriping.`;
    }
    this.save();
  }

  equip(item: CosmeticItem) {
    if (!this.has(item.id)) return;
    if (item.slot === 'halo') this.s.halo = item.value as HaloSkin;
    else if (item.slot === 'fork') this.s.fork = item.value as ForkSkin;
    else if (item.slot === 'theme') this.s.theme = item.value as ThemeSkin;
    this.save();
  }

  /** Called from the Year-10 satirical "Collection Plate" modal. */
  plantSeed(pastorName: string) {
    this.s.plateShown = true;
    this.s.supporter = true;
    const starter = ['halo-neon', 'keepsake-thankyou'];
    this.s.owned = Array.from(new Set([...this.s.owned, ...starter]));
    this.s.halo = 'neon';
    this.s.thankYouNote = `Official Preview Receipt for ${pastorName || 'Pastor'}: $0.00 charged ($0.99 in spirit). Thank you for testing Non-Prophet! Unlocked the Megachurch Neon Halo & your official ✨ Blessed badge. No Grace, cash, or souls were harmed in this transaction.`;
    sound.buy();
    sound.blessing();
    this.save();
  }

  passPlate() {
    this.s.plateShown = true;
    this.save();
  }
}

export const cosmetics = new CosmeticsStore();
