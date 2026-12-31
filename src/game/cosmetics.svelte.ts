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
  /** Gameplay / QoL perk granted permanently once unlocked (active regardless of which look you equip). */
  perk?: string;
  /** Canonical cross-platform IAP SKU (Stripe, Apple App Store, Google Play). */
  sku?: string;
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
    sku: 'np_halo_neon',
    perk: 'Swooping Doves & Drones fly 20% slower with a larger catch hitbox.',
    blurb: 'Cyan-gold LED halo visible from the interstate.',
    truth: 'Requires a dedicated 20-amp breaker. Much easier to snipe passing windfalls.',
  },
  {
    id: 'halo-crown',
    slot: 'halo',
    value: 'crown',
    name: 'Televangelist Sunburst Crown',
    icon: '👑',
    priceLabel: '$1.99',
    sku: 'np_halo_crown',
    perk: 'Soul Booms last +5s longer (25s instead of 20s) for bigger PBs.',
    blurb: 'Radiant golden rays for prime-time close-ups.',
    truth: 'Still cannot move the Ledger, just buys you five extra seconds of glory.',
  },
  {
    id: 'halo-prism',
    slot: 'halo',
    value: 'prism',
    name: 'Stained-Glass Prism Halo',
    icon: '🌈',
    priceLabel: '$1.99',
    sku: 'np_halo_prism',
    perk: 'Offline gains jump from 50% → 80% with a 12-hour cap (up from 8h).',
    blurb: 'Shifting cathedral glass spectrum.',
    truth: 'The plate passes more efficiently even when you sleep in.',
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
    sku: 'np_fork_gold',
    perk: 'Instantly unlocks Devil Mode + −20% Exodus Strike cooldowns.',
    blurb: 'If you are going down, go down with tasteful trim.',
    truth: 'Skip straight across the highway. The Gatekeeper is still not impressed by karat weight.',
  },
  {
    id: 'fork-chrome',
    slot: 'fork',
    value: 'chrome',
    name: 'Executive Obsidian Fork',
    icon: '🖤',
    priceLabel: '$0.99',
    sku: 'np_fork_chrome',
    perk: 'Rebuke & Press Conference cooldowns reduced by 25%.',
    blurb: 'Matte-black & chrome finish.',
    truth: 'Matches the blacked-out VIP SUVs, and speeds up crisis control.',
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
    sku: 'np_theme_stained',
    perk: 'Faith decays 15% slower + +15% Charisma practice gain.',
    blurb: 'Deep cathedral sapphire & gilded trim.',
    truth: 'Makes the strip mall feel vaguely European, and holds the room longer.',
  },
  {
    id: 'theme-velvet',
    slot: 'theme',
    value: 'velvet',
    name: 'Red Velvet Auditorium',
    icon: '🎭',
    priceLabel: '$1.99',
    sku: 'np_theme_velvet',
    perk: '+15% bigger Dove, Drone & VIP SUV payouts.',
    blurb: 'Plush crimson theater drapery & warm brass.',
    truth: 'Donors tip heavier when the carpet feels expensive.',
  },

  // ---- The Pure Satire Keepsake ----
  {
    id: 'keepsake-thankyou',
    slot: 'keepsake',
    value: 'thankyou',
    name: 'Supporter Thank-You Note',
    icon: '💌',
    priceLabel: '$2.99',
    sku: 'np_keepsake_thankyou',
    perk: 'Unlocks a live 1× / 2× Game Speed toggle + official certificate & ✨ badge.',
    blurb: 'Supports Non-Prophet and grants your official Stewardship Certificate.',
    truth: 'Run a full career in half the time. The Gatekeeper will still have a comment.',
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

  /** Reload cosmetics from localStorage (used after Save Backup import without full page reload). */
  reload() {
    Object.assign(this.s, loadCosmetics());
  }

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

  get hasPaidBlessing(): boolean {
    return this.s.owned.some((id) => !FREE_IDS.includes(id));
  }

  get paidOwnedCount(): number {
    return this.s.owned.filter((id) => !FREE_IDS.includes(id)).length;
  }

  get ownsAllPaid(): boolean {
    return COSMETICS.every((c) => this.s.owned.includes(c.id));
  }

  /** Grant an individual Blessing SKU or the All-Access Bundle (used by Stripe return, Native IAP, and Preview). */
  grantBySku(sku: string, pastorName: string, paid = false, silentRestore = false): string | null {
    if (sku === 'np_bundle_all') {
      const allIds = COSMETICS.map((c) => c.id);
      const added = allIds.some((id) => !this.s.owned.includes(id));
      const wasSupporter = this.s.supporter;
      if (silentRestore && !added && wasSupporter) return null;
      this.s.owned = Array.from(new Set([...this.s.owned, ...allIds]));
      this.s.supporter = true;
      this.s.plateShown = true;
      if (this.s.halo === 'classic') this.s.halo = 'neon';
      if (!this.s.thankYouNote || !silentRestore || (paid && this.s.thankYouNote.startsWith('Preview'))) {
        this.s.thankYouNote = paid
          ? `Official All-Access Mega-Steward Receipt for ${pastorName || 'Beloved Pastor'}: Every Halo, Pitchfork, Sanctuary Theme, 1×/2× Speed, and QoL perk unlocked forever. Zero Grace, cash, or souls were sold, only earthly perks and genuine gratitude.`
          : `Preview All-Access Mega-Steward Receipt for ${pastorName || 'Beloved Pastor'}: Every Halo, Pitchfork, Sanctuary Theme, 1×/2× Speed, and QoL perk unlocked for testing!`;
      }
      if (added && !silentRestore) {
        sound.buy();
        sound.blessing();
      }
      this.save();
      return added || !silentRestore ? 'All-Access Mega-Steward Bundle' : null;
    }
    const item = COSMETICS.find((c) => c.sku === sku || c.id === sku);
    if (!item) return null;
    const alreadyOwned = this.s.owned.includes(item.id);
    if (silentRestore && alreadyOwned) return null;
    this.unlockAndEquip(item, pastorName, true, silentRestore);
    return item.name;
  }

  isEquipped(item: CosmeticItem): boolean {
    if (item.slot === 'halo') return this.s.halo === item.value;
    if (item.slot === 'fork') return this.s.fork === item.value;
    if (item.slot === 'theme') return this.s.theme === item.value;
    return this.has(item.id);
  }

  /** Unlock & equip (bypassCheckout=true when called from billing fulfillment; preserveEquipped keeps active look on restore). */
  unlockAndEquip(item: CosmeticItem, pastorName: string, bypassCheckout = false, preserveEquipped = false) {
    if (!bypassCheckout && item.checkoutUrl) {
      window.open(item.checkoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!this.s.owned.includes(item.id)) {
      this.s.owned = [...this.s.owned, item.id];
      if (!preserveEquipped) {
        sound.buy();
        sound.blessing();
      }
    }
    if (!FREE_IDS.includes(item.id)) {
      this.s.plateShown = true;
    }
    if (item.slot === 'halo' && (!preserveEquipped || this.s.halo === 'classic')) {
      this.s.halo = item.value as HaloSkin;
    } else if (item.slot === 'fork' && (!preserveEquipped || this.s.fork === 'classic')) {
      this.s.fork = item.value as ForkSkin;
    } else if (item.slot === 'theme' && (!preserveEquipped || this.s.theme === 'classic')) {
      this.s.theme = item.value as ThemeSkin;
    } else if (item.slot === 'keepsake') {
      this.s.supporter = true;
      if (!this.s.thankYouNote || !preserveEquipped) {
        this.s.thankYouNote = `Dear ${pastorName || 'Beloved Pastor'}, thank you for planting a purely symbolic seed. The Stewardship Committee hereby acknowledges that you received zero Grace, zero cash, zero souls, and one genuinely heartfelt thank-you note. May your parking lot never need restriping.`;
      }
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
    this.s.thankYouNote = `Official Preview Receipt for ${pastorName || 'Pastor'}: $0.00 charged ($0.99 in spirit). Thank you for testing Non-Prophet! Unlocked the Megachurch Neon Halo (20% slower Doves/Drones + bigger hitbox), the 1×/2× Speed toggle, and your official ✨ Blessed badge.`;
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
