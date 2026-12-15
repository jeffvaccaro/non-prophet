const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];

export function fmt(n: number, decimals = 1): string {
  if (!isFinite(n)) return '∞';
  const neg = n < 0;
  n = Math.abs(n);
  if (n < 1000) return (neg ? '-' : '') + (Number.isInteger(n) ? n.toString() : n.toFixed(decimals));
  let i = 0;
  while (n >= 1000 && i < UNITS.length - 1) {
    n /= 1000;
    i++;
  }
  return (neg ? '-' : '') + n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + UNITS[i];
}

export function money(n: number): string {
  if (Math.abs(n) < 1000) return (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(n % 1 === 0 ? 0 : 2);
  return (n < 0 ? '-$' : '$') + fmt(Math.abs(n));
}

export function whole(n: number): string {
  return n < 1000 ? Math.floor(n).toString() : fmt(n);
}

export function pct(n: number): string {
  return Math.round(n) + '%';
}
