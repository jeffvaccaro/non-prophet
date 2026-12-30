<script lang="ts">
  import { onDestroy } from 'svelte';
  import { game } from '../game/state.svelte';
  import { ui, type FocusTarget } from '../game/ui.svelte';

  type Kind = 'info' | 'good' | 'bad' | 'gold' | 'unlock';
  type ToastPayload = {
    kind: Kind;
    icon: string;
    title: string;
    body: string;
    ms: number;
    action?: FocusTarget;
    autoFocus?: boolean;
  };
  type ActiveToast = ToastPayload & { id: number };

  let active = $state<ActiveToast | null>(null);
  let hovered = $state(false);
  let nextId = 0;
  let seenTotal = -1;
  let modalPending: ToastPayload[] = [];
  let queue: ToastPayload[] = [];

  // Real pause-aware countdown (freezes when hovering/holding a toast OR when the game is Paused!)
  let remainingMs = 0;
  let tickTimer: ReturnType<typeof setInterval> | null = null;
  let lastCheck = 0;

  const isHeld = $derived(hovered || ui.paused);

  function stopTicker() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function startTicker() {
    stopTicker();
    lastCheck = performance.now();
    tickTimer = setInterval(() => {
      const now = performance.now();
      const dt = now - lastCheck;
      lastCheck = now;
      if (!active) {
        stopTicker();
        return;
      }
      if (hovered || ui.paused || game.s.modal) return;
      remainingMs -= dt;
      if (remainingMs <= 0) {
        dismissCurrent();
      }
    }, 100);
  }

  onDestroy(() => {
    stopTicker();
  });

  function showNext(item: ToastPayload) {
    hovered = false;
    active = { ...item, id: nextId++ };
    remainingMs = item.ms;
    startTicker();
    if (item.autoFocus && item.action && !game.s.modal) {
      ui.jumpTo(item.action);
    }
  }

  function dismissCurrent() {
    stopTicker();
    hovered = false;
    active = null;
    if (queue.length > 0 && !game.s.modal) {
      const next = queue.shift()!;
      showNext(next);
    }
  }

  function enqueue(item: ToastPayload) {
    if (!active) {
      showNext(item);
      return;
    }
    // Queue up to 3 readable toasts so nothing gets yanked away mid-sentence.
    queue = [...queue.slice(-2), item];
  }

  function tapToast(t: ActiveToast) {
    if (t.action) ui.jumpTo(t.action);
    dismissCurrent();
  }

  function togglePauseFromToast(e: MouseEvent) {
    e.stopPropagation();
    ui.paused = !ui.paused;
  }

  function onToastKey(e: KeyboardEvent, t: ActiveToast) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tapToast(t);
    }
  }

  function actionLabel(action?: FocusTarget): string {
    if (action === 'stage') return '↑ Stage';
    if (action === 'pulpit') return '↑ Preach';
    if (action === 'board') return '→ Board';
    if (action === 'booms') return '→ Boom Board';
    if (action === 'pastor') return '→ Pastor';
    if (action === 'mail') return '→ Mail';
    return '';
  }

  const SPLIT_ICONS = new Set([
    '🔥', '🔱', '✨', '🏆', '🚗', '🚘', '🕊️', '🎙️', '✦', '📺', '✈️',
    '🚨', '🚪', '👑', '🏛️', '🧊', '🟢', '🔴', '🎸', '🤘', '😈', '👥',
  ]);
  const GOLD_ICONS = new Set(['🏆', '🚗', '🚘', '✦', '👑', '🏛️', '🤘', '📺', '✈️']);
  const GOOD_ICONS = new Set(['✨', '🕊️', '🎙️', '🧊', '🟢', '👥', '🎸']);

  /** Scale reading duration comfortably with text length (8s to 11.5s). */
  function calcReadMs(title: string, body: string, baseMs: number): number {
    const chars = title.length + body.length;
    return Math.min(11500, Math.max(baseMs, 5600 + chars * 46));
  }

  /** Turn a raw Mail line into icon / title / body. Mail stays verbose; toasts stay tidy and readable. */
  function parse(raw: string): { kind: Kind; icon: string; title: string; body: string; ms: number } {
    let t = raw.trim();
    const lead = t.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
    let icon = lead ? lead[1] : '';
    if (lead) t = t.slice(lead[0].length);

    if (/^Unlocked:/.test(t)) {
      const m = t.match(/^Unlocked:\s*(\p{Extended_Pictographic}\uFE0F?)?\s*([^.]+)\.\s*(.*)$/u);
      const title = `Unlocked · ${m?.[2] ?? t}`;
      const body = m?.[3] ?? '';
      return { kind: 'unlock', icon: m?.[1] ?? '🔓', title, body, ms: calcReadMs(title, body, 8500) };
    }
    if (/^Spiritual gift received:/.test(t)) {
      const m = t.match(/^Spiritual gift received:\s*(\p{Extended_Pictographic}\uFE0F?)?\s*([^.]+)\.\s*(.*)$/u);
      const title = m?.[2] ?? 'Spiritual gift';
      const body = m?.[3] ?? '';
      return { kind: 'gold', icon: m?.[1] ?? '✦', title, body, ms: calcReadMs(title, body, 8500) };
    }
    if (/MIRACLE!/.test(t)) {
      const body = t.replace(/^[\d,]+ SOULS!\s*/, '').replace(/MIRACLE!\s*/, '').replace(/\s*Every preach counts.*$/, '');
      const ms = t.match(/^([\d,]+) SOULS!/);
      const title = ms ? `${ms[1]} souls · a miracle` : 'Soul Boom · a miracle';
      return { kind: 'gold', icon: '✨', title, body, ms: calcReadMs(title, body, 9000) };
    }
    if (SPLIT_ICONS.has(icon)) {
      const m = t.match(/^([^.!?]+[.!?])\s*(.*)$/);
      const title = m ? m[1].replace(/\.$/, '') : t;
      const body = m ? m[2] : '';
      const kind: Kind = GOLD_ICONS.has(icon) ? 'gold' : GOOD_ICONS.has(icon) ? 'good' : 'bad';
      return { kind, icon, title, body, ms: calcReadMs(title, body, 8500) };
    }
    // Dilemma / comeback results: "Title: text"
    const d = t.match(/^([^:.!?]{3,40}):\s+(.+)$/);
    if (d) return { kind: 'info', icon: '✉️', title: d[1], body: d[2], ms: calcReadMs(d[1], d[2], 8500) };
    // Flavor / leaks
    return { kind: 'info', icon: '✉️', title: 'A note', body: t, ms: calcReadMs('A note', t, 8000) };
  }

  // New mail -> toast. Skips the backlog on load.
  $effect(() => {
    const total = game.s.mailTotal;
    const top = game.s.mail[0];
    if (seenTotal === -1) {
      seenTotal = total;
      return;
    }
    if (total > seenTotal && top && top.toast !== false) {
      const p = parse(top.text);
      if (top.kind === 'gossip' && top.from) {
        p.icon = '💬';
        p.title = top.from;
        p.kind = 'info';
      }
      const body = p.body.length > 220 ? p.body.slice(0, 217) + '…' : p.body;
      const item: ToastPayload = {
        kind: p.kind,
        icon: p.icon,
        title: p.title,
        body,
        ms: p.ms,
        action: top.action,
        autoFocus: top.autoFocus,
      };
      if (game.s.modal) modalPending = [...modalPending.slice(-2), item];
      else enqueue(item);
    }
    seenTotal = total;
  });

  // Release queued toasts once the modal closes.
  $effect(() => {
    if (!game.s.modal && modalPending.length) {
      const q = modalPending;
      modalPending = [];
      for (const item of q) enqueue(item);
    }
  });
</script>

<div class="toasts" aria-live="polite">
  {#if active}
    {@const t = active}
    {#key t.id}
      <div
        class="toast {t.kind}"
        class:actionable={Boolean(t.action)}
        class:held={isHeld}
        role="button"
        tabindex="0"
        onclick={() => tapToast(t)}
        onkeydown={(e) => onToastKey(e, t)}
        onpointerenter={() => (hovered = true)}
        onpointerleave={() => (hovered = false)}
        aria-label={t.action ? `${t.title}: jump to ${t.action}` : 'Tap to dismiss'}
      >
        <span class="icon">{t.icon}</span>
        <span class="text">
          <span class="head-row">
            <span class="title">{t.title}</span>
            <span class="toast-acts">
              {#if t.action}
                <span class="cta">{actionLabel(t.action)}</span>
              {/if}
              <button
                type="button"
                class="t-pause"
                class:on={ui.paused}
                onclick={togglePauseFromToast}
                aria-label={ui.paused ? 'Resume game' : 'Pause game to finish reading'}
                title={ui.paused ? 'Resume game' : 'Pause game while reading'}
              >
                {ui.paused ? '▶' : '⏸'}
              </button>
            </span>
          </span>
          {#if t.body}<span class="body">{t.body}</span>{/if}
        </span>
        <span class="bar" class:paused={isHeld} style:animation-duration="{t.ms}ms"></span>
      </div>
    {/key}
  {/if}
</div>

<style>
  .toasts {
    position: fixed;
    left: 50%;
    bottom: calc(14px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    width: min(440px, calc(100% - 20px));
    display: flex;
    flex-direction: column-reverse;
    gap: 6px;
    z-index: 30;
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: 24px 1fr;
    gap: 8px;
    align-items: start;
    text-align: left;
    width: 100%;
    padding: 9px 10px 11px 10px;
    border-radius: 12px;
    border: 1px solid rgba(227, 179, 65, 0.24);
    background: linear-gradient(180deg, rgba(42, 35, 29, 0.98), rgba(31, 26, 22, 0.98));
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.05);
    color: var(--text);
    cursor: pointer;
    animation: rise 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  .toast.held {
    border-color: rgba(246, 213, 122, 0.72);
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.65), 0 0 18px rgba(227, 179, 65, 0.22);
  }
  .toast:active { transform: scale(0.99); }
  .toast.actionable {
    border-color: rgba(227, 179, 65, 0.45);
  }
  .icon {
    font-size: 1.15rem;
    line-height: 1.3;
    text-align: center;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.6));
  }
  .text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .head-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .title {
    font-size: 0.78rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--gold);
    min-width: 0;
  }
  .toast-acts {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
  }
  .cta {
    flex: none;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 0.64rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: rgba(227, 179, 65, 0.2);
    border: 1px solid rgba(227, 179, 65, 0.55);
    color: #ffe9aa;
  }
  .t-pause {
    padding: 1px 6px;
    border-radius: 6px;
    font-size: 0.64rem;
    line-height: 1.35;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.06);
    color: var(--muted);
    cursor: pointer;
  }
  .t-pause:hover,
  .t-pause.on {
    border-color: var(--gold);
    background: rgba(227, 179, 65, 0.22);
    color: #ffe9a3;
  }
  .toast.bad .cta {
    background: rgba(255, 106, 61, 0.22);
    border-color: rgba(255, 130, 95, 0.65);
    color: #ffd7c9;
  }
  .body {
    font-size: 0.84rem;
    line-height: 1.42;
    color: var(--text);
    opacity: 0.94;
    font-style: italic;
  }
  .bar {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2.5px;
    width: 100%;
    background: var(--gold-dim);
    transform-origin: left;
    animation: drain linear forwards;
    opacity: 0.78;
  }
  .bar.paused {
    animation-play-state: paused;
    background: #ffe28a !important;
    opacity: 1;
  }
  .toast.good .title, .toast.good .bar { color: var(--green); background-color: var(--green); }
  .toast.good .title { background: none; }
  .toast.bad { border-color: rgba(255, 106, 61, 0.35); }
  .toast.bad .title { color: var(--heat); }
  .toast.bad .bar { background: var(--heat); }
  .toast.gold { border-color: rgba(227, 179, 65, 0.5); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), 0 0 24px rgba(227, 179, 65, 0.18); }
  .toast.gold .bar { background: var(--gold); }
  .toast.unlock .title { color: var(--purple); }
  .toast.unlock .bar { background: var(--purple); }
  @keyframes rise { from { transform: translateY(14px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
  @media (prefers-reduced-motion: reduce) {
    .toast { animation: none; }
  }
</style>
