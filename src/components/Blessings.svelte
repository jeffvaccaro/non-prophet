<script lang="ts">
  import { game } from '../game/state.svelte';
  import { COSMETICS, cosmetics, type CosmeticItem } from '../game/cosmetics.svelte';

  const groups: { slot: CosmeticItem['slot']; title: string; sub: string }[] = [
    { slot: 'halo', title: 'Halo Styles', sub: 'Appears live above Souls Saved.' },
    { slot: 'fork', title: 'Pitchfork Skins', sub: 'Appears live above Souls Lost.' },
    { slot: 'theme', title: 'Sanctuary Accent Themes', sub: 'Restyles your pulpit and frame.' },
    { slot: 'keepsake', title: 'Stewardship Keepsake', sub: 'The honest version of the joke.' },
  ];
</script>

<section class="blessings">
  <div class="b-banner">
    <div class="b-kicker">Blessings Store · Free Preview Mode</div>
    <div class="b-title">Earthly Perks &amp; Cosmetics — Fair Leaderboards</div>
    <p class="b-note">
      Every Blessing unlocks a <b>permanent quality-of-life perk</b> that stays active across all lives even if you
      wear a different look — without ever selling raw Grace, cash, or souls. Free to unlock &amp; test in web preview!
    </p>
  </div>

  {#if cosmetics.s.thankYouNote}
    <div class="certificate">
      <div class="cert-head">✉️ Official Stewardship Thank-You Note</div>
      <p>{cosmetics.s.thankYouNote}</p>
      <div class="cert-sig">— The Non-Prophet Stewardship Committee (not tax-deductible)</div>
    </div>
  {/if}

  {#each groups as g}
    <div class="b-group">
      <div class="b-ghead">
        <span>{g.title}</span>
        <small>{g.sub}</small>
      </div>
      {#each COSMETICS.filter((c) => c.slot === g.slot) as item (item.id)}
        {@const owned = cosmetics.has(item.id)}
        {@const eq = cosmetics.isEquipped(item)}
        <div class="b-row" class:eq>
          <span class="b-icon">{item.icon}</span>
          <div class="b-info">
            <div class="b-name">
              {item.name}
              {#if eq}<span class="b-tag">Active</span>{:else if owned}<span class="b-tag owned">Owned</span>{/if}
            </div>
            {#if item.perk}<div class="b-perk">⚡ {item.perk}</div>{/if}
            <div class="b-blurb">{item.blurb}</div>
            <div class="b-truth">{item.truth}</div>
          </div>
          {#if owned}
            {#if item.slot !== 'keepsake'}
              <button class="b-btn" disabled={eq} onclick={() => cosmetics.equip(item)}>
                {eq ? 'Equipped' : 'Equip'}
              </button>
            {/if}
          {:else}
            <button class="b-btn buy" onclick={() => cosmetics.unlockAndEquip(item, game.displayName)}>
              {item.priceLabel}<br /><small>Free try</small>
            </button>
          {/if}
        </div>
      {/each}
    </div>
  {/each}
</section>

<style>
  .blessings {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .b-banner {
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.1), var(--panel));
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    padding: 10px 12px;
  }
  .b-kicker {
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--gold);
  }
  .b-title {
    font-size: 1rem;
    font-weight: 700;
    margin: 2px 0 4px;
  }
  .b-note {
    font-size: 0.78rem;
    color: var(--muted);
    margin: 0;
    line-height: 1.45;
  }
  .certificate {
    background: #f5ebd6;
    color: #24190e;
    border: 2px double #9e7724;
    border-radius: var(--radius);
    padding: 12px 14px;
    font-size: 0.8rem;
    line-height: 1.45;
  }
  .cert-head {
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.7rem;
    color: #7c5b14;
    margin-bottom: 6px;
  }
  .certificate p {
    margin: 0 0 6px;
  }
  .cert-sig {
    font-style: italic;
    font-size: 0.72rem;
    color: #5c4627;
  }
  .b-group {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 10px 12px;
  }
  .b-ghead {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 6px;
  }
  .b-ghead span {
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .b-ghead small {
    font-size: 0.72rem;
    color: var(--muted);
  }
  .b-row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }
  .b-row.eq {
    background: rgba(227, 179, 65, 0.05);
    margin: 0 -6px;
    padding: 8px 6px;
    border-radius: 6px;
  }
  .b-icon {
    font-size: 1.35rem;
    width: 30px;
    text-align: center;
  }
  .b-name {
    font-size: 0.9rem;
    font-weight: 600;
  }
  .b-tag {
    display: inline-block;
    font-size: 0.62rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 1px 5px;
    border-radius: 4px;
    margin-left: 5px;
    background: var(--gold);
    color: #1a1206;
    vertical-align: middle;
  }
  .b-tag.owned {
    background: var(--panel-2);
    color: var(--muted);
    border: 1px solid var(--line);
  }
  .b-blurb {
    font-size: 0.76rem;
    color: var(--text);
    opacity: 0.88;
  }
  .b-perk {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--green);
    margin: 2px 0;
  }
  .b-truth {
    font-size: 0.72rem;
    color: var(--muted);
    font-style: italic;
  }
  .b-btn {
    min-width: 72px;
    padding: 6px 8px;
    font-size: 0.76rem;
    line-height: 1.15;
  }
  .b-btn small {
    font-size: 0.65rem;
    color: var(--green);
  }
</style>
