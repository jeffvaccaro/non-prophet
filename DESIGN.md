# Non-Prophet — Design

An idle/clicker game about building a church to "save souls." The Souls Saved
counter is huge and front-and-center. It does almost nothing. The money is real.
And there's a third number the player never sees.

Tone: cheeky, not mean. The satire targets the *business model* of American
televangelism, not believers. Congregation members are sympathetic — which is
what makes exploiting them feel appropriately gross. The pastor's gender is the
player's; the writing never assumes it.

## Thesis

The good/evil component is not a morality bar the player optimizes. It is a
**consequence that is always there whether or not they look at it.** The game
lets you play it straight as a tycoon and bask in the Souls Saved number; the
reckoning at the end tells you what you actually did.

## Screen layout (mobile-first)

1. **Header** — church name, Year N, Souls Saved with an animated **halo**,
   and (once you've lost any) Souls Lost with a **pitchfork** and the
   Temptation %. Collection, congregation, Faith and Heat bars.
2. **Sanctuary scene** — an SVG church that *grows with what you own*: strip
   mall → chapel → church → megachurch → campus. Steeple with pews, purple
   stage lights, jumbotron on the facade, broadcast tower, parking lot that
   fills with cars, soup-kitchen tent, shelter, mansion, jet flying over,
   yacht on a trailer. A bobbing congregation whose liveliness tracks Faith.
   Staff at the door. A **news van** at Heat ≥ 50; the scene shakes at 85.
   The **Adversary** leans on the fence once Temptation ≥ 10 and grows with it.
   Every preach (yours or staff's) pulses a ring from the steeple.
3. **Pulpit** — the tap button. Shows the **Soul Boom** banner when active.
4. **Tabs** — Build (Church / Outreach / Staff), Spend (Ministry / Pastoral),
   Pastor, Mail (Pastor's Inbox + Grapevine).

## Core loop

1. **Preach** (tap) → +Souls, collection-plate cash, +faith. Every 50 taps (or
   90 s idle) a **Sunday** screen offers three sermons.
2. **Tithes** flow passively: `congregation × faith × wallet × 0.12 × multipliers`.
3. **Build** generators and, once unlocked, **Staff** who preach for you.
4. **Spend** on Ministry (does good, costs forever), Church (neutral), or
   Pastoral (big multipliers, heat, upkeep, and the Adversary notices).
5. **Survive** Heat, scandals, and Temptation. Ask Forgiveness when it breaks.

## Unlocks

Everything past Folding Chairs and the Soup Kitchen is gated. Hints are shown on
locked rows. Unlock triggers: congregation milestones, souls saved, lifetime
cash raised, or owning N of a prerequisite. The Staff tab opens at 30 congregants
(Homiletics Night Class), with Associate Pastor unlocking at 50 ("You can't be
everywhere"). Renaming the church unlocks at 100.

## Staff (the "manager" layer)

| Staff | Auto-preaches/s | Unlock |
|---|---|---|
| Associate Pastor | 0.5 | 50 congregants |
| Youth Pastor | 1.5 (+draw) | 3 associates |
| Sermon Reruns | 5 | 5 jumbotrons |
| Guest Evangelists | 15 (+heat) | $200K lifetime |

A staff preach is worth 25% of a manual tap and does **not** count toward the
sermon trigger. Rates double at 10/25/50/100/200 owned like everything else.
Each owned item shows an activity bar whose cycle speeds up as you buy more.

## Resources

| Resource | Visible | Role |
|---|---|---|
| Souls Saved | Huge, halo | Vanity + small growth bonus. Persists across prestige. |
| Souls Lost | Pitchfork | Souls the Adversary claimed. Appears once > 0. |
| Temptation (0–100) | Under the pitchfork | The Adversary's foothold. Fed by pastoral toys, the pastor's cut, heat, a negative Ledger. Starved by faith, ministry, a positive Ledger. Drives **exodus** events and a trickle drain. |
| Collection | Yes | Church cash |
| Personal net worth | Pastor tab | The pastor's cut + 60% resale of toys |
| Congregation / Capacity | Yes | Tithe base |
| Faith (0–100) | Yes | Income/retention multiplier; quadratic decay. Below 30, souls **backslide**. |
| Wallet | Felt | Avg giving capacity; drained by grift sermons/hotlines |
| Heat (0–100) | Yes | Scandal pressure |
| Grace | After prestige | +25% income and growth each |
| **The Ledger** | **Never** | Only St. Peter reads it. Leaks via Mail flavor, no numbers. |

## Time

1 year = 60 real seconds. The game never states an age; the Reckoning comes in
year 50–65. ~50–65 minutes per life. Prestige resets the church, not the clock.

## Oratory (the preaching skill)

A 0–100 skill (starting at 30) shown as a third header bar. Practice raises it
with diminishing returns near 100 (`× max(0.2, 1 − oratory/115)`): +0.025 per
manual preach, +1.3 per fine Sunday, +2.2 for a flop (flops teach the most), and
+0.6 for a hit. Six training tiers in the Staff tab (Homiletics Night Class,
Airport Hotel Seminar, Speech Coach, Storytelling Workshop, Teleprompter, Sermon
Writing Room) each raise it up to a **soft ceiling** (50% → 96%) — only actually
preaching carries you to 100%. Meanwhile, Oratory **rusts proportionally** to
how high it is (`(oratory − 15)/85 × 0.015/s`, up to 3× faster when Staff do the
preaching), and a scandalous collapse (`heat ≥ 60`) knocks −8 off your fastball.

- Every Sunday rolls `0.24 + 0.50 × oratory/100 + buzz×0.045 + mood(tone) ± 0.30`:
  **flop** (< 0.25), **fine**, or **hit** (> 0.75). Even a master preacher can
  still miss the room; misreading mood (e.g., The Show at high Heat, or The Ask
  when wallets are empty) carries real risk. Flops halve the upside, cost 2% of
  the congregation and 4 faith. Hits give 1.5× upside, +3% congregation, and a
  soul burst. Costs never shrink.
- Word of mouth: growth × `0.6 + 0.8 × oratory/100`; below 30 oratory the
  congregation bleeds people regardless of faith ("people are quietly leaving
  because of the preaching").
- Tiers: Reads from the slides → Finding a voice → Holds the room → A real
  preacher → Silver tongue → Dangerous.

## The Grapevine (Mail)

The Mail tab opens with the **Pastor's Inbox** — periodic non-blocking letters,
emails, and reviews (14 templates) with 2 quick inline reply choices (e.g.,
quietly help a family vs. send a seed-faith booklet, take a bad review's notes
for Oratory vs. flood 5-star reviews). The Mail tab badge tracks unanswered
inbox letters. Below it sit "What they're saying" (oratory tier, last Sunday,
room mood) and the filterable Grapevine feed.

## Sunday as a gamble

The sermon cards show only tone, title and scripture — no stat hints. The one
soft read is a single italic line from the grapevine above the cards ("The room
is electric." / "Half the back row is on their phones already." / "Someone in a
very good suit is standing at the back."). After you choose, the room goes quiet
for a beat and a stamp drops on the card: ✨ **halo** (hit), a plain seal
(fine), or 🔱 **pitchfork** (flop). The scene below glows or empties for a few
seconds.

The roll: `0.24 + 0.50 × oratory/100 + buzz×0.045 + mood(tone) ± 0.30`.
- **Buzz** (−3..+3) is a rolling memory of recent Sundays: hits +1, flops −1,
  fine decays it. At +3 the room is electric (growth +18%, revival chance ×3);
  at −3 it's a rough patch (churn ×1.4). The gossip feed is its readout.
- **Mood**: low faith favours Fire & Brimstone and From the Heart; heat punishes
  The Show; Temptation rewards The Ask (that's the trap).
- **The Adversary's whammy**: at Temptation ≥ 30 a hit can be *stolen* — the
  halo stamps, then he slides in: −3% souls, +4 Temptation, and the ushers
  report a man in a very good suit leaving early.
- **Off the cuff**: ~5% of Sundays (10% at oratory ≥ 60) a face-down fourth card
  appears. Random tone, ±0.4 variance, +0.1 for veterans, −0.06 for rookies.

## Sermons (Sunday screen)

48 sermons in five tones (including situational ones tied to your jet, TV,
podcast, parking lot, heat, or low faith), three offered each Sunday with no two
of the same tone and an 18-card anti-repeat memory so you don't see back-to-back
repeats. ~45% of Sundays are a **Special Occasion** (Easter, Christmas Eve,
Rainy Sunday, Big Donor in Row One, Bring-a-Friend, Livestream Special, Reporter
in Row Four, Revival Night, Youth Takeover, Three-Day Weekend) with distinct
mood biases and outcome multipliers. Preaching the same tone three Sundays in a
row incurs tone fatigue (−0.10 roll) with a tell from the crowd. Outcomes are
jittered ±35% and the result shows a random "room reaction."

- **The Ask** (grift): Prosperity, Seed Faith, First Fruits, The Vow, The Enemy Is Among Us
- **Fire & Brimstone**: Hellfire, The End Is Near, They Hate Us, Purity
- **The Show**: Expect a Miracle, A Testimony, The Vision, Altar Call
- **From the Heart**: Love Thy Neighbor, Sit With Them, Honest Doubt, Seventy Times Seven, The Widow's Mite, Rest, The Camel and the Needle
- **Wildcard**: The One About the Boat, Hand It Off, The Election Sermon

## Dilemmas

Every 3–6 years (2–4.2 after year 20), a knock at the office door; three
options each. Twenty-one, including the cheeky set (The Parking Lot Prophet,
The Lottery, The App, Naming Rights, The Dog, The Baptistry) and four late-life
ones (The Network, The Candidate, The Appointment, Succession). The originals: The
Hurricane, The Widow, The Sick Child, The Letter (IRS), The Podcast, The Youth
Pastor, The Developer, The Rival, The Deacon's Daughter, The Opportunity (a
real gamble — 40% to triple, else gone), The Visitor (a man in a very good
suit with a pen; raises Temptation).

## Random events

Every 1.5–4 years, one fires. Pick, timing and magnitudes are all randomized;
no repeats within the last six. Eligibility depends on what you own and where
your numbers are.

- **Scandals (13)** cost cash, souls, faith, heat. Odds rise with Heat and
  pastoral holdings, fall with a good Ledger. Examples: the leaked expense
  report (needs the jet), the associate pastor and the offering plate, hotline
  call logs, the tax assessor's helicopter, class action, the treasurer in Belize.
- **Blessings (12)** bring cash, souls, members, heat relief. Odds rise with
  the Ledger. Examples: a bequest, the shelter's first graduate returns, the
  clinic caught it early, the five-year chip, a profile in the Sunday paper.
- **Exodus (6)** — the Adversary's moves, only when Temptation ≥ 20. Your
  flock walks and you know where: the casino across the highway, the bigger
  church with better teeth, Brother Sky's barn, the yoga "gathering," episode
  12 of the podcast, or just… nobody announces it. Souls lost scale with
  Temptation.

## Soul Booms

Rare, random (~8%/year) **or** triggered the first time you cross 1K / 10K /
100K / 1M / 10M / 100M souls. Each is announced by a **Miracle** (the weeping
statue, the woman out of the wheelchair, the face in the drywall, lightning
spares the cross, every clock stops at 3:16…). For 20 seconds manual preaches
pay **8×** and staff 2×; the scene glows, the halo spins, the button pulses, and
a live tap counter tracks your **Personal Best** (persisted across lives on the
Pastor tab). Sermons and events hold off during a boom so you can tap.

## Live pulpit traps & passing scene events

- **Hot Mic (5 s):** Pulpit flashes red (*"DON'T TALK!"*). Tapping leaks on air
  (+4 Heat, −2 Faith, −3 Ledger); staying hands-off avoids the incident. Sustained
  superhuman clicking (≥14 taps/s) triggers traps sooner to disrupt auto-clickers.
- **Moment of Silence (5 s):** Pulpit dims indigo (*"Hold still"*). Holding off
  awards +8 Faith, +5 Ledger, and Oratory; tapping interrupts it (−5 Faith, −4 Ledger).
- **Passing scene events** (alongside the fast random-path **Golden Carrier
  Dove** and **Elite Broadcast Drone** swoopers, with 5 flight trajectories and
  small-to-jackpot cash variance): **Modern Blacked-Out VIP SUV** (tap for
  donor/whale cash + members), **Ambush Reporter** at Heat ≥ 25 (tap to say "No
  comment" before they get the shot, or take +8 Heat), and **Smoky Envelope** at
  Temptation ≥ 15 (bait — tap for big cash +10 Temptation / −18 Ledger, or let it
  pass to resist).

## Earned Church Building Tiers

Moving up from **Strip-Mall Storefront → Neighborhood Chapel → Brick Community
Church → The Megachurch → Global Campus** is an explicit milestone in **Build →
Church** requiring minimum Congregation, Oratory (or Folding Chairs), and a
construction cost. Each tier enforces a fire-code seating cap (`120 → 480 →
1,800 → 8,000 → unlimited`), unlocks higher-tier Church items, boosts draw, and
upgrades the Sanctuary artwork and pipe organ richness.

## Early Lose Conditions

Four thematic failure paths end a life early (with live red countdown banners
below Preach and a 5-chord Requiem funeral march; unlocked Spiritual Gifts still
carry into the next life):

- **The Indictment (3 Strikes):** Hitting Heat 100 a third time triggers
  federal indictment instead of another apology tour.
- **The Padlock (Foreclosure):** `$0` cash with negative net income for 45 s.
- **Hostile Takeover:** 100% Temptation for 30 s without rebuking the Adversary.
- **The Closed Sign (Empty Room):** After Year 2 (peak ≥ 20), 0% Faith and ≤ 2
  members for 30 s.

## The Pastor tab

A picture of the pastor's residence that upgrades with personal net worth
(studio over the laundromat → starter home → colonial → gated estate → the
Compound → undisclosed location). Net worth, possessions, and **The Pastor's
Cut** — a slider (0–50%) routing net income to a "housing allowance." It is the
quietest sin in the game: slow heat, slow ledger, steady Temptation. Also the
church-rename box (unlocks at 100 congregants) and the **Hall of Pastors**:
your past lives, their endings, what they saved, lost, and kept.

## The real count

Souls Saved is what the pastor claims. Underneath it the game keeps two honest
integers: **lives actually changed** (ministry items per second, good dilemma
choices, a few sermons) and **people actually harmed** (hotlines per second,
grift sermons as a slice of the room, bad dilemma choices). They live on the
Pastor tab ("These numbers do not appear on the Jumbotron"), in the Hall of
Pastors, and St. Peter reads them twice at the Reckoning.

## Prestige: Ask Forgiveness

Forced at Heat 100; voluntary once peak congregation ≥ 50. Tearful apology,
new name, loyal remnant of `12 + 10 × grace`. Counts as a scandal if Heat ≥ 60
at the time. Always forgiven. Always come back stronger.

- **Grace earned** = `max(1, floor(log2(max(1, peak / 25)) × 1.4 + log10(1 + souls) × 0.6) − graceEarned)` (a high-water mark so repeat prestiges at the same scale don't farm infinite Grace). Total Grace earned this life powers the `+25%` income & growth multiplier and remnant; unspent Grace is spent on permanent Spiritual Gifts without reducing the multiplier.
- **The Comeback**: after the apology you pick the sequel — *The Humble Return*
  (+Ledger, +faith), *The Rebrand* (+members, +souls), *The Comeback Tour*
  (+cash, +heat, the Adversary notices).
- **Spiritual Gifts**: a Grace shop on the Pastor tab. Permanent; they follow
  you to every church *and every life*. Neutral: Golden Tongue, Faithful
  Remnant, Seed Money, Second Collection. Good: True Calling (ministry upkeep
  −25%), Examined Conscience (a compass showing which way the Ledger is moving,
  never how far), Shepherd's Shadow (Temptation gains halved). Evil: Teflon
  Anointing (heat fades 2×), Thick Skin, Name It and Claim It (×1.5 income,
  Ledger bleeds forever), Friends in Low Places.

## Notifications

Ambient Mail posts (unlocks, miracles, aging notes, ambient leaks, and Sunday
gossip queued until the reveal closes) surface as transient toasts, while
modal-driven results (news events, dilemmas, apologies) log quietly to Mail
without duplicating the popup on screen. The Mail tab carries an unread badge,
and the passing Collection Plate announces itself. Native push for mobile is a
Capacitor-phase item.

## The Reckoning

| Ending | Condition |
|---|---|
| **The Fraud** | 3+ scandals, or 2+ with Ledger ≤ −400 |
| **The Real Deal** | Ledger ≥ +2,000, lifetime cash ≥ $50M, and you didn't skim (net worth < $500K) |
| **The Saint** | Ledger ≥ +500, didn't skim (and didn't hit The Real Deal's megachurch bar) |
| **The Televangelist** | Ledger ≤ −200, **or** personal net worth ≥ $500K regardless of Ledger |
| **The Mediocrity** | Everything else |

Then **Be Born Again** → New Game+ with an optional visible Ledger.

## Who is this for

- **Non-religious players** get the satire straight: the grift column, the
  truth lines, the reckoning.
- **Religious players** get the same game read differently: the sincere
  sermons work, ministry is the strongest long-term play against the
  Adversary, and the Saint / Real Deal endings reward exactly what a good
  church does. The target is the hustle, never the faith.
- **Across genders**: player picks a title (Pastor, Reverend, Bishop, Prophet,
  Apostle, Mother, Brother, Sister, Dr.); the writing is pronoun-neutral; the
  dilemmas feature women as agents (Mrs. Alvarez, Ruth, the nurse, the
  reporter) not just victims; The Deacon's Daughter is about the pulpit itself.

## Proposals (not built — green-light individually)

- **The Other Side** (late-game mode): after The Fraud, you're offered the
  pitchfork. Play the rival — a cult or a shinier church across the highway —
  and the exodus events become *your* moves against an AI pastor. Same
  engine, inverted ledger.
- **Shared leaderboard**: needs a backend. Smallest viable: Supabase/Cloudflare
  Worker with one table (name, church, ending, souls, lost, kept, timestamp),
  anonymous device id, weekly boards for Most Saved / Most Lost / Most Kept /
  Real Deals. The local Hall of Pastors already captures the row shape.
- **Monetization** (free to play, then $1 after a few years):
  - *The honest version of the joke*: play free through year ~10 of the first
    life; then "The Collection Plate" comes around once — a single $0.99
    unlock for the rest of the game, forever. Framed exactly like the
    prosperity gospel ("plant a seed of $0.99"). One-time; no energy, no
    timers.
  - *Optional cosmetics with a wink*: **Blessings Store** ($0.99–$2.99):
    premium church names, a steeple skin, a different halo, a gold pitchfork.
    Buying a "Blessing" also gives you… a thank-you note.
  - *What not to do*: never sell Grace, souls, or cash. The game's whole point
    is that buying your way to heaven doesn't work; the store must not
    contradict the thesis.
  - Extension IAP if the game has legs: new content packs (a dilemma pack, a
    new building tier, The Other Side mode) at $1.99 each.

Dev helpers: `?speed=N` time multiplier, `window.np` is the game object in the
console. There is deliberately no URL reset; the footer button (with confirm) is
the only way to erase a save.
