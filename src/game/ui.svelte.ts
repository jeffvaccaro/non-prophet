import type { Category } from './types';
import type { BoardCategory } from './leaderboard';

export type Tab = 'build' | 'spend' | 'pastor' | 'mail';
export type PastorTab = 'profile' | 'board' | 'blessings';
export type FocusTarget = 'stage' | 'pulpit' | 'board' | 'booms' | 'pastor' | 'mail';

/** Cross-component UI state: which tab/list is showing, so the scene and toasts can jump views. */
class UI {
  tab = $state<Tab>('build');
  build = $state<Category>('church');
  spend = $state<Category>('ministry');
  pastor = $state<PastorTab>('profile');
  boardCat = $state<BoardCategory>('saved');
  devilPickerOpen = $state(false);
  devilActive = $state(false);
  paused = $state(false);
  focusSeq = $state(0);
  focusTarget = $state<FocusTarget>('stage');
  stagePulse = $state(false);
  grandOpening = $state<{ tier: number; name: string; icon: string; seq: number } | null>(null);
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;
  private openingTimer: ReturnType<typeof setTimeout> | null = null;

  triggerGrandOpening(tier: number, name: string, icon: string) {
    this.grandOpening = { tier, name, icon, seq: (this.grandOpening?.seq ?? 0) + 1 };
    this.jumpTo('stage');
    if (this.openingTimer) clearTimeout(this.openingTimer);
    this.openingTimer = setTimeout(() => {
      this.grandOpening = null;
    }, 2600);
  }

  show(category: Category) {
    if (category === 'church' || category === 'generator' || category === 'staff') {
      this.tab = 'build';
      this.build = category;
    } else {
      this.tab = 'spend';
      this.spend = category;
    }
  }

  /** Jump view to the church stage/pulpit or a specific tab (used by interactive toasts & live events). */
  jumpTo(target: FocusTarget) {
    if (this.devilActive) return;
    if (target === 'board') {
      this.tab = 'pastor';
      this.pastor = 'board';
    } else if (target === 'booms') {
      this.tab = 'pastor';
      this.pastor = 'board';
      this.boardCat = 'booms';
    } else if (target === 'pastor') {
      this.tab = 'pastor';
      this.pastor = 'profile';
    } else if (target === 'mail') {
      this.tab = 'mail';
    }
    this.focusTarget = target;
    this.focusSeq++;
    if (target === 'stage' || target === 'pulpit') {
      this.stagePulse = true;
      if (this.pulseTimer) clearTimeout(this.pulseTimer);
      this.pulseTimer = setTimeout(() => {
        this.stagePulse = false;
      }, 900);
    }
  }
}

export const ui = new UI();
