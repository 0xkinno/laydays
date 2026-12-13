import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import recorded from "../data/demo/recorded-run.json";
import cpClauses from "../data/demo/cp-clauses.json";
import calendar from "../data/demo/port-calendar.json";
import terms from "../data/demo/terms.json";
import { DEFINITION_IDS } from "../lib/pipeline";
import { ReplayHarness } from "../lib/graphs/harness";
import { ruleVoyageViaGraphs } from "../lib/graphs/route";
import { SCRIPTS } from "../lib/graphs/scripts";

// Dry run of the graph scripts over the demo voyage. This is NOT a Graph Sharding run: the scripts execute for real,
// the Jev and agent answers are replayed from the November run. It measures one thing that needs no model: which
// hours the charter party's own terms settle in code, and whether those answers agree with the November rulings.
const sof = readFileSync("data/demo/sof.txt", "utf8");
const cp = cpClauses as never as { noticeMinutes: number; requiredDocuments: { key: string; bit: number; label: string }[] } & Record<string, unknown>;
const harness = new ReplayHarness();
const v = await ruleVoyageViaGraphs({
  sofRaw: sof, cp: cp as never, calendar: calendar as never, definitions: DEFINITION_IDS.map((id) => ({ id, title: id, text: "" })),
  terms: terms as never, offsetMinutes: -300, nowMinutes: (recorded as any).timeline.completedAt + 1440,
  documents: cp.requiredDocuments.map((d) => ({ name: d.label, first_page: "", sha256: "harness", kind: d.key })) as never,
}, harness);

const nov = (recorded as any).intervals as { id: string; finalEffect: string | null }[];
const scriptHours = v.hours.filter((h) => h.answer.settled_by === "script");
const disagree = scriptHours.filter((h) => nov.find((n) => n.id === h.id)?.finalEffect !== h.finalEffect);
const p = SCRIPTS.log.parse_classify({ raw_log: sof, default_offset_minutes: -300 });
const pct = (a: number, b: number) => Math.round((a / b) * 1000) / 10;
const s = v.shares;
const out = {
  label: "harness dry run, not a Graph Sharding run: scripts executed for real, Jev and agent answers replayed from the November recorded run",
  date: new Date().toISOString().slice(0, 10),
  voyage: "Orla Jansen, 22 intervals",
  log: { lines: p.result.lines.length, matched_by_phrase_table: p.result.events.length, unmatched: p.result.unmatched.length, untrusted: p.result.untrusted.length },
  intervals: { total: s.totalIntervals, ...s.intervals },
  minutes: { total: s.totalMinutes, ...s.minutes },
  share_by_script_percent: { intervals: pct(s.intervals.script, s.totalIntervals), minutes: pct(s.minutes.script, s.totalMinutes) },
  script_settled_agreeing_with_november: { agree: scriptHours.length - disagree.length, of: scriptHours.length, disagree: disagree.map((h) => h.id) },
  open_after_scripts: v.hours.filter((h) => h.answer.settled_by !== "script").map((h) => ({ id: h.id, path: h.answer.path })),
  two_clocks: { agree: v.clocks.agree, app_cents: v.clocks.appCents.toString(), graph_cents: v.clocks.graphCents.toString() },
  floor_cents_matches_november: v.floorCents.toString() === (recorded as any).floorCents.toString(),
  // Model-backed step visits in the rule graph: every step in an open interval's path that is not a script.
  rule_graph_model_step_visits: v.hours.reduce((a, h) => a + h.answer.path.filter((x) => !["settle_by_terms", "precedence", "final_checks"].includes(x)).length, 0),
};
mkdirSync("proof/graph-runs", { recursive: true });
writeFileSync("proof/graph-runs/harness-share.json", JSON.stringify(out, null, 2) + "\n");
const facts = {
  gs_harness_share: `${out.intervals.script} of ${out.intervals.total} intervals (${out.share_by_script_percent.intervals}%) and ${out.share_by_script_percent.minutes}% of the minutes settled by script with no model; ${out.script_settled_agreeing_with_november.agree} of ${out.script_settled_agreeing_with_november.of} agree with the November rulings (harness dry run, ${out.date})`,
  gs_harness_two_clocks: `graph clock and app clock agree to the cent on the demo voyage: ${out.two_clocks.agree} (harness dry run)`,
};
writeFileSync("proof/graph-runs/harness-share.facts.json", JSON.stringify(facts, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
