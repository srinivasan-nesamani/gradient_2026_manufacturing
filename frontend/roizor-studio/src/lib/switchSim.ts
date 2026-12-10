/*
 * A small day-by-day switchover simulator for the Switchover page, following statement 4's simulation rules on one
 * line: batches take their parts at the start; usable old stock = on_hand − quality_hold (the hold is never
 * released; safety stock is usable); on_order arrives at the start of last_delivery_date; batches before the switch
 * batch use the old part, the switch batch and later ones the substitute; a batch that lacks its part is stopped and
 * uses nothing. Scrap is the old stock left at the end × the old unit cost, counted only once the line has switched.
 *
 * Three policies, as the research question asks: the fixed rule, optimise once on scenario 0, and re-plan every day
 * within the limits (moves at most 3 batches a day, never before the first batch on or after expected arrival, and a
 * move dated d uses only rows dated before d, and a delay only from the expected arrival date on).
 *
 * It is a front-end illustration of research/eval.py's simulator, not a replacement: the judges replay results.json.
 */
import type { EcoEvent, LineSetup, Scenario } from "@/data/eco-mock";

export type Policy = "fixed_rule" | "plan_once" | "replan_daily";
export const policyLabel: Record<Policy, string> = { fixed_rule: "Fixed rule", plan_once: "Optimise once", replan_daily: "Re-plan daily" };

export type Cell = "old" | "sub" | "stopped";
export type Move = { day: number; date: string; from: number | null; to: number; reason: string; rolledBack?: boolean };
export type SimResult = { cells: Cell[]; startStock: number[]; stopped: number; leftover: number; scrap: number; stoppageHours: number; switched: boolean };

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const noise = (key: string) => {
  let h = hash(key);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) / 4294967296;
};
const round6 = (v: number) => Math.round(v * 1e6) / 1e6;

/** A batch's use of the old part under a scenario: batch_qty × use × multiplier × (1 + defect), rounded up */
export function useOf(l: LineSetup, s: Scenario, b: number) {
  const wobble = s.id === 0 ? 1 : 1 + (noise(`${l.line}|${s.id}|${b}`) - 0.5) * 0.14;
  return Math.ceil(round6(l.usePerBatch * s.mult * wobble * (1 + s.defect)));
}

export const usableStart = (l: LineSetup) => l.onHand - l.qualityHold;

/** When the substitute can really be used, in batches: the expected arrival plus the scenario's delay */
export const actualArrival = (ev: EcoEvent, l: LineSetup, s: Scenario) => l.arrivalAt + (ev.tags.includes("late_substitute") ? s.delay : 0);

function run(l: LineSetup, use: (b: number) => number, arrival: number, switchAt: number | null, unitCost: number): SimResult {
  let stock = usableStart(l);
  const cells: Cell[] = [];
  const startStock: number[] = [];
  let stopped = 0;
  for (let b = 0; b < l.batches; b++) {
    if (b === l.onOrderAt) stock += l.onOrder;
    startStock.push(stock);
    if (switchAt == null || b < switchAt) {
      const u = use(b);
      if (stock >= u) {
        stock -= u;
        cells.push("old");
      } else {
        stopped++;
        cells.push("stopped");
      }
    } else if (b >= arrival) cells.push("sub");
    else {
      stopped++;
      cells.push("stopped");
    }
  }
  const switched = switchAt != null && switchAt < l.batches;
  return { cells, startStock, stopped, leftover: stock, scrap: switched ? stock * unitCost : 0, stoppageHours: stopped * l.batchHours, switched };
}

export function simulate(ev: EcoEvent, l: LineSetup, s: Scenario, switchAt: number | null) {
  return run(l, (b) => useOf(l, s, b), actualArrival(ev, l, s), switchAt, ev.oldUnitCost);
}

/** The batch to switch at: zero stoppage first, then the least scrap, then the earliest – never before `floor` */
function best(l: LineSetup, use: (b: number) => number, arrival: number, floor: number, unitCost: number): number {
  let pick = floor;
  let score: [number, number] = [Infinity, Infinity];
  for (let k = floor; k < l.batches; k++) {
    const r = run(l, use, arrival, k, unitCost);
    if (r.stopped < score[0] || (r.stopped === score[0] && r.scrap < score[1] - 1e-9)) {
      score = [r.stopped, r.scrap];
      pick = k;
    }
  }
  return pick;
}

/** The fixed rule: the first batch at whose start usable old stock is at or below safety stock; null if never */
export function fixedRule(ev: EcoEvent, l: LineSetup, s: Scenario): number | null {
  const r = simulate(ev, l, s, null);
  const at = r.startStock.findIndex((v) => v <= l.safety);
  return at < 0 ? null : at;
}

export function planOnce(ev: EcoEvent, l: LineSetup, normal: Scenario): number {
  return best(l, (b) => useOf(l, normal, b), l.arrivalAt, l.arrivalAt, ev.oldUnitCost);
}

export const dateOf = (ev: EcoEvent, b: number) => {
  const d = new Date(`${ev.notice}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + b * 2);
  return d.toISOString().slice(0, 10);
};

/** Re-plan every day: before each day's batches, estimate the rest from rows dated before that day, and move the
 *  switch point towards the best batch – at most `maxMove` batches, never before the expected-arrival floor */
export function replanDaily(ev: EcoEvent, l: LineSetup, s: Scenario, normal: Scenario, maxMove = 3): { switchAt: number; moves: Move[] } {
  let p = planOnce(ev, l, normal);
  const moves: Move[] = [];
  for (let d = 1; d < l.batches && d < p + 1; d++) {
    if (d >= p) break; // the switch batch has run: the switch point can't move any more
    // Only rows dated before d: the observed use so far, scaled forward
    const seen = Array.from({ length: d }, (_, b) => useOf(l, s, b) / useOf(l, normal, b));
    const ratio = seen.reduce((a, x) => a + x, 0) / seen.length;
    const est = (b: number) => (b < d ? useOf(l, s, b) : Math.ceil(round6(useOf(l, normal, b) * ratio)));
    // A delay is known only from the expected arrival date on
    const arrival = d >= l.arrivalAt ? actualArrival(ev, l, s) : l.arrivalAt;
    const target = best(l, est, arrival, Math.max(l.arrivalAt, d), ev.oldUnitCost);
    if (target === p) continue;
    // Hysteresis: move only for fewer stopped batches, or to save more than one batch's worth of scrap
    const now = run(l, est, arrival, p, ev.oldUnitCost);
    const then = run(l, est, arrival, target, ev.oldUnitCost);
    if (then.stopped >= now.stopped && now.scrap - then.scrap <= l.usePerBatch * ev.oldUnitCost) continue;
    const to = p + Math.max(-maxMove, Math.min(maxMove, target - p));
    const why = arrival > l.arrivalAt && target > p ? `Substitute late: known from expected arrival (${dateOf(ev, l.arrivalAt)})` : ratio > 1 ? `Use running ${Math.round((ratio - 1) * 100)}% over plan in rows before ${dateOf(ev, d)}` : `Use running ${Math.round((1 - ratio) * 100)}% under plan in rows before ${dateOf(ev, d)}`;
    moves.push({ day: d, date: dateOf(ev, d), from: p, to, reason: why });
    p = to;
  }
  return { switchAt: p, moves };
}

/** A switch point under a policy, with its moves (only re-planning moves) */
export function planFor(policy: Policy, ev: EcoEvent, l: LineSetup, s: Scenario, normal: Scenario): { switchAt: number | null; moves: Move[] } {
  if (policy === "fixed_rule") return { switchAt: fixedRule(ev, l, s), moves: [] };
  if (policy === "plan_once") return { switchAt: planOnce(ev, l, normal), moves: [] };
  return replanDaily(ev, l, s, normal);
}

/** Every move keeps to the limits: at most `maxMove` batches a day in all, and never before the arrival floor */
export function checkMoves(moves: Move[], l: LineSetup, maxMove = 3) {
  const perDay = new Map<number, number>();
  for (const m of moves) if (!m.rolledBack) perDay.set(m.day, (perDay.get(m.day) ?? 0) + Math.abs(m.to - (m.from ?? m.to)));
  return moves.map((m) => ({ ...m, dayTotal: perDay.get(m.day) ?? 0, ok: (perDay.get(m.day) ?? 0) <= maxMove && m.to >= l.arrivalAt }));
}
