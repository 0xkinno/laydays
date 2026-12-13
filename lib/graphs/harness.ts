import type { z } from "zod";
import recorded from "../../data/demo/recorded-run.json";
import { GraphError, type GraphName, type GraphRun, type GraphRunner } from "./client";
import { SCRIPTS } from "./scripts";

/**
 * The replay harness. It is NOT Graph Sharding. It walks the same step order as the four graphs, runs every script
 * step for real from the same files the graphs run, and for the Jev and agent steps replays the answers SERV gave in
 * the recorded November run (the three rulebook branches, the written reason). It exists to test the orchestration, the
 * two-clock gate, the digest and the verifier, and to measure which hours a script settles, with no model call.
 * Every number made through it is labelled "harness" wherever it appears.
 */
type Rec = { id: string; ruling: { branches: { rulebook: string; finding: string; clause_id: string }[]; resolvedEffect: string; reason: string; clause_ids: string[] } };
const RECORDED = (recorded as unknown as { intervals: Rec[] }).intervals;
const rec = (id: string) => RECORDED.find((r) => r.id === id);

export class ReplayHarness implements GraphRunner {
  calls: { graph: GraphName; steps: string[] }[] = [];

  async run<T>(graph: GraphName, input: unknown, parse: z.ZodType<T>): Promise<GraphRun<T>> {
    const started = Date.now();
    const steps: string[] = [];
    let out: unknown;
    if (graph === "laydays-log") out = this.log(input as never, steps);
    else if (graph === "laydays-rule") out = this.rule(input as never, steps);
    else if (graph === "laydays-claim") out = this.claim(input as never, steps);
    else throw new GraphError(graph, null, "the harness does not replay the answer graph", null);
    this.calls.push({ graph, steps });
    const parsed = parse.safeParse(out);
    if (!parsed.success) throw new GraphError(graph, null, `harness answer failed schema: ${parsed.error.issues[0]?.path.join(".")} ${parsed.error.issues[0]?.message}`, null);
    return { graph, graphId: "harness", runId: null, output: parsed.data, durationMs: Date.now() - started, inputSha256: "harness", startedAt: new Date(started).toISOString() };
  }

  private log(input: { raw_log: string; default_offset_minutes: number; notice_minutes: number }, steps: string[]) {
    const p = SCRIPTS.log.parse_classify({ raw_log: input.raw_log, default_offset_minutes: input.default_offset_minutes });
    steps.push("parse_classify");
    // Lines the table does not know would go to the small model. The harness has no model, so it reads none of them.
    if (p.result.unmatched.length) steps.push("read_unmatched_lines");
    const b = SCRIPTS.log.build_intervals({ events: p.result.events, read_events: [], notice_minutes: input.notice_minutes, default_offset_minutes: input.default_offset_minutes });
    steps.push("build_intervals", "log_fit");
    return SCRIPTS.log.assemble({ built: b.result, parsed: p.result, fit: b.result.gaps.length ? "usable_with_gaps" : "usable" }).result;
  }

  private rule(input: any, steps: string[]) {
    const iv = input.interval;
    const s = SCRIPTS.rule.settle_by_terms({ interval: iv, terms: input.terms, prior: input.prior });
    steps.push("settle_by_terms");
    if (s.case === "settled") {
      steps.push("final_checks");
      return SCRIPTS.rule.final_checks({ interval: iv, catalog: input.catalog, settled: s.result, allowed_numbers: input.allowed_numbers }).result;
    }
    const r = rec(iv.id);
    if (!r) throw new GraphError("laydays-rule", null, `harness has no recorded answers for ${iv.id}`, null);
    const pick = (rb: string) => { const b = r.ruling.branches.find((x) => x.rulebook === rb); return { finding: b?.finding ?? "silent", clause_id: b?.clause_id ?? "none" }; };
    steps.push("cp_branch", "definitions_branch", "port_branch");
    const prec = SCRIPTS.rule.precedence({ cp: pick("charter_party"), definitions: pick("laytime_definitions"), port: pick("port_rules"), demurrage_clause_ids: input.terms.demurrage_clause_ids });
    steps.push("precedence");
    const conflict = prec.case === "conflict";
    if (conflict) steps.push("weigh_conflict", "reason_holds"); else steps.push("write_reason");
    steps.push("final_checks");
    return SCRIPTS.rule.final_checks({
      interval: iv, catalog: input.catalog, precedence: prec.result,
      weighed: conflict ? { effect: r.ruling.resolvedEffect, clause_ids: r.ruling.clause_ids, sentences: r.ruling.reason } : null,
      holds: conflict ? "supported" : null, reason_text: conflict ? null : r.ruling.reason, allowed_numbers: input.allowed_numbers,
    }).result;
  }

  private claim(input: any, steps: string[]) {
    const clock = SCRIPTS.claim.graph_clock(input);
    const bar = SCRIPTS.claim.bar_clock({ completion_minutes: input.completion_minutes, bar_days: input.bar_days, now_minutes: input.now_minutes });
    const cov = SCRIPTS.claim.coverage({ required: input.required, documents: (input.documents ?? []).map((d: { name: string; kind?: string }) => ({ name: d.name, kind: d.kind })) });
    steps.push("graph_clock", "bar_clock", "read_bar_clause", "doc_kind", "coverage", "bar_strictness", "write_checklist", "final_checks");
    return SCRIPTS.claim.final_checks({ clock: clock.result, bar: bar.result, coverage: cov.result, strictness: "strict", note: "", allowed_numbers: [] }).result;
  }
}
