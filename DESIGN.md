# Non-Prophet — Design

An idle/clicker game about building a church to "save souls." The Souls Saved
counter is huge and front-and-center. It does almost nothing. The money is real.
And there's a third number the player never sees.

Tone: cheeky, not mean. The satire targets the *business model* of American
televangelism, not believers. Congregation members are sympathetic — which is
what makes exploiting them feel appropriately gross.

## Thesis

The good/evil component is not a morality bar the player optimizes. It is a
**consequence that is always there whether or not they look at it.** The game
lets you play it straight as a tycoon and bask in the Souls Saved number; the
reckoning at the end tells you what you actually did.

## Core loop

1. **Preach** (tap) → +Souls Saved, a burst of collection-plate cash, +faith.
2. **Tithes** flow passively: `congregation × faith × wallet × 0.12 × multipliers`.
3. **Build** generators (Folding Chairs → Praise Band → Jumbotron → Prayer
   Hotline → Book Deal → TV Broadcast). Each has a public name and a one-line
   "truth." Benefits double at 10/25/50/100/200 owned.
4. **Spend** on one of three columns, always visible side by side:
   - **Ministry** — soup kitchen, shelter, counseling. Costs upkeep forever.
     Grows the hidden Ledger. Slight heat *reduction* (good PR, ironically).
   - **Church** — pews, lights, parking, sanctuary. The "correct" tycoon move.
     Morally inert.
   - **Pastoral** — watch, parsonage, jet, yacht. Big income multipliers
     (donors give more to a pastor who looks blessed — true, and awful).
     Big Heat. Negative Ledger.
5. **Survive** Heat. At 100 the story breaks and you must Ask Forgiveness.

## Resources

| Resource | Visible | Role |
|---|---|---|
| Souls Saved | Huge | Vanity. Small growth bonus (`1 + log10(souls) × 0.15`). Persists across prestige — souls don't un-save. |
| Collection (cash) | Yes | Real currency |
| Congregation / Capacity | Yes | Tithe base. Growth = attraction × (0.5 + faith) × soulsBonus × grace, blocked at capacity. Churn = cong × (1 − faith) × 0.003. |
| Faith (0–100) | Yes | Income and retention multiplier. Regen from items; quadratic decay (`4 × f²`) so regen has diminishing returns. Taps +1.5. |
| Wallet (0.1–1.5) | No (felt) | Avg giving capacity. Drained by Prosperity/Seed Faith sermons and hotlines; recovers 1%/s toward 1.0. |
| Heat (0–100) | Yes | Scandal pressure. Decays 0.05/s. |
| Grace | After first prestige | +25% income and growth each, permanent. |
| **The Ledger** | **Never** | Every moral choice nudges it. Only St. Peter reads it. Leaks through Mail flavor text — no numbers. |

## Time

1 game-year = 60 real seconds. Pastor starts at 30. The Reckoning comes at a
random age 75–85 (so you can't plan around it). ~45–55 minutes per life.

**Age is the one thing you can't buy back.** Prestige resets your church, not
your age.

## Sermons

Every 50 taps, or every 90 seconds idle, pick one of three (random from five):

| Sermon | Effect |
|---|---|
| Prosperity Gospel | +40s income, −wallet, −Ledger |
| Hellfire | +25 faith, +3 heat, −Ledger (tiny) |
| Love Thy Neighbor | +15 faith, −15s income, +Ledger |
| Seed Faith | +120s income, −−wallet, +12 heat, −−Ledger |
| Honest Doubt | −10 faith, +Ledger, 2 years of halved churn |

## Dilemmas

Every 3–6 game-years, a knock at the office door. Eight in the pool; no repeats
until exhausted. Three options each, roughly good / compromised / monstrous,
but not always in that order. The Hurricane, The Widow, The Sick Child, The
Letter (IRS), The Podcast, The Youth Pastor, The Developer, The Rival.

## Prestige: Ask Forgiveness

Forced at Heat 100; voluntary any time once peak congregation ≥ 50 ("get ahead
of it"). You deliver a tearful apology (random from four), the church closes,
and it reopens under a new name two weeks later. Same parking lot.

- Grace earned = `floor(sqrt(peakCongregation / 50))`, min 1.
- A loyal remnant of `12 + 10 × grace` follows you.
- Counts as a **scandal** if Heat was ≥ 60 when you apologized.
- You are *always* forgiven. You *always* come back stronger. That's the joke.

## The Reckoning

St. Peter holds two books. The Book of Souls Saved is a sticky note. The Ledger
takes both hands. The Ledger number is revealed here for the first time.

| Ending | Condition |
|---|---|
| **The Fraud** | 3+ scandals, or 2+ scandals with Ledger ≤ −400 |
| **The Real Deal** | Ledger ≥ +500 **and** lifetime cash ≥ $2M. Hardest, on purpose. |
| **The Saint** | Ledger ≥ +500, not rich |
| **The Televangelist** | Ledger ≤ −200 |
| **The Mediocrity** | Everything else. Peter checks his watch. |

Then **Be Born Again** → New Game+ with an optional toggle to make the Ledger
visible, for players who want to chase a specific ending.

## Balance notes (from bot sims, 1.5 taps/s)

| Strategy | Ending | Ledger | Lifetime $ | Peak cong |
|---|---|---|---|---|
| Tycoon (generators + church, Hellfire) | Televangelist | −516 | $1.75M | 8.6K |
| Villain (pastoral whenever heat < 70) | Fraud, 7 scandals | −1353 | $3.95M | — |
| Saint (ministry ≤ 60% of gross) | Saint | +1783 | $575K | 5.9K |

The Real Deal has not been reached by a bot. That is intended; a human who
grows big *and* funds ministry late should be able to get there.

Dev helpers: `?speed=N` time multiplier, `?reset` wipes the save, `window.np`
is the game object in the console.

## Later (not in prototype)

- "Blessings Store" styled exactly like a mobile IAP shop. Buying a Blessing
  gives you a thank-you note.
- Individual named congregants with arcs.
- Sound. A single sustained organ chord that gets more expensive-sounding as
  you buy things.
- Capacitor wrap for iOS/Android. Layout is already mobile-first.
