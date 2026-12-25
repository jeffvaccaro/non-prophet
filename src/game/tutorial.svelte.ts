export type StageTipKind = 'boom' | 'swooper' | 'press' | 'vip' | 'rebuke';
export type TourStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const TUTORIAL_KEY = 'non-prophet-tutorial-v2';

export interface TourBaselines {
  taps: number;
  chairs: number;
  outreach: number;
  sermons: number;
  staff: number;
  spend: number;
}

interface TutorialData {
  skipped: boolean;
  /** Current tour step 1..7, or 8 once graduated. */
  step: number;
  /** Whether the user dismissed the Heat header callout during Step 3. */
  heatAck: boolean;
  /** One-time 1-line tip inside Sermon choice modal & Encore reveal modal. */
  doneSermonTip: boolean;
  doneEncoreTip: boolean;
  /** One-time 1-line Devil Mode heist intro banner. */
  doneDevilIntro: boolean;
  /** One-time floating stage tips for live moments. */
  seenTips: Partial<Record<StageTipKind, boolean>>;
}

function emptyData(): TutorialData {
  return {
    skipped: false,
    step: 1,
    heatAck: false,
    doneSermonTip: false,
    doneEncoreTip: false,
    doneDevilIntro: false,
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
  /** Baselines so Replay Guided Tour works smoothly even on an existing late-game save. */
  base = $state<TourBaselines>({
    taps: 0,
    chairs: 0,
    outreach: 0,
    sermons: 0,
    staff: 0,
    spend: 0,
  });
  private hydratedFromSave = this.loaded.existed;

  private save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(TUTORIAL_KEY, JSON.stringify(this.d));
    } catch {
      // ignore storage quota errors
    }
  }

  get active(): boolean {
    return !this.d.skipped && this.d.step >= 1 && this.d.step <= 7;
  }

  /** Called once on mount after save loads: skip veteran saves straight past already-mastered steps. */
  hydrateForExistingSave(chapter: number, taps: number, chairs: number) {
    if (this.hydratedFromSave) return;
    this.hydratedFromSave = true;
    if (chapter >= 5 || taps >= 80) {
      this.d.step = 8;
      this.d.heatAck = true;
    } else if (chapter >= 4) {
      this.d.step = 6;
      this.d.heatAck = true;
    } else if (chapter >= 3) {
      this.d.step = 5;
      this.d.heatAck = true;
    } else if (chapter >= 2) {
      this.d.step = 3;
    } else if (chairs >= 1) {
      this.d.step = 3;
    } else if (taps >= 12) {
      this.d.step = 2;
    }
    this.save();
  }

  /** Called when starting a brand-new career via Reset / Welcome. */
  onFreshCareer() {
    this.base = { taps: 0, chairs: 0, outreach: 0, sermons: 0, staff: 0, spend: 0 };
    if (this.d.skipped) return;
    this.d = emptyData();
    this.save();
  }

  skipAll() {
    this.d.skipped = true;
    this.d.step = 8;
    this.d.heatAck = true;
    this.d.doneSermonTip = true;
    this.d.doneEncoreTip = true;
    this.d.doneDevilIntro = true;
    this.d.seenTips = { boom: true, swooper: true, press: true, vip: true, rebuke: true };
    this.save();
  }

  replay(baselines: TourBaselines) {
    this.base = { ...baselines };
    this.d = emptyData();
    this.guideOpen = false;
    this.save();
  }

  advanceFrom(expectedStep: TourStepId): boolean {
    if (this.d.skipped || this.d.step !== expectedStep) return false;
    this.d.step = expectedStep + 1;
    if (expectedStep >= 3) this.d.heatAck = true;
    this.save();
    return true;
  }

  ackHeat() {
    if (this.d.heatAck) return;
    this.d.heatAck = true;
    this.save();
  }

  completeSermonTip() {
    if (this.d.doneSermonTip) return;
    this.d.doneSermonTip = true;
    this.save();
  }

  completeEncoreTip() {
    if (this.d.doneEncoreTip) return;
    this.d.doneEncoreTip = true;
    this.save();
  }

  completeDevilIntro() {
    if (this.d.doneDevilIntro) return;
    this.d.doneDevilIntro = true;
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
