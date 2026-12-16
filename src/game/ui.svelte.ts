import type { Category } from './types';

export type Tab = 'build' | 'spend' | 'pastor' | 'mail';

/** Cross-component UI state: which tab/list is showing, so the scene can deep-link into the shop. */
class UI {
  tab = $state<Tab>('build');
  build = $state<Category>('church');
  spend = $state<Category>('ministry');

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
