import cpClauses from "../../data/demo/cp-clauses.json";
import terms from "../../data/demo/terms.json";
import { DEMO } from "../serv/rulebooks.generated";
import { DEFINITION_IDS, type CpData } from "../pipeline";
import { ServGraphs, graphIdsFromEnv, type GraphRunner } from "./client";
import { ruleVoyageViaGraphs, type GraphVoyage } from "./route";

/**
 * LAYDAYS_ROUTE picks who rules a voyage in the app. "graph" sends it through the four SERV graphs, "crew" through the
 * November crew. Unset means graph when all four graph ids are present, crew otherwise. A chosen route never falls back
 * to the other one: if it fails, the run reports the failure.
 */
export function chosenRoute(env: Record<string, string | undefined> = process.env): "graph" | "crew" {
  const v = env.LAYDAYS_ROUTE?.trim().toLowerCase();
  if (v === "graph" || v === "crew") return v;
  return graphIdsFromEnv(env) ? "graph" : "crew";
}

type Progress = (p: { stage: string; detail: string; done?: number; total?: number }) => void;

export async function ruleViaGraphs(sofRaw: string, progress: Progress, runner?: GraphRunner): Promise<GraphVoyage> {
  const ids = graphIdsFromEnv();
  if (!runner && !ids) throw new Error("LAYDAYS_ROUTE is graph but the four LAYDAYS_GRAPH_* ids are not set");
  const cp = DEMO.cp as unknown as CpData;
  const docs = (cpClauses as unknown as { requiredDocuments: { key: string; label: string }[] }).requiredDocuments;
  return ruleVoyageViaGraphs({
    sofRaw, cp, calendar: DEMO.calendar as never, definitions: DEFINITION_IDS.map((id) => ({ id, title: id, text: "" })),
    terms: terms as never, offsetMinutes: -300,
    documents: docs.map((d) => ({ name: d.label, first_page: d.label, sha256: "demo", kind: d.key })) as never,
    progress,
  }, runner ?? new ServGraphs(ids!));
}

/** The shape the Try-your-own panel reads, with the route and the graph evidence added. */
export function graphRunView(v: GraphVoyage) {
  return {
    route: "graph" as const,
    intervals: v.hours.map((h) => ({
      id: h.id, from: h.from, to: h.to, text: h.text, finalEffect: h.finalEffect,
      settledBy: h.answer.settled_by, path: h.answer.path, graphRunId: h.runId,
      ruling: { clause_ids: h.answer.clause_ids, reason: h.answer.reason, problems: [] as string[] },
    })),
    reviewCount: v.reviewCount, floorCents: v.floorCents, ceilingCents: v.ceilingCents, totalCostUsd: null,
    quarantined: v.log.answer.untrusted.map((u) => ({ line_id: u.line_id })),
    statement: { demurrageMinutes: v.statement.demurrageMinutes },
    shares: v.shares, totalMs: v.totalMs, presentable: v.presentable,
    clocks: { agree: v.clocks.agree, appCents: v.clocks.appCents, graphCents: v.clocks.graphCents },
    logRunId: v.log.runId, claimRunId: v.claim.runId,
  };
}
