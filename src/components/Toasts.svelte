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
  type Toast = ToastPayload & { id: number; timer: ReturnType<typeof setTimeout> };

  let toasts = $state<Toast[]>([]);
  let nextId = 0;
  let seenTotal = -1;
  let pending: ToastPayload[] = [];

  onDestroy(() => {
    for (const t of toasts) clearTimeout(t.timer);
  });

  const dismiss = (id: number) => {
    const t = toasts.find((x) => x.id === id);
    if (t) clearTimeout(t.timer);
    toasts = toasts.filter((x) => x.id !== id);
  };

  function tapToast(t: Toast) {
    if (t.action) ui.jumpTo(t.action);
    dismiss(t.id);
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

  function push(item: ToastPayload) {
    const id = nextId++;
    // Keep at most 2 toasts on screen; when a 2nd arrives, accelerate the older one so bursts clear quickly.
    if (toasts.length >= 1) {
      const keep = toasts[toasts.length - 1];
      for (const old of toasts.slice(0, -1)) clearTimeout(old.timer);
      clearTimeout(keep.timer);
      const fastMs = 1500;
      keep.ms = fastMs;
      keep.timer = setTimeout(() => dismiss(keep.id), fastMs);
      toasts = [keep];
    }
    const timer = setTimeout(() => dismiss(id), item.ms);
    toasts = [...toasts, { ...item, id, timer }];
    if (item.autoFocus && item.action && !game.s.modal) {
      ui.jumpTo(item.action);
    }
  }

  const SPLIT_ICONS = new Set([
    '🔥', '🔱', '✨', '🏆', '🚗', '🚘', '🕊️', '🎙️', '✦', '📺', '✈️',
    '🚨', '🚪', '👑', '🏛️', '🧊', '🟢', '🔴', '🎸', '🤘', '😈', '👥',
  ]);
  const GOLD_ICONS = new Set(['🏆', '🚗', '🚘', '✦', '👑', '🏛️', '🤘', '📺', '✈️']);
  const GOOD_ICONS = new Set(['✨', '🕊️', '🎙️', '🧊', '🟢', '👥', '🎸']);

  /** Turn a raw Mail line into icon / title / body. Mail stays verbose; toasts stay tidy. */
  function parse(raw: string): { kind: Kind; icon: string; title: string; body: string; ms: number } {
    let t = raw.trim();
    const lead = t.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
    let icon = lead ? lead[1] : '';
    if (lead) t = t.slice(lead[0].length);

    if (/^Unlocked:/.test(t)) {
      const m = t.match(/^Unlocked:\s*(\p{Extended_Pictographic}\uFE0F?)?\s*([^.]+)\.\s*(.*)$/u);
      return { kind: 'unlock', icon: m?.[1] ?? '🔓', title: `Unlocked · ${m?.[2] ?? t}`, body: m?.[3] ?? '', ms: 5000 };
    }
    if (/^Spiritual gift received:/.test(t)) {
      const m = t.match(/^Spiritual gift received:\s*(\p{Extended_Pictographic}\uFE0F?)?\s*([^.]+)\.\s*(.*)$/u);
      return { kind: 'gold', icon: m?.[1] ?? '✦', title: m?.[2] ?? 'Spiritual gift', body: m?.[3] ?? '', ms: 5000 };
    }
    if (/MIRACLE!/.test(t)) {
      const body = t.replace(/^[\d,]+ SOULS!\s*/, '').replace(/MIRACLE!\s*/, '').replace(/\s*Every preach counts.*$/, '');
      const ms = t.match(/^([\d,]+) SOULS!/);
      return { kind: 'gold', icon: '✨', title: ms ? `${ms[1]} souls — a miracle` : 'Soul Boom — a miracle', body, ms: 6000 };
    }
    if (SPLIT_ICONS.has(icon)) {
      const m = t.match(/^([^.!?]+[.!?])\s*(.*)$/);
      const title = m ? m[1].replace(/\.$/, '') : t;
      const body = m ? m[2] : '';
      const kind: Kind = GOLD_ICONS.has(icon) ? 'gold' : GOOD_ICONS.has(icon) ? 'good' : 'bad';
      return { kind, icon, title, body, ms: 5500 };
    }
    // Dilemma / comeback results: "Title: text"
    const d = t.match(/^([^:.!?]{3,40}):\s+(.+)$/);
    if (d) return { kind: 'info', icon: '✉️', title: d[1], body: d[2], ms: 5500 };
    // Flavor / leaks
    return { kind: 'info', icon: '✉️', title: 'A note', body: t, ms: 4500 };
  }

  // New mail → toast. Skips the backlog on load.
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
      const body = p.body.length > 120 ? p.body.slice(0, 117) + '…' : p.body;
      const item: ToastPayload = {
        kind: p.kind,
        icon: p.icon,
        title: p.title,
        body,
        ms: p.ms,
        action: top.action,
        autoFocus: top.autoFocus,
      };
      if (game.s.modal) pending = [...pending.slice(-1), item];
      else push(item);
    }
    seenTotal = total;
  });

  // Release queued toasts (e.g. Sunday gossip) once the modal closes.
  $effect(() => {
    if (!game.s.modal && pending.length) {
      const q = pending;
      pending = [];
      for (const item of q) push(item);
    }
  });
</script>

<div class="toasts" aria-live="polite">
  {#each toasts as t (t.id)}
    <button
      class="toast {t.kind}"
      class:actionable={Boolean(t.action)}
      onclick={() => tapToast(t)}
      aria-label={t.action ? `${t.title} — jump to ${t.action}` : 'Dismiss'}
    >
      <span class="icon">{t.icon}</span>
      <span class="text">
        <span class="head-row">
          <span class="title">{t.title}</span>
          {#if t.action}
            <span class="cta">{actionLabel(t.action)}</span>
          {/if}
        </span>
        {#if t.body}<span class="body">{t.body}</span>{/if}
      </span>
      <span class="bar" style:animation-duration="{t.ms}ms"></span>
    </button>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    left: 50%;
    bottom: calc(14px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    width: min(420px, calc(100% - 20px));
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
    padding: 8px 12px 10px 10px;
    border-radius: 12px;
    border: 1px solid rgba(227, 179, 65, 0.18);
    background: linear-gradient(180deg, rgba(42, 35, 29, 0.98), rgba(31, 26, 22, 0.98));
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    color: var(--text);
    cursor: pointer;
    animation: rise 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  .toast:active { transform: scale(0.98); }
  .toast.actionable {
    border-color: rgba(227, 179, 65, 0.45);
  }
  .icon {
    font-size: 1.15rem;
    line-height: 1.3;
    text-align: center;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.6));
  }
  .text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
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
  .toast.bad .cta {
    background: rgba(255, 106, 61, 0.22);
    border-color: rgba(255, 130, 95, 0.65);
    color: #ffd7c9;
  }
  .body {
    font-size: 0.84rem;
    line-height: 1.4;
    color: var(--text);
    opacity: 0.9;
    font-style: italic;
  }
  .bar {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    width: 100%;
    background: var(--gold-dim);
    transform-origin: left;
    animation: drain linear forwards;
    opacity: 0.7;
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
