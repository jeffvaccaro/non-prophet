import type { Category } from './types';

export type Tab = 'build' | 'spend' | 'pastor' | 'mail';
export type PastorTab = 'profile' | 'board' | 'blessings';

/** Cross-component UI state: which tab/list is showing, so the scene can deep-link into the shop. */
class UI {
  tab = $state<Tab>('build');
  build = $state<Category>('church');
  spend = $state<Category>('ministry');
  pastor = $state<PastorTab>('profile');
  devilPickerOpen = $state(false);
  devilActive = $state(false);

  show(category: Category) {
    if (category === 'church' || category === 'generator' || category === 'staff') {
      this.tab = 'build';
      this.build = category;
    } else {
      this.tab = 'spend';
      this.spend = category;
    }
  }
}

export const ui = new UI();
