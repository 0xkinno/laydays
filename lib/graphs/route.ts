import type { CalendarData, CpData } from "../pipeline";
import { DEFINITION_IDS } from "../pipeline";
import { computeStatement } from "../laytime/clock";
import { fmtLocal } from "../laytime/intervals";
import type { RuledInterval, Statement } from "../laytime/types";
import { GraphError, type GraphRun, type GraphRunner } from "./client";
import { claimAnswerZ, logAnswerZ, ruleAnswerZ, termsZ, type ClaimAnswer, type LogAnswer, type RuleAnswer } from "./schemas";
import { compareClocks, type TwoClocks } from "./twoClocks";
import type { Clause } from "../serv/crew/crew";

/**
 * Route B: the four SERV graphs. Laydays asks the log graph for intervals, asks the rule graph once per interval
 * (a graph run stops after 50 visits, so a whole voyage cannot loop inside one run), then asks the claim graph for
 * the clock, runs its own clock on the same rulings and refuses the claim if the two disagree by one cent.
 * Nothing here falls back to another route. A failed graph run is reported with its step and run id.
 */
export interface GraphHour {
  id: string; from: number; to: number; kind: string; cause: string; startLine: string; endLine: string; text: string;
  answer: RuleAnswer; finalEffect: "counts" | "excepted" | "half" | null; appliesOnDemurrage: boolean;
  graphId: string; runId: string | null; durationMs: number;
}

export interface GraphVoyage {
  route: "graph";
  log: { graphId: string; runId: string | null; answer: LogAnswer; durationMs: number };
  claim: { graphId: string; runId: string | null; answer: ClaimAnswer; durationMs: number };
  hours: GraphHour[];
  statement: Statement;
  floorCents: bigint;
  ceilingCents: bigint;
  reviewCount: number;
  clocks: TwoClocks;
  presentable: boolean;
  shares: HourShares;
  totalMs: number;
}

export interface HourShares {
  minutes: Record<"script" | "jev" | "agent" | "review", number>;
  intervals: Record<"script" | "jev" | "agent" | "review", number>;
  totalMinutes: number;
  totalIntervals: number;
}

export function sharesOf(hours: { from: number; to: number; answer: Pick<RuleAnswer, "settled_by" | "verdict"> }[]): HourShares {
  const z = () => ({ script: 0, jev: 0, agent: 0, review: 0 });
  const minutes = z(), intervals = z();
  for (const h of hours) {
    const k = h.answer.verdict === "REVIEW" ? "review" : h.answer.settled_by === "script" ? "script" : h.answer.settled_by === "agent" ? "agent" : "jev";
    minutes[k] += h.to - h.from; intervals[k] += 1;
  }
  return { minutes, intervals, totalMinutes: hours.reduce((a, h) => a + (h.to - h.from), 0), totalIntervals: hours.length };
}

/** Numbers a writer may use for one interval: only facts code already knows. */
export function allowedNumbersFor(i: { id: string; from: number; to: number }, offsetMinutes: number, clauseIds: string[]): string[] {
  const out = new Set<string>();
  const minutes = i.to - i.from;
  out.add(String(minutes)); out.add(String(Math.floor(minutes / 60))); out.add(String(minutes % 60)); out.add((minutes / 60).toFixed(1));
  for (const t of [fmtLocal(i.from, offsetMinutes), fmtLocal(i.to, offsetMinutes)]) for (const n of t.match(/\d+/g) ?? []) { out.add(n); out.add(String(Number(n))); }
  for (const c of clauseIds) for (const n of c.match(/\d+/g) ?? []) out.add(n);
  return [...out];
}

export interface GraphRouteArgs {
  sofRaw: string; cp: CpData; calendar: CalendarData; definitions: Clause[];
  terms: Record<string, unknown>; offsetMinutes: number; nowMinutes: number;
  documents?: { name: string; first_page: string; sha256: string }[];
  progress?: (s: { stage: string; detail: string; done?: number; total?: number }) => void;
}

export async function ruleVoyageViaGraphs(args: GraphRouteArgs, runner: GraphRunner): Promise<GraphVoyage> {
  const t0 = Date.now();
  const progress = args.progress ?? (() => {});
  progress({ stage: "log_graph", detail: "laydays-log reads the log into typed intervals" });
  const log = await runner.run("laydays-log", { raw_log: args.sofRaw, default_offset_minutes: args.offsetMinutes, notice_minutes: args.cp.noticeMinutes }, logAnswerZ);
  if (log.output.refused) throw new GraphError("laydays-log", null, `the log graph refused: ${log.output.refused} (run ${log.runId ?? "unknown"})`, log.runId);
  if (log.output.fit === "needs_meera") throw new GraphError("laydays-log", null, `the log cannot be ruled without a person (run ${log.runId ?? "unknown"})`, log.runId);

  const lines = args.sofRaw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const textByLine = new Map<string, string>();
  lines.forEach((l, i) => { const m = /^(L\d+)\|([^|]+)\|(.*)$/.exec(l); if (m) textByLine.set(m[1], `${m[2]} ${m[3]}`); else if (!/^statement of facts/i.test(l)) textByLine.set(`L${String(textByLine.size + 1).padStart(2, "0")}`, l); void i; });
  const catalog = { clause_ids: [...args.cp.clauses.map((c) => c.id), ...DEFINITION_IDS, ...args.calendar.rules.map((r) => r.id)], line_ids: [...textByLine.keys()] };

  const hours: GraphHour[] = [];
  const prior: { id: string; from: number; to: number; effect: string | null }[] = [];
  const ivs = log.output.intervals;
  for (let k = 0; k < ivs.length; k++) {
    const iv = ivs[k];
    progress({ stage: "rule_graph", detail: `laydays-rule rules ${iv.id}`, done: k, total: ivs.length });
    const clauseIds = catalog.clause_ids;
    const run: GraphRun<RuleAnswer> = await runner.run("laydays-rule", {
      interval: { id: iv.id, from: iv.from, to: iv.to, kind: iv.kind, cause: iv.cause, start_line: iv.start_line, end_line: iv.end_line, text: textByLine.get(iv.start_line) ?? "" },
      terms: termsZ.parse(args.terms), prior,
      cp_clauses: args.cp.clauses.map(({ id, title, text }) => ({ id, title, text })),
      definitions: args.definitions, port_rules: args.calendar.rules,
      log_lines: [...textByLine].map(([id, text]) => ({ id, text })),
      catalog, allowed_numbers: allowedNumbersFor(iv, args.offsetMinutes, clauseIds),
    }, ruleAnswerZ);
    const a = run.output;
    const finalEffect = a.verdict === "OBSERVED" && a.effect ? a.effect : null;
    hours.push({ ...iv, startLine: iv.start_line, endLine: iv.end_line, text: textByLine.get(iv.start_line) ?? "", answer: a, finalEffect, appliesOnDemurrage: a.applies_on_demurrage, graphId: run.graphId, runId: run.runId, durationMs: run.durationMs });
    prior.push({ id: iv.id, from: iv.from, to: iv.to, effect: finalEffect });
  }

  const mk = (fallback: "counts" | "excepted") => {
    const intervals: RuledInterval[] = hours.map((h) => ({ id: h.id, from: h.from, to: h.to, effect: h.finalEffect ?? fallback, appliesOnDemurrage: h.appliesOnDemurrage }));
    return { intervals, input: { allowedMinutes: args.cp.laytimeAllowedMinutes, commencesAt: log.output.commences_at, intervals, demurrageRateCentsPerDay: BigInt(args.cp.demurrageRateCentsPerDay), despatchHalfRate: args.cp.despatchHalfRate } };
  };
  const floor = mk("excepted"), ceiling = mk("counts");
  const statement = computeStatement(floor.input);
  const ceilingStatement = computeStatement(ceiling.input);

  progress({ stage: "claim_graph", detail: "laydays-claim keeps the clock and checks the time bar" });
  const claim = await runner.run("laydays-claim", {
    allowed_minutes: args.cp.laytimeAllowedMinutes, commences_at: log.output.commences_at, rate_cents_per_day: Number(args.cp.demurrageRateCentsPerDay), despatch_half_rate: args.cp.despatchHalfRate,
    intervals: floor.intervals.map((i) => ({ id: i.id, from: i.from, to: i.to, effect: i.effect, applies_on_demurrage: i.appliesOnDemurrage })),
    completion_minutes: log.output.completed_at, bar_days: args.cp.timeBarDays, now_minutes: args.nowMinutes,
    required: args.cp.requiredDocuments.map((d) => ({ key: d.key, bit: d.bit })), documents: (args.documents ?? []).map(({ name, first_page, sha256 }) => ({ name, first_page, sha256 })),
    clause_text: args.cp.clauses.find((c) => /time bar/i.test(c.title))?.text ?? "",
  }, claimAnswerZ);

  const clocks = compareClocks(floor.input, claim.output.clock);
  const shares = sharesOf(hours);
  const reviewCount = hours.filter((h) => h.finalEffect === null).length;
  return {
    route: "graph",
    log: { graphId: log.graphId, runId: log.runId, answer: log.output, durationMs: log.durationMs },
    claim: { graphId: claim.graphId, runId: claim.runId, answer: claim.output, durationMs: claim.durationMs },
    hours, statement, floorCents: statement.demurrageCents, ceilingCents: ceilingStatement.demurrageCents, reviewCount, clocks,
    presentable: clocks.agree && claim.output.presentable, shares, totalMs: Date.now() - t0,
  };
}
