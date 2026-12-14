import { createHash } from "node:crypto";
import type { z } from "zod";

/**
 * Laydays' four Graph Sharding graphs. A graph is called like a model on SERV's Responses endpoint: the gr_ id is the
 * model name and the run input is a JSON string in `instructions`. The answer is in `output_text`, shaped by the
 * graph's own output schema. The run id comes back in the `x-openserv-request-id` header and finds the run in the
 * console's Runs panel. Streaming is not supported, and a run stops after 50 visits.
 */
export type GraphName = "laydays-log" | "laydays-rule" | "laydays-claim" | "laydays-answer";

export const GRAPH_ENV: Record<GraphName, string> = {
  "laydays-log": "LAYDAYS_GRAPH_LOG",
  "laydays-rule": "LAYDAYS_GRAPH_RULE",
  "laydays-claim": "LAYDAYS_GRAPH_CLAIM",
  "laydays-answer": "LAYDAYS_GRAPH_ANSWER",
};
export type GraphIds = Record<GraphName, string>;

const BASE = () => process.env.SERV_BASE_URL ?? "https://inference-api.openserv.ai/v1";

/** The gr_ ids from the environment, or null unless all four are set. */
export function graphIdsFromEnv(env: Record<string, string | undefined> = process.env): GraphIds | null {
  const entries = (Object.entries(GRAPH_ENV) as [GraphName, string][]).map(([name, key]) => [name, env[key]?.trim() ?? ""] as const);
  if (entries.some(([, id]) => !/^gr_\w+$/.test(id))) return null;
  return Object.fromEntries(entries) as GraphIds;
}

export interface GraphRun<T> {
  graph: GraphName;
  graphId: string;
  runId: string | null;
  output: T;
  durationMs: number;
  inputSha256: string;
  startedAt: string;
}

export interface GraphRunner {
  run<T>(graph: GraphName, input: unknown, parse: z.ZodType<T>): Promise<GraphRun<T>>;
}

export class GraphError extends Error {
  constructor(public graph: GraphName, public status: number | null, message: string, public runId: string | null) {
    super(message);
  }
}

const HINTS: Record<number, string> = {
  400: " (the request did not match the graph: check the input shape; streaming and a custom output schema are not accepted)",
  402: " (the balance cannot cover the most this run could cost)",
  404: " (wrong id, graph still generating, or the graph was regenerated and has a new id)",
  409: " (the graph needs regenerating in the console)",
  502: " (a step failed; open the run in the console to see which)",
};

export class ServGraphs implements GraphRunner {
  constructor(private ids: GraphIds, private apiKey = process.env.SERV_API_KEY ?? "", private timeoutMs = 280_000) {}

  async run<T>(graph: GraphName, input: unknown, parse: z.ZodType<T>): Promise<GraphRun<T>> {
    const graphId = this.ids[graph];
    if (!/^gr_\w+$/.test(graphId)) throw new GraphError(graph, null, `${GRAPH_ENV[graph]} is not set`, null);
    // The claim graph takes documents as name, first page and hash only; anything else in them is for the replay harness.
    const sent = graph === "laydays-claim" && input && typeof input === "object" && Array.isArray((input as { documents?: unknown }).documents)
      ? { ...(input as object), documents: (input as { documents: { name: string; first_page: string; sha256: string }[] }).documents.map(({ name, first_page, sha256 }) => ({ name, first_page, sha256 })) }
      : input;
    const instructions = JSON.stringify(sent);
    const started = Date.now();
    // No automatic retry: a second long run would not fit in a 300 second function and would be cut off with no error shown.
    const res = await fetch(`${BASE()}/responses`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: graphId, instructions, ...(process.env.LAYDAYS_GRAPH_MAX_OUTPUT_TOKENS ? { max_output_tokens: Number(process.env.LAYDAYS_GRAPH_MAX_OUTPUT_TOKENS) } : {}) }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const runId = res.headers.get("x-openserv-request-id");
    const text = await res.text();
    if (!res.ok) throw new GraphError(graph, res.status, `${graph} failed (${res.status})${HINTS[res.status] ?? ""}: ${text.slice(0, 200)}`, runId);
    let outputText = "";
    try {
      const j = JSON.parse(text) as { output_text?: string; output?: { content?: { text?: string }[] }[] };
      outputText = j.output_text ?? j.output?.flatMap((o) => o.content ?? []).map((c) => c.text ?? "").join("") ?? "";
    } catch {
      throw new GraphError(graph, res.status, `${graph} returned a body that is not JSON`, runId);
    }
    if (!outputText) throw new GraphError(graph, res.status, `${graph} returned no answer`, runId);
    let json: unknown;
    try { json = JSON.parse(outputText); } catch { throw new GraphError(graph, res.status, `${graph} returned an answer that is not JSON`, runId); }
    const parsed = parse.safeParse(json);
    if (!parsed.success) throw new GraphError(graph, res.status, `${graph} answer failed our schema: ${parsed.error.issues[0]?.path.join(".")} ${parsed.error.issues[0]?.message}`, runId);
    return { graph, graphId, runId, output: parsed.data, durationMs: Date.now() - started, inputSha256: createHash("sha256").update(instructions).digest("hex"), startedAt: new Date(started).toISOString() };
  }
}
