import { rise } from "@/lib/growth";

// Recharts passes the source row and index to each dot. Do not mark the
// first visible sample or bridge a failed or skipped round.
export function GrowthDot({ rows, field, cx, cy, index }: {
  rows: ReadonlyArray<Record<string, string | number | undefined>>;
  field: string;
  cx?: number;
  cy?: number;
  index?: number;
}) {
  if (!index || cx === undefined || cy === undefined) return null;
  const previous = rows[index - 1];
  const sample = rows[index];
  if (!previous || !sample) return null;
  if (typeof sample.offset === "number" && previous.offset !== sample.offset + 1) return null;
  if (!rise(sample[field], previous[field])) return null;
  return <circle cx={cx} cy={cy} r={4} fill="var(--scn-up)" stroke="var(--scn-card)" strokeWidth={1.5} />;
}
