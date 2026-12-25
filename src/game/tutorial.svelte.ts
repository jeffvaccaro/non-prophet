export type StageTipKind = 'boom' | 'swooper' | 'press' | 'vip' | 'rebuke';
export type CoachStep = 'preach' | 'buy_chairs' | 'heat_intro' | null;

const TUTORIAL_KEY = 'non-prophet-tutorial-v1';

interface TutorialData {
  skipped: boolean;
  donePreach: boolean;
  doneChairs: boolean;
  doneHeat: boolean;
  doneSermon: boolean;
  doneEncore: boolean;
  seenTips: Partial<Record<StageTipKind, boolean>>;
}

function emptyData(): TutorialData {
  return {
    skipped: false,
    donePreach: false,
    doneChairs: false,
    doneHeat: false,
    doneSermon: false,
    doneEncore: false,
    seenTips: {},
  };
}

function loadData(): { data: TutorialData; existed: boolean } {
  if (typeof localStorage === 'undefined') return { data: emptyData(), existed: false };
  try {
    const raw = localStorage.getItem(TUTORIAL_KEY);
    if (!raw) return { data: emptyData(), existed: false };
    const parsed = JSON.parse(raw) as Partial<TutorialData>;
    return {
      existed: true,
      data: {
        ...emptyData(),
        ...parsed,
        seenTips: { ...(parsed.seenTips ?? {}) },
      },
    };
  } catch {
    return { data: emptyData(), existed: false };
  }
}

class TutorialController {
  private loaded = loadData();
  d = $state<TutorialData>(this.loaded.data);
  guideOpen = $state(false);
  /** Baseline tap count so Replay Tutorial works even on late-game saves. */
  preachBaseline = $state(0);
  /** Baseline buy count so Replay Tutorial works even when chairs are already owned. */
  buyBaseline = $state(0);
  private hydratedFromSave = this.loaded.existed;

  private save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(TUTORIAL_KEY, JSON.stringify(this.d));
    } catch {
      // ignore storage quota errors
    }
  }

  /** Called once on mount after save loads: avoid nagging veteran saves with Step 1/2. */
  hydrateForExistingSave(totalTaps: number, chairsOwned: number, heatUnlocked: boolean) {
    if (this.hydratedFromSave) return;
    this.hydratedFromSave = true;
    if (totalTaps >= 15) this.d.donePreach = true;
    if (chairsOwned >= 1) this.d.doneChairs = true;
    if (totalTaps >= 60 && heatUnlocked) this.d.doneHeat = true;
    this.save();
  }

  /** Called when player starts a brand-new career via Reset (keep skipped preference if chosen). */
  onFreshCareer() {
    this.preachBaseline = 0;
    this.buyBaseline = 0;
    if (this.d.skipped) return;
    this.d = emptyData();
    this.save();
  }

  skipAll() {
    this.d.skipped = true;
    this.d.donePreach = true;
    this.d.doneChairs = true;
    this.d.doneHeat = true;
    this.d.doneSermon = true;
    this.d.doneEncore = true;
    this.d.seenTips = { boom: true, swooper: true, press: true, vip: true, rebuke: true };
    this.save();
  }

  replay(currentTaps: number, currentChairs: number) {
    this.preachBaseline = currentTaps;
    this.buyBaseline = currentChairs;
    this.d = emptyData();
    this.guideOpen = false;
    this.save();
  }

  completePreach() {
    if (this.d.donePreach) return;
    this.d.donePreach = true;
    this.save();
  }

  completeChairs() {
    if (this.d.doneChairs) return;
    this.d.doneChairs = true;
    this.save();
  }

  completeHeat() {
    if (this.d.doneHeat) return;
    this.d.doneHeat = true;
    this.save();
  }

  completeSermon() {
    if (this.d.doneSermon) return;
    this.d.doneSermon = true;
    this.save();
  }

  completeEncore() {
    if (this.d.doneEncore) return;
    this.d.doneEncore = true;
    this.save();
  }

  markTipSeen(kind: StageTipKind) {
    if (this.d.seenTips[kind]) return;
    this.d.seenTips = { ...this.d.seenTips, [kind]: true };
    this.save();
  }

  shouldShowTip(kind: StageTipKind): boolean {
    return !this.d.skipped && !this.d.seenTips[kind];
  }
}

export const tutorial = new TutorialController();
