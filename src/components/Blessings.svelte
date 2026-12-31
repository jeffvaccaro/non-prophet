<script lang="ts">
  import { onMount } from 'svelte';
  import { game } from '../game/state.svelte';
  import { COSMETICS, cosmetics, type CosmeticItem } from '../game/cosmetics.svelte';
  import {
    BUNDLE_PRICE,
    BUNDLE_SKU,
    getBillingMode,
    hasCheckoutForSku,
    purchaseSku,
    restorePurchases,
  } from '../game/billing';
  import { ensureNativeCatalog, nativeStore } from '../game/nativeBilling.svelte';

  const mode = getBillingMode();
  const nativeStoreLive = $derived(mode !== 'native' || nativeStore.ready);
  const priceFor = (sku: string, fallback: string) => nativeStore.prices[sku] || fallback;
  let busySku = $state<string | null>(null);
  let restoring = $state(false);
  let retryingStore = $state(false);
  let statusMsg = $state('');

  onMount(() => {
    if (mode === 'native' && !nativeStore.ready) {
      void ensureNativeCatalog(game.displayName);
    }
  });

  async function onRetryStore() {
    if (retryingStore) return;
    retryingStore = true;
    try {
      const ok = await ensureNativeCatalog(game.displayName);
      flash(ok ? '✓ Connected to store!' : 'Could not reach the store. Check your connection and try again.');
    } finally {
      retryingStore = false;
    }
  }

  const groups: { slot: CosmeticItem['slot']; title: string; sub: string }[] = [
    { slot: 'halo', title: 'Halo Styles', sub: 'Appears live above Souls Saved.' },
    { slot: 'fork', title: 'Pitchfork Skins', sub: 'Appears live above Souls Lost.' },
    { slot: 'theme', title: 'Sanctuary Accent Themes', sub: 'Restyles your pulpit and frame.' },
    { slot: 'keepsake', title: 'Stewardship Keepsake', sub: 'The honest version of the joke.' },
  ];

  function flash(msg: string) {
    statusMsg = msg;
    setTimeout(() => {
      if (statusMsg === msg) statusMsg = '';
    }, 3600);
  }

  async function onBuy(sku: string) {
    if (busySku) return;
    busySku = sku;
    try {
      const res = await purchaseSku(sku, game.displayName);
      flash(res.msg);
    } finally {
      busySku = null;
    }
  }

  async function onRestore() {
    if (restoring) return;
    restoring = true;
    try {
      const res = await restorePurchases(game.displayName);
      flash(res.msg);
    } finally {
      restoring = false;
    }
  }
</script>

<section class="blessings">
  <div class="b-banner">
    <div class="b-kicker">
      Blessings Store · {mode === 'native' ? '📱 App Store / Google Play' : mode === 'stripe' ? '💳 Live Checkout' : '✨ Free Preview Mode'}
    </div>
    <div class="b-title">Earthly Perks &amp; Cosmetics · Fair Leaderboards</div>
    <p class="b-note">
      Every Blessing unlocks a <b>permanent quality-of-life perk</b> that stays active across all lives even if you
      wear a different look, without ever selling raw Grace, cash, or souls.{#if mode === 'preview'} Free to unlock &amp; test in web preview!{/if}
    </p>
  </div>

  {#if statusMsg}
    <div class="b-status">{statusMsg}</div>
  {/if}

  <!-- All-Access Mega-Steward Bundle -->
  {#if nativeStoreLive}
    <div class="bundle-card" class:owned={cosmetics.ownsAllPaid}>
      <div class="bundle-info">
        <div class="bundle-kicker">🏆 Best Value · Save 70%</div>
        <div class="bundle-title">All-Access Mega-Steward Bundle</div>
        <div class="bundle-desc">
          Unlocks <b>every Halo, Pitchfork, Theme, 1×/2× Speed toggle, 12h/80% Offline cap, Devil Mode instant unlock</b>, and your official Stewardship Certificate, forever.
        </div>
      </div>
      {#if cosmetics.ownsAllPaid}
        <button class="b-btn" disabled>✓ Owned</button>
      {:else}
        <button class="b-btn bundle-btn" disabled={busySku !== null} onclick={() => onBuy(BUNDLE_SKU)}>
          {#if busySku === BUNDLE_SKU}
            Working…
          {:else}
            {priceFor(BUNDLE_SKU, BUNDLE_PRICE)}<br /><small>{hasCheckoutForSku(BUNDLE_SKU) ? 'All-Access' : 'Free try'}</small>
          {/if}
        </button>
      {/if}
    </div>
  {:else}
    <div class="b-status">
      ✨ Free Edition: all core styles are unlocked! Optional supporter perks open automatically when connected to the App Store / Google Play.
      <div style="margin-top:8px">
        <button type="button" class="restore-btn" disabled={retryingStore} onclick={onRetryStore}>
          {retryingStore ? 'Connecting…' : '🔄 Retry Store Connection'}
        </button>
      </div>
    </div>
  {/if}

  {#if cosmetics.s.thankYouNote}
    <div class="certificate">
      <div class="cert-head">✉️ Official Stewardship Thank-You Note</div>
      <p>{cosmetics.s.thankYouNote}</p>
      <div class="cert-sig">- The Non-Prophet Stewardship Committee (not tax-deductible)</div>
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
        {@const sku = item.sku ?? item.id}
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
          {:else if nativeStoreLive}
            <button class="b-btn buy" disabled={busySku !== null} onclick={() => onBuy(sku)}>
              {#if busySku === sku}
                …
              {:else}
                {priceFor(sku, item.priceLabel)}<br /><small>{hasCheckoutForSku(sku) ? 'Unlock' : 'Free try'}</small>
              {/if}
            </button>
          {:else}
            <button class="b-btn" disabled>Soon</button>
          {/if}
        </div>
      {/each}
    </div>
  {/each}

  {#if nativeStoreLive}
    <div class="b-foot">
      <button type="button" class="restore-btn" disabled={restoring} onclick={onRestore}>
        {restoring ? 'Checking…' : '🔄 Restore Purchases'}
      </button>
      <small>Non-consumable perks carry across all lives on your account.</small>
    </div>
  {/if}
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
  .b-status {
    padding: 7px 10px;
    border-radius: 8px;
    background: rgba(227, 179, 65, 0.14);
    border: 1px solid var(--gold-dim);
    color: var(--gold);
    font-size: 0.78rem;
  }
  .bundle-card {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 11px 12px;
    border-radius: var(--radius);
    background: linear-gradient(135deg, rgba(227, 179, 65, 0.18), rgba(45, 26, 51, 0.55));
    border: 1.5px solid var(--gold);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
  }
  .bundle-card.owned {
    opacity: 0.78;
    border-color: var(--line);
    box-shadow: none;
  }
  .bundle-kicker {
    font-size: 0.64rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .bundle-title {
    font-size: 0.98rem;
    font-weight: 700;
    margin: 2px 0 3px;
  }
  .bundle-desc {
    font-size: 0.76rem;
    color: var(--text);
    opacity: 0.9;
    line-height: 1.4;
  }
  .bundle-btn {
    background: linear-gradient(180deg, #fae094, #c98f24);
    color: #1a1206;
    border-color: #ffe8a6;
    font-weight: 700;
  }
  .bundle-btn small {
    color: #3a2705 !important;
    font-weight: 600;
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
    min-width: 76px;
    padding: 6px 8px;
    font-size: 0.76rem;
    line-height: 1.15;
  }
  .b-btn small {
    font-size: 0.65rem;
    color: var(--green);
  }
  .b-foot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding: 6px 0 4px;
  }
  .restore-btn {
    font-size: 0.74rem;
    padding: 5px 12px;
    border-radius: 8px;
  }
  .b-foot small {
    font-size: 0.68rem;
    color: var(--muted);
  }
</style>
