/**
 * Offscreen 2D Canvas renderer for crisp, offline-ready 1080x1350 PNG Share Cards:
 * 1) Form 1040-G Celestial Stewardship Audit Card (Pastor Ending)
 * 2) Devil Heist Roast Receipt Card (Devil Mode Ending)
 * Zero external image/network dependencies so cards never fail CORS or taint canvas!
 */
import type { ChallengeId, EndingId } from './types';
import { CHALLENGE_BY_ID } from './challenges';
import { TROPHY_META } from './trophies';
import { money, whole } from './format';

export interface AuditCardInput {
  pastorName: string;
  churchName: string;
  endingId: EndingId;
  endingTitle: string;
  dark: boolean;
  years: number;
  souls: number;
  soulsLost: number;
  ledger: number;
  lives: number;
  harmed: number;
  lifetimeCash: number;
  netWorth: number;
  scandals: number;
  churches: number;
  exhibitA: string;
  challenge?: ChallengeId;
}

export interface DevilRoastCardInput {
  markName: string;
  markChurch: string;
  archetypeLabel: string;
  title: string;
  won: boolean;
  winReason: 'temptation' | 'heat' | 'time' | null;
  soulsClaimed: number;
  claimedPct: number;
  strikesFired: number;
  countersFaced: number;
  elapsedText: string;
  roastLine: string;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  // Ellipsis if truncated
  const joined = lines.join(' ');
  if (joined.length < text.trim().length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(last + '...').width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = last + '...';
  }
  return lines;
}

function drawArtDecoFrame(ctx: CanvasRenderingContext2D, W: number, H: number, gold: string, darkGold: string) {
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  roundRect(ctx, 36, 36, W - 72, H - 72, 24);
  ctx.stroke();

  ctx.strokeStyle = darkGold;
  ctx.lineWidth = 1.8;
  roundRect(ctx, 50, 50, W - 100, H - 100, 16);
  ctx.stroke();

  // Corner Art Deco diamonds
  const pts: [number, number][] = [
    [50, 50],
    [W - 50, 50],
    [50, H - 50],
    [W - 50, H - 50],
  ];
  for (const [cx, cy] of pts) {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 10, cy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSunburst(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -radius);
    ctx.lineTo(10, -radius);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG export failed'));
    }, 'image/png');
  });
}

export async function renderAuditCardPng(d: AuditCardInput): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const meta = TROPHY_META[d.endingId];
  const challenge = d.challenge && d.challenge !== 'standard' ? CHALLENGE_BY_ID[d.challenge] : null;
  const gold = d.dark ? '#e06b54' : '#f0c869';
  const darkGold = d.dark ? 'rgba(224,107,84,0.35)' : 'rgba(240,200,105,0.34)';

  // 1. Rich Art Deco background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (d.dark) {
    bg.addColorStop(0, '#221012');
    bg.addColorStop(0.5, '#150b0d');
    bg.addColorStop(1, '#0d0708');
  } else {
    bg.addColorStop(0, '#241b11');
    bg.addColorStop(0.5, '#17120c');
    bg.addColorStop(1, '#0f0b08');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawSunburst(ctx, W / 2, 230, 440, d.dark ? 'rgba(224,86,75,0.06)' : 'rgba(246,213,122,0.06)');
  drawArtDecoFrame(ctx, W, H, gold, darkGold);

  const sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';

  // 2. Top Form Header
  ctx.fillStyle = gold;
  ctx.font = `800 26px ${sans}`;
  ctx.textAlign = 'left';
  ctx.fillText('✦ CELESTIAL STEWARDSHIP AUDIT', 88, 114);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245,232,204,0.72)';
  ctx.font = `700 24px ${sans}`;
  ctx.fillText('FORM 1040-G', W - 88, 114);

  ctx.strokeStyle = darkGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, 134);
  ctx.lineTo(W - 88, 134);
  ctx.stroke();

  // 3. Ending Tier + Huge Title
  ctx.textAlign = 'center';
  ctx.fillStyle = d.dark ? '#ff9c8e' : '#ffe394';
  ctx.font = `800 26px ${sans}`;
  ctx.fillText(`${meta.icon}  ${meta.tierLabel.toUpperCase()} ENDING`, W / 2, 198);

  ctx.fillStyle = '#fff8e6';
  ctx.font = `700 66px ${serif}`;
  ctx.fillText(d.endingTitle, W / 2, 272);

  // Pastor & Church subtitle
  ctx.fillStyle = 'rgba(239,228,207,0.86)';
  ctx.font = `600 28px ${sans}`;
  ctx.fillText(`${d.pastorName}  ·  ${d.churchName}  ·  Year ${d.years}`, W / 2, 326);

  // Optional Challenge Mode pill
  let yCursor = 368;
  if (challenge) {
    const label = `${challenge.badge} MODE`;
    ctx.font = `800 22px ${sans}`;
    const pw = ctx.measureText(label).width + 44;
    ctx.fillStyle = 'rgba(240,200,105,0.16)';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    roundRect(ctx, W / 2 - pw / 2, yCursor - 24, pw, 42, 21);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, W / 2, yCursor + 5);
    yCursor += 56;
  }

  // 4. Line 1: Claimed Souls + Slanted NOTED Rubber Stamp
  const boxX = 84;
  const boxW = W - 168;
  ctx.fillStyle = 'rgba(255,248,230,0.05)';
  ctx.strokeStyle = darkGold;
  ctx.lineWidth = 2;
  roundRect(ctx, boxX, yCursor, boxW, 134, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(225,210,185,0.72)';
  ctx.font = `700 21px ${sans}`;
  ctx.fillText('LINE 1 · CLAIMED SOULS (PER PASTOR)', boxX + 30, yCursor + 44);

  ctx.fillStyle = '#ffe494';
  ctx.font = `800 44px ${sans}`;
  const soulsText = `${whole(d.souls)} saved${d.soulsLost >= 1 ? ` · ${whole(d.soulsLost)} lost` : ''}`;
  ctx.fillText(soulsText, boxX + 30, yCursor + 102);

  // Rubber stamp NOTED
  ctx.save();
  ctx.translate(boxX + boxW - 118, yCursor + 68);
  ctx.rotate(-0.14);
  ctx.strokeStyle = '#e0564b';
  ctx.lineWidth = 4;
  roundRect(ctx, -84, -30, 168, 60, 8);
  ctx.stroke();
  ctx.fillStyle = '#ff7d70';
  ctx.font = `900 32px ${sans}`;
  ctx.textAlign = 'center';
  ctx.fillText('NOTED', 0, 11);
  ctx.restore();

  yCursor += 158;

  // 5. Line 2: Official Ledger Score + Lives Changed / People Harmed
  ctx.fillStyle = d.dark ? 'rgba(42,16,18,0.72)' : 'rgba(34,25,14,0.72)';
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.4;
  roundRect(ctx, boxX, yCursor, boxW, 338, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(225,210,185,0.76)';
  ctx.font = `700 22px ${sans}`;
  ctx.fillText('LINE 2 · OFFICIAL LEDGER SCORE', boxX + 30, yCursor + 48);
  ctx.fillStyle = 'rgba(225,210,185,0.56)';
  ctx.font = `500 20px ${sans}`;
  ctx.fillText('Weighed, audited & non-negotiable', boxX + 30, yCursor + 80);

  ctx.textAlign = 'right';
  ctx.fillStyle = d.ledger < 0 ? '#ff7668' : '#8ef0a8';
  ctx.font = `900 66px ${sans}`;
  ctx.fillText(`${d.ledger >= 0 ? '+' : ''}${Math.round(d.ledger)}`, boxX + boxW - 30, yCursor + 84);

  // Two truth stat cards
  const halfW = (boxW - 84) / 2;
  const subY = yCursor + 112;
  ctx.fillStyle = 'rgba(64,175,104,0.12)';
  ctx.strokeStyle = 'rgba(126,227,155,0.45)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, boxX + 28, subY, halfW, 108, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8f2be';
  ctx.font = `700 21px ${sans}`;
  ctx.fillText('🕊️ ACTUAL LIVES CHANGED', boxX + 50, subY + 38);
  ctx.fillStyle = '#e8ffef';
  ctx.font = `800 42px ${sans}`;
  ctx.fillText(Math.floor(d.lives).toLocaleString(), boxX + 50, subY + 88);

  ctx.fillStyle = 'rgba(224,72,62,0.14)';
  ctx.strokeStyle = 'rgba(255,122,107,0.45)';
  roundRect(ctx, boxX + 56 + halfW, subY, halfW, 108, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffb8ae';
  ctx.font = `700 21px ${sans}`;
  ctx.fillText('⚠️ PEOPLE HARMED', boxX + 78 + halfW, subY + 38);
  ctx.fillStyle = '#ffecea';
  ctx.font = `800 42px ${sans}`;
  ctx.fillText(Math.floor(d.harmed).toLocaleString(), boxX + 78 + halfW, subY + 88);

  // 4-column Schedule row
  const schedY = subY + 132;
  const schedCols: [string, string][] = [
    ['RAISED', money(d.lifetimeCash)],
    ['KEPT', money(d.netWorth)],
    ['SCANDALS', String(d.scandals)],
    ['CHURCHES', String(d.churches)],
  ];
  const colW = (boxW - 56) / 4;
  schedCols.forEach(([k, v], idx) => {
    const cx = boxX + 28 + colW * idx + colW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(225,210,185,0.62)';
    ctx.font = `700 18px ${sans}`;
    ctx.fillText(k, cx, schedY + 26);
    ctx.fillStyle = '#fff5dc';
    ctx.font = `800 28px ${sans}`;
    ctx.fillText(v, cx, schedY + 64);
  });

  yCursor += 362;

  // 6. Bold FINAL GATE VERDICT Banner
  const vColors: Record<typeof meta.verdictTone, { bg: string; border: string; txt: string; ico: string }> = {
    admitted: { bg: 'rgba(32,102,56,0.34)', border: '#7ee39b', txt: '#d4ffe1', ico: '✅' },
    special: { bg: 'rgba(130,96,24,0.36)', border: '#f6d57a', txt: '#fff1c2', ico: '✨' },
    limbo: { bg: 'rgba(128,96,42,0.28)', border: '#e3b341', txt: '#ffe6ad', ico: '⏳' },
    denied: { bg: 'rgba(148,30,28,0.36)', border: '#ff7a6b', txt: '#ffd9d4', ico: '⬇️' },
  };
  const vc = vColors[meta.verdictTone];
  ctx.fillStyle = vc.bg;
  ctx.strokeStyle = vc.border;
  ctx.lineWidth = 2.6;
  roundRect(ctx, boxX, yCursor, boxW, 108, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = vc.border;
  ctx.font = `800 20px ${sans}`;
  ctx.fillText('FINAL GATE VERDICT', W / 2, yCursor + 38);
  ctx.fillStyle = vc.txt;
  ctx.font = `800 32px ${sans}`;
  ctx.fillText(`${vc.ico}  ${meta.verdict}`, W / 2, yCursor + 82);

  yCursor += 132;

  // 7. EXHIBIT A Highlight Box
  ctx.fillStyle = 'rgba(255,248,230,0.05)';
  ctx.strokeStyle = darkGold;
  ctx.lineWidth = 2;
  roundRect(ctx, boxX, yCursor, boxW, 138, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = gold;
  ctx.font = `800 20px ${sans}`;
  ctx.fillText('EXHIBIT A', boxX + 28, yCursor + 38);
  ctx.fillStyle = '#f5ead6';
  ctx.font = `italic 26px ${serif}`;
  const exLines = wrapLines(ctx, d.exhibitA, boxW - 56, 3);
  exLines.forEach((line, idx) => {
    ctx.fillText(line, boxX + 28, yCursor + 76 + idx * 32);
  });

  // 8. Footer Branding
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = `800 24px ${sans}`;
  ctx.fillText('NON-PROPHET', W / 2, H - 102);
  ctx.fillStyle = 'rgba(239,228,207,0.62)';
  ctx.font = `600 20px ${sans}`;
  ctx.fillText('Build a spiritual empire. Pass the audit. · Google Play & Web', W / 2, H - 70);

  return canvasToPngBlob(canvas);
}

export async function renderDevilRoastCardPng(d: DevilRoastCardInput): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const gold = d.won ? '#f6d57a' : '#ff7a6b';
  const accent = '#ff5a47';
  const softBorder = 'rgba(255,112,92,0.38)';

  // Deep crimson-obsidian inferno gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2e0d12');
  bg.addColorStop(0.55, '#19080b');
  bg.addColorStop(1, '#0d0406');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawSunburst(ctx, W / 2, 260, 480, 'rgba(255,82,58,0.08)');
  drawArtDecoFrame(ctx, W, H, gold, softBorder);

  const sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';

  // Header
  ctx.fillStyle = '#ff9c8e';
  ctx.font = `800 25px ${sans}`;
  ctx.textAlign = 'left';
  ctx.fillText('🔱 DEVIL HEIST RECEIPT', 88, 114);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd57a';
  ctx.fillText(`⏱ ${d.elapsedText}`, W - 88, 114);

  ctx.strokeStyle = softBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, 134);
  ctx.lineTo(W - 88, 134);
  ctx.stroke();

  // Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = d.won ? '#ffe38c' : '#ffb8ad';
  ctx.font = `800 26px ${sans}`;
  const reasonLabel =
    d.winReason === 'temptation'
      ? 'BROKEN AT 100% TEMPTATION'
      : d.winReason === 'heat'
        ? 'COLLAPSED AT 100% HEAT'
        : '2:00 HEIST TIMER EXPIRED';
  ctx.fillText(reasonLabel, W / 2, 200);

  ctx.fillStyle = '#fff5ec';
  ctx.font = `700 62px ${serif}`;
  ctx.fillText(d.title, W / 2, 276);

  ctx.fillStyle = '#ffbcb3';
  ctx.font = `700 30px ${sans}`;
  ctx.fillText(`THE ADVERSARY  vs  ${d.markChurch}`, W / 2, 338);
  ctx.fillStyle = 'rgba(255,220,214,0.72)';
  ctx.font = `600 24px ${sans}`;
  ctx.fillText(`Mark: ${d.markName} · ${d.archetypeLabel}`, W / 2, 380);

  // Big Souls Claimed Hero Box
  const boxX = 84;
  const boxW = W - 168;
  ctx.fillStyle = 'rgba(92,16,20,0.52)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  roundRect(ctx, boxX, 428, boxW, 240, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffb3a7';
  ctx.font = `800 24px ${sans}`;
  ctx.fillText('SOULS CLAIMED FROM THE PEWS', W / 2, 480);

  ctx.fillStyle = '#ff6a57';
  ctx.font = `900 94px ${sans}`;
  ctx.fillText(whole(d.soulsClaimed), W / 2, 582);

  ctx.fillStyle = '#ffe38c';
  ctx.font = `800 30px ${sans}`;
  ctx.fillText(`${(d.claimedPct * 100).toFixed(1)}% OF THEIR ENTIRE FLOCK`, W / 2, 636);

  // 3-stat row
  const statY = 702;
  const statW = (boxW - 40) / 3;
  const stats: [string, string][] = [
    ['EXODUS STRIKES', String(d.strikesFired)],
    ['PASTOR COUNTERS', String(d.countersFaced)],
    ['STATUS', d.won ? 'HAUNTED 24H' : 'SURVIVED'],
  ];
  stats.forEach(([k, v], i) => {
    const sx = boxX + i * (statW + 20);
    ctx.fillStyle = 'rgba(30,10,14,0.82)';
    ctx.strokeStyle = softBorder;
    ctx.lineWidth = 2;
    roundRect(ctx, sx, statY, statW, 134, 16);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,196,188,0.72)';
    ctx.font = `700 19px ${sans}`;
    ctx.fillText(k, sx + statW / 2, statY + 42);
    ctx.fillStyle = i === 2 && d.won ? '#ffe38c' : '#fff2ee';
    ctx.font = `800 36px ${sans}`;
    ctx.fillText(v, sx + statW / 2, statY + 98);
  });

  // Roast Quote Box
  const qY = 874;
  ctx.fillStyle = 'rgba(255,230,210,0.06)';
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.4;
  roundRect(ctx, boxX, qY, boxW, 270, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = gold;
  ctx.font = `800 22px ${sans}`;
  ctx.fillText('OFFICIAL CONTRACT ROAST', boxX + 32, qY + 48);

  ctx.fillStyle = '#fff1e8';
  ctx.font = `italic 32px ${serif}`;
  const lines = wrapLines(ctx, `"${d.roastLine}"`, boxW - 64, 5);
  lines.forEach((line, idx) => {
    ctx.fillText(line, boxX + 32, qY + 98 + idx * 42);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = gold;
  ctx.font = `800 24px ${sans}`;
  ctx.fillText('NON-PROPHET · DEVIL MODE', W / 2, H - 102);
  ctx.fillStyle = 'rgba(255,212,204,0.65)';
  ctx.font = `600 20px ${sans}`;
  ctx.fillText('Think your church can survive a 2-minute heist? · Google Play & Web', W / 2, H - 70);

  return canvasToPngBlob(canvas);
}
