import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import recorded from "../data/demo/recorded-run.json";
import cpClauses from "../data/demo/cp-clauses.json";
import calendar from "../data/demo/port-calendar.json";
import terms from "../data/demo/terms.json";
import { DEFINITION_IDS } from "../lib/pipeline";
import { GraphError, ServGraphs, graphIdsFromEnv, type GraphName, type GraphRunner } from "../lib/graphs/client";
import { ruleVoyageViaGraphs } from "../lib/graphs/route";

// Live run: the demo voyage through the four graphs in the SERV console. Needs SERV_API_KEY and the four LAYDAYS_GRAPH_* ids.
const ids = graphIdsFromEnv();
if (!ids) throw new Error("set LAYDAYS_GRAPH_LOG, _RULE, _CLAIM and _ANSWER");
const inner = new ServGraphs(ids);
const runs: { graph: GraphName; graphId: string; runId: string | null; ms: number; ok: boolean; error?: string }[] = [];
const runner: GraphRunner = {
  async run(graph, input, parse) {
    try {
      const r = await inner.run(graph, input, parse);
      runs.push({ graph, graphId: r.graphId, runId: r.runId, ms: r.durationMs, ok: true });
      console.error(`ok   ${graph} ${r.runId} ${r.durationMs}ms`);
      return r;
    } catch (e) {
      const g = e as GraphError;
      runs.push({ graph, graphId: ids[graph], runId: g.runId ?? null, ms: 0, ok: false, error: String(g.message).slice(0, 300) });
      console.error(`FAIL ${graph} ${g.runId} ${g.message}`);
      throw e;
    }
  },
};
const sof = readFileSync("data/demo/sof.txt", "utf8");
const cp = cpClauses as never as { requiredDocuments: { key: string; label: string }[] } & Record<string, unknown>;
const t0 = Date.now();
try {
  const v = await ruleVoyageViaGraphs({
    sofRaw: sof, cp: cp as never, calendar: calendar as never, definitions: DEFINITION_IDS.map((id) => ({ id, title: id, text: "" })),
    terms: terms as never, offsetMinutes: -300, nowMinutes: (recorded as any).timeline.completedAt + 1440,
    documents: cp.requiredDocuments.map((d) => ({ name: d.label, first_page: d.label, sha256: "live", kind: d.key })) as never,
  }, runner);
  const nov = (recorded as any).intervals as { id: string; finalEffect: string | null }[];
  const agree = v.hours.filter((h) => nov.find((n) => n.id === h.id)?.finalEffect === h.finalEffect).length;
  const out = {
    date: new Date().toISOString().slice(0, 10), voyage: "Orla Jansen",
    totalMs: Date.now() - t0, runs,
    shares: v.shares, two_clocks: { agree: v.clocks.agree, app_cents: v.clocks.appCents.toString(), graph_cents: v.clocks.graphCents.toString() },
    hours_agreeing_with_november: { agree, of: v.hours.length },
    review: v.reviewCount, presentable: v.presentable, floor_cents: v.floorCents.toString(), ceiling_cents: v.ceilingCents.toString(),
    hours: v.hours.map((h) => ({ id: h.id, effect: h.finalEffect, verdict: h.answer.verdict, settled_by: h.answer.settled_by, path: h.answer.path, runId: h.runId, ms: h.durationMs })),
  };
  mkdirSync("proof/graph-runs", { recursive: true });
  writeFileSync("proof/graph-runs/live-demo.json", JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify({ ...out, hours: undefined, runs: undefined, run_count: runs.length }, null, 2));
} catch (e) {
  mkdirSync("proof/graph-runs", { recursive: true });
  writeFileSync("proof/graph-runs/live-demo-failure.json", JSON.stringify({ runs, error: String((e as Error).message) }, null, 2) + "\n");
  console.error("stopped:", (e as Error).message);
  process.exit(1);
}
