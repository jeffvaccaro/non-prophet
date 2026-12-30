import type { Dilemma, StoryArcId, StoryArcProgress, StoryTone } from './types';

export interface StoryArcMeta {
  id: StoryArcId;
  icon: string;
  /** In-world kicker label shown on the card header (no meta "Story Arc" jargon). */
  kicker: string;
  name: string;
  character: string;
}

export const STORY_ARCS: Record<StoryArcId, StoryArcMeta> = {
  reporter: {
    id: 'reporter',
    icon: '📰',
    kicker: 'Developing Story',
    name: 'The Beat Reporter',
    character: 'Maya Lin · County Chronicle',
  },
  rival: {
    id: 'rival',
    icon: '🏟️',
    kicker: 'Highway 9 Rivalry',
    name: 'Rival Across the Highway',
    character: 'Pastor Vance · Apex Life Center',
  },
  accountant: {
    id: 'accountant',
    icon: '💼',
    kicker: 'Back Office File',
    name: 'The Whistleblower Accountant',
    character: 'Arthur Pendelton, CPA',
  },
};

/** Dynamic 1-line "Previously..." callback tailored to how the player handled earlier parts. */
export function arcRecapLine(arcId: StoryArcId, part: 1 | 2 | 3, prog?: StoryArcProgress): string | null {
  if (part === 1 || !prog || prog.path.length === 0) return null;
  const p1: StoryTone | undefined = prog.path[0];
  const p2: StoryTone | undefined = prog.path[1];

  if (arcId === 'reporter') {
    if (part === 2) {
      if (p1 === 'honest') return 'Previously: You opened your books to Maya Lin. She actually respected it, so she came back with tougher questions.';
      if (p1 === 'spin') return 'Previously: You handed Maya Lin a glossy PR tote bag. She noticed the tote bag cost more than the coffee budget.';
      return 'Previously: You escorted Maya Lin out of the lobby. That pretty much guaranteed she would return with a bigger lens.';
    }
    if (p2 === 'honest') return 'Previously: You let Maya Lin tour the outreach wing unscripted. Her editor wants a Sunday front-page feature.';
    if (p2 === 'spin') return 'Previously: You traded Maya a glossy sit-down to dodge the audit angle. Someone in accounting slipped her a spreadsheet anyway.';
    return 'Previously: You leaned on Maya\'s editor to kill the story. She spent six months checking every receipt you ever signed.';
  }

  if (arcId === 'rival') {
    if (part === 2) {
      if (p1 === 'honest') return 'Previously: You brought Pastor Vance a fruit basket. He regifted the pears and ordered a taller fog machine.';
      if (p1 === 'spin') return 'Previously: You put a billboard outside Vance\'s driveway. He answered with a blimp and a t-shirt cannon.';
      return 'Previously: Four guys named Josh flyered Vance\'s parking lot. Vance took it personally.';
    }
    if (p2 === 'honest') return 'Previously: You skipped Vance\'s stunt for a quiet rent-relief Sunday. Half his choir still talks about it.';
    if (p2 === 'spin') return 'Previously: You went toe-to-toe in the Highway 9 Revival Showdown. Both roofs rattled, and his gave out first.';
    return 'Previously: You leaked Vance\'s unpaid sound-board invoice. Now Karma and a faulty sprinkler just finished the job.';
  }

  // accountant
  if (part === 2) {
    if (p1 === 'honest') return 'Previously: You thanked Arthur and refunded the weird expenses. Now he is checking the older binders too.';
    if (p1 === 'spin') return 'Previously: You reclassified the expenses as "Executive Retreat Equipment." Arthur did not smile back.';
    return 'Previously: You reminded Arthur about his NDA. He went out and bought a very quiet thumb drive.';
  }
  if (p2 === 'honest') return 'Previously: You opened an independent audit with Arthur. He spent years getting every column straight before retiring.';
  if (p2 === 'spin') return 'Previously: You promoted Arthur to Senior VP of Stewardship. He kept the corner office and kept a second set of notes.';
  return 'Previously: You revoked Arthur\'s keycard and shredded the spare binders. Turns out accountants always keep a copy off-site.';
}

/**
 * 9 connected Story Arc dilemmas (3 arcs × 3 parts).
 * Short, punchy, deadpan, zero em dashes.
 */
export const STORY_ARC_DILEMMAS: Dilemma[] = [
  // ---- ARC 1: THE BEAT REPORTER (Maya Lin) ----
  {
    id: 'arc_reporter_1',
    arcId: 'reporter',
    arcPart: 1,
    minYear: 6,
    title: 'Maya Lin Brings a Notepad',
    text: 'Maya Lin from the County Chronicle sits in row nine with a spiral notebook. After service she asks for a quick profile on how a strip-mall room is filling up so fast.',
    options: [
      {
        label: 'Open the books and walk her through everything',
        result: 'She prints a warm local profile with zero snark. People who never visit churches read it twice.',
        storyTone: 'honest',
        delta: { heat: -8, ledger: 12, faith: 8, lives: 18 },
      },
      {
        label: 'Hand her the glossy PR packet and a free tote bag',
        result: 'The photo looks great on page four. Her caption mentions the tote bag is "surprisingly heavy canvas."',
        storyTone: 'spin',
        delta: { cashSeconds: 25, congregation: 12, heat: 6, ledger: -5 },
      },
      {
        label: 'Escort her out before she counts the folding chairs',
        result: 'She leaves politely without arguing. She writes down your license plate on the way to her Honda.',
        storyTone: 'bold',
        delta: { heat: -4, faith: -5, temptation: 5, ledger: -10 },
      },
    ],
  },
  {
    id: 'arc_reporter_2',
    arcId: 'reporter',
    arcPart: 2,
    minYear: 16,
    title: 'Maya Lin Checks the Parking Lot',
    text: 'Maya Lin is back outside with a telephoto lens, comparing your tax-exempt filings against the local food pantry budget. She emails three polite, razor-sharp questions.',
    options: [
      {
        label: 'Invite her inside the outreach wing with zero handlers',
        result: 'She spends two hours talking to Mrs. Alvarez and leaves with actual respect. Your critics go quiet for a year.',
        storyTone: 'honest',
        delta: { cashSeconds: -22, heat: -12, ledger: 18, lives: 45 },
      },
      {
        label: 'Offer an exclusive Sunday sit-down if she drops the budget angle',
        result: 'She takes the interview and asks about the budget anyway. Still, the Sunday clips go viral and the plate overflows.',
        storyTone: 'spin',
        delta: { cashSeconds: 42, congregation: 20, heat: 9, ledger: -10 },
      },
      {
        label: 'Call her editor and threaten to pull local ad buys',
        result: 'The column gets spiked on Friday. Maya quits the Chronicle on Monday to launch an independent newsletter about you.',
        storyTone: 'bold',
        delta: { heat: -9, temptation: 12, ledger: -20, harmed: 18 },
      },
    ],
  },
  {
    id: 'arc_reporter_3',
    arcId: 'reporter',
    arcPart: 3,
    minYear: 27,
    title: 'The Sunday Front-Page Feature',
    text: 'Maya Lin\'s investigative series goes to print at midnight. She calls one last time to ask if you have an on-the-record statement before the presses roll.',
    options: [
      {
        label: 'Publish your entire financial ledger online and own every line',
        result: 'Maya rewrites the headline at 11:30 PM. Even cynics admit nobody in this business has ever done that.',
        storyTone: 'honest',
        arcOutcome: 'Published the entire ledger online for reporter Maya Lin.',
        delta: { cashSeconds: -28, heat: -22, ledger: 30, lives: 95, faith: 10 },
      },
      {
        label: 'Air a "Persecuted Ministry" fundraising special before dawn',
        result: 'Phones ring off the hook by 7 AM. Maya\'s story wins a regional award, and your coffers hit a monthly record.',
        storyTone: 'spin',
        arcOutcome: 'Turned Maya Lin\'s front-page expose into a record fundraiser.',
        delta: { cashSeconds: 100, congregation: 38, heat: 20, ledger: -22, harmed: 28 },
      },
      {
        label: 'Buy the local newspaper through a quiet holding LLC',
        result: 'The Sunday edition runs a lovely four-page spread on local hydrangeas instead. Nobody is fooled, except the algorithms.',
        storyTone: 'bold',
        arcOutcome: 'Bought the local newspaper through an LLC to kill Maya Lin\'s expose.',
        delta: { cashPct: -0.16, heat: -24, temptation: 16, ledger: -32, harmed: 42 },
      },
    ],
  },

  // ---- ARC 2: RIVAL ACROSS THE HIGHWAY (Pastor Vance) ----
  {
    id: 'arc_rival_1',
    arcId: 'rival',
    arcPart: 1,
    minYear: 10,
    title: 'Pastor Vance Opens Across the Exit',
    text: 'Pastor Vance just leased the old bowling alley across Highway 9 as "Apex Life Center." His 40-foot LED sign promises free espresso and 38-minute services.',
    options: [
      {
        label: 'Bring him a fruit basket and pitch a joint neighborhood food drive',
        result: 'Vance looks baffled, poses for one awkward selfie, and ends up donating 400 cans of soup.',
        storyTone: 'honest',
        delta: { cashSeconds: -14, heat: -5, ledger: 14, lives: 28, faith: 6 },
      },
      {
        label: 'Rent a bigger billboard right outside his parking lot exit',
        result: 'Your sign reads "REAL COFFEE, NO BOWLING ALLEY CARPET." Twenty families take the left turn into your lot.',
        storyTone: 'spin',
        delta: { cashSeconds: -18, congregation: 24, heat: 7, ledger: -6 },
      },
      {
        label: 'Send four guys named Josh to flyer his lot during worship',
        result: 'The Joshes move like ghosts in matching hoodies. Vance loses thirty regulars before noon.',
        storyTone: 'bold',
        delta: { congregation: 32, heat: 10, temptation: 8, ledger: -14 },
      },
    ],
  },
  {
    id: 'arc_rival_2',
    arcId: 'rival',
    arcPart: 2,
    minYear: 20,
    title: 'The Highway 9 Revival Showdown',
    text: 'Vance schedules a live Sunday "Miracle-Off" at your exact service hour, complete with a t-shirt cannon and twin fog machines. Your staff asks how hard you want to swing back.',
    options: [
      {
        label: 'Skip the stunt and dedicate Sunday to quiet neighborhood rent relief',
        result: 'No cannons, no fog, just twelve families keeping their apartments this month. Word spreads slower, and sticks forever.',
        storyTone: 'honest',
        delta: { cashSeconds: -26, heat: -9, ledger: 22, lives: 70, faith: 10 },
      },
      {
        label: 'Crank the lights, double the choir, and launch a live Soul Boom!',
        result: 'The bass shakes the strip mall glass and the crowd erupts! You steal the whole zip code for the next 12 seconds.',
        storyTone: 'spin',
        delta: { cashSeconds: -24, congregation: 42, faith: 14, heat: 10, ledger: -4, miniBoomSecs: 12 },
      },
      {
        label: 'Leak Vance\'s unpaid sound-board invoice to the neighborhood blog',
        result: 'His audio crew unplugs mid-chorus on live stream. Cruel, petty, and weirdly effective.',
        storyTone: 'bold',
        delta: { congregation: 36, heat: 14, temptation: 12, ledger: -20, harmed: 22 },
      },
    ],
  },
  {
    id: 'arc_rival_3',
    arcId: 'rival',
    arcPart: 3,
    minYear: 31,
    title: 'Vance\'s Roof Caves In',
    text: 'Apex Life Center\'s fog machines tripped the fire sprinklers on Saturday night and flooded Vance\'s entire auditorium. Three hundred drenched people have nowhere to gather tomorrow.',
    options: [
      {
        label: 'Open your sanctuary for free and hand Pastor Vance the microphone',
        result: 'Vance actually chokes up on stage. Both choirs sing together, and Highway 9 calls a permanent truce.',
        storyTone: 'honest',
        arcOutcome: 'Sheltered rival Pastor Vance\'s flooded flock and handed him the mic.',
        delta: { heat: -14, ledger: 32, lives: 115, congregation: 28, faith: 12 },
      },
      {
        label: 'Host his crowd, pass your plate twice, and keep the visitor cards',
        result: 'Very gracious, very lucrative. Half his regulars sign up for your text alerts before the carpet dries.',
        storyTone: 'spin',
        arcOutcome: 'Hosted rival Pastor Vance\'s flooded crowd and kept their mailing list.',
        delta: { cashSeconds: 110, congregation: 55, heat: 14, ledger: -16 },
      },
      {
        label: 'Buy his flooded bowling alley for pennies as VIP valet parking',
        result: 'You pave right over lane twelve. Your Escalades have never parked closer to the side entrance.',
        storyTone: 'bold',
        arcOutcome: 'Bought rival Pastor Vance\'s flooded church and turned it into VIP parking.',
        delta: { cashPct: -0.14, congregation: 80, heat: 18, temptation: 15, ledger: -28, harmed: 35 },
      },
    ],
  },

  // ---- ARC 3: THE WHISTLEBLOWER ACCOUNTANT (Arthur Pendelton) ----
  {
    id: 'arc_accountant_1',
    arcId: 'accountant',
    arcPart: 1,
    minYear: 12,
    title: 'Arthur Finds a Weird Column',
    text: 'Your quiet new bookkeeper, Arthur Pendelton, knocks with a manila folder. He circled three charges labeled "Prophetic Travel" and "Pastoral Acoustics" in crisp red ink.',
    options: [
      {
        label: 'Thank Arthur, refund the expenses, and set strict receipt rules',
        result: 'Arthur blinks in genuine relief and color-codes a new binder. Your books are boring again, which is the best kind.',
        storyTone: 'honest',
        delta: { cashSeconds: -22, heat: -10, ledger: 16, lives: 22 },
      },
      {
        label: 'Reclassify them as "Executive Retreat Equipment" and smile warmly',
        result: 'Arthur writes it down word-for-word in tiny cursive. He also underlines your initials twice.',
        storyTone: 'spin',
        delta: { cashSeconds: 24, heat: 8, ledger: -10, temptation: 6 },
      },
      {
        label: 'Remind Arthur that confidentiality clauses work both ways',
        result: 'He nods slowly and closes the folder. That afternoon he buys a fresh pack of yellow legal pads.',
        storyTone: 'bold',
        delta: { heat: -4, temptation: 12, ledger: -18, harmed: 15 },
      },
    ],
  },
  {
    id: 'arc_accountant_2',
    arcId: 'accountant',
    arcPart: 2,
    minYear: 23,
    title: 'Arthur Stays Past 9 PM',
    text: 'Your IT volunteer flags a late-night print job: Arthur printed three years of ledgers and drafted an anonymous letter to the state charity board. He hasn\'t mailed it yet.',
    options: [
      {
        label: 'Sit down with Arthur, hire an outside auditor, and fix every line',
        result: 'It stings the checking account today, but Arthur tears up the draft and stays loyal for the rest of your career.',
        storyTone: 'honest',
        delta: { cashPct: -0.09, heat: -16, ledger: 26, lives: 55 },
      },
      {
        label: 'Promote Arthur to Senior VP of Stewardship with a corner office',
        result: 'He takes the title and the parking spot, though he keeps a locked fireproof box under his desk.',
        storyTone: 'spin',
        delta: { cashSeconds: -32, heat: -8, temptation: 10, ledger: -18 },
      },
      {
        label: 'Revoke his keycard tonight and shred the spare binders',
        result: 'Security boxes up his succulent plant by 7 AM. You sleep great until you remember cloud backups exist.',
        storyTone: 'bold',
        delta: { heat: -12, temptation: 18, ledger: -26, harmed: 30 },
      },
    ],
  },
  {
    id: 'arc_accountant_3',
    arcId: 'accountant',
    arcPart: 3,
    minYear: 35,
    title: 'Arthur\'s Sealed Envelope',
    text: 'On the eve of his retirement, Arthur leaves a thick sealed audit report on your lectern addressed to the elders. His sticky note reads: "Your call whether to read it aloud."',
    options: [
      {
        label: 'Read Arthur\'s full report from the pulpit and publish audits yearly',
        result: 'The room goes dead silent, then erupts in applause. Arthur wipes his glasses from the back pew.',
        storyTone: 'honest',
        arcOutcome: 'Read whistleblower Arthur\'s full audit aloud from the pulpit.',
        delta: { heat: -22, ledger: 35, lives: 125, faith: 12 },
      },
      {
        label: 'Read the cheerful cover page, skip the footnotes, and give him a plaque',
        result: 'Arthur accepts the brass plaque with a deadpan nod. Nobody asks what happened to pages four through nineteen.',
        storyTone: 'spin',
        arcOutcome: 'Gave whistleblower Arthur a brass plaque and skipped the audit footnotes.',
        delta: { cashSeconds: 85, heat: 10, ledger: -15 },
      },
      {
        label: 'File the envelope in the incinerator and hire your cousin for finance',
        result: 'Your cousin "doesn\'t believe in spreadsheets" and immediately approves a bigger fog budget.',
        storyTone: 'bold',
        arcOutcome: 'Incinerated accountant Arthur\'s audit and hired a cousin to run the books.',
        delta: { cashSeconds: 135, heat: 20, temptation: 20, ledger: -34, harmed: 45 },
      },
    ],
  },
];
