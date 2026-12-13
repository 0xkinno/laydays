import { existsSync, readFileSync } from "node:fs";
import { GRAPH_ENV, graphIdsFromEnv, type GraphName } from "./client";

export interface HarnessShare {
  label: string; date: string; voyage: string;
  log: { lines: number; matched_by_phrase_table: number; unmatched: number; untrusted: number };
  intervals: { total: number; script: number; jev: number; agent: number; review: number };
  minutes: { total: number; script: number; jev: number; agent: number; review: number };
  share_by_script_percent: { intervals: number; minutes: number };
  script_settled_agreeing_with_november: { agree: number; of: number };
  two_clocks: { agree: boolean; app_cents: string; graph_cents: string };
  rule_graph_model_step_visits: number;
}

export function harnessShare(): HarnessShare | null {
  const f = "proof/graph-runs/harness-share.json";
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as HarnessShare) : null;
}

/** Which graphs are wired to a console graph in this deployment. The ids themselves are never shown. */
export function graphStatus(): { live: boolean; names: Record<GraphName, boolean> } {
  const names = Object.fromEntries((Object.entries(GRAPH_ENV) as [GraphName, string][]).map(([n, k]) => [n, /^gr_\w+$/.test(process.env[k]?.trim() ?? "")])) as Record<GraphName, boolean>;
  return { live: graphIdsFromEnv() !== null, names };
}
