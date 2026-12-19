import type { MainBulkInfo } from "@/types/contract";

type Metric = string | number | bigint | null | undefined;
export type Rise = { amount: number; usd: boolean };

// V8 formats monetary readings as "$30" or "$0.125". Empty, compound and
// malformed labels must never become a zero baseline.
export function metric(value: Metric): number | undefined {
  if (value == null) return;
  if (typeof value === "string") {
    const raw = value.trim();
    if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw)) return;
    value = raw.replace(/[$,]/g, "");
  }
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER ? n : undefined;
}

export function rise(current: Metric, previous: Metric, usd = false): Rise | undefined {
  const now = metric(current);
  const before = metric(previous);
  if (now === undefined || before === undefined) return;
  const amount = Number((now - before).toFixed(3));
  if (amount > 0) return { amount, usd };
}

export function validWindow(address?: string) {
  return !!address && /^0x[0-9a-f]{40}$/i.test(address) && !/^0x0{40}$/i.test(address);
}

export function comparableRounds(current?: MainBulkInfo, previous?: MainBulkInfo) {
  return !!current && !!previous && validWindow(current.roundWindow) && validWindow(previous.roundWindow)
    && current.roundWindow.toLowerCase() !== previous.roundWindow.toLowerCase();
}

export function compareRounds(current?: MainBulkInfo, previous?: MainBulkInfo) {
  if (!current || !previous || !comparableRounds(current, previous)) return {};
  return {
    users: rise(current.userCount, previous.userCount),
    points: rise(current.roundPoints, previous.roundPoints),
    unit: rise(current.pointValue, previous.pointValue, true),
    volume: rise(current.roundEnteredUSD, previous.roundEnteredUSD, true),
    total: rise(current.allEnteredUSD, previous.allEnteredUSD, true),
  };
}

export function trend24h(change?: number) {
  if (change === undefined || !Number.isFinite(change)) return;
  const rounded = Number(change.toFixed(2));
  return rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
}
