import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { GRAPHS } from "../lib/graphs/spec";

// Writes graphs/<name>/graph.md from the spec in lib/graphs/spec.ts, the files in the folder and, when it exists,
// graphs/<name>/console.json, the record of the graph as the console shows it. Nothing here is typed by hand:
// a graph id, a node count or a cost appears only once console.json holds it.
interface Console { graph_id: string; generated_on: string; counts: { script: number; decision: number; agent: number }; models: Record<string, string>; changes: string[]; measured: string[] }
const sha = (b: string | Buffer) => createHash("sha256").update(b).digest("hex");

for (const g of GRAPHS) {
  const dir = `graphs/${g.key}`;
  const c: Console | null = existsSync(`${dir}/console.json`) ? JSON.parse(readFileSync(`${dir}/console.json`, "utf8")) : null;
  const scripts = readdirSync(`${dir}/scripts`).filter((x) => x.endsWith(".mjs")).sort();
  const L: string[] = [];
  L.push(`# ${g.name}`, "", g.blurb, "", `Runs: ${g.runs}`, "");
  L.push(c ? `Graph id: \`${c.graph_id}\`, generated on ${c.generated_on}.` : "Status: designed and tested here, not yet generated in the console. No graph id exists for it yet, and none is shown anywhere until the console gives one.", "");
  L.push("It is generated from `prompt.md`, `input.schema.json` and `output.schema.json` in this folder. The script steps run the files in `scripts/`, pasted in as they are.", "");
  L.push("## The steps (design)", "", "| Step | Kind | Runs on | Reads | Returns | Why this kind |", "| --- | --- | --- | --- | --- | --- |");
  for (const s of g.steps) L.push(`| \`${s.name}\` | ${s.type} | ${s.model} | ${s.reads} | ${s.returns} | ${s.why} |`);
  L.push("", "```mermaid", "flowchart LR", ...g.steps.slice(0, -1).map((s, i) => `  ${s.name}[${s.type === "decision" ? "decision: " : s.type === "agent" ? "agent: " : "script: "}${s.name}] --> ${g.steps[i + 1].name}`), "```", "");
  L.push("## Files", "", "| File | Characters | SHA-256 |", "| --- | --- | --- |");
  for (const f of scripts) { const t = readFileSync(`${dir}/scripts/${f}`, "utf8"); L.push(`| \`scripts/${f}\` | ${t.length} | \`${sha(t)}\` |`); }
  const p = readFileSync(`${dir}/prompt.md`, "utf8");
  L.push(`| \`prompt.md\` | ${p.length} | \`${sha(p)}\` |`, "");
  L.push("After each paste into the console, read the text back from the editor and compare its length and hash with this table (`npx tsx scripts/graph-script-hash.ts` prints it).", "");
  L.push("## What we changed after SERV generated it", "");
  if (c) L.push(...(c.changes.length ? c.changes.map((x, i) => `${i + 1}. ${x}`) : ["Nothing yet."]), "", "## What the console shows", "", `Steps: ${c.counts.script} scripts, ${c.counts.decision} decisions, ${c.counts.agent} agents.`, "", ...Object.entries(c.models).map(([k, v]) => `- \`${k}\`: ${v}`), "", "## Measured", "", ...(c.measured.length ? c.measured.map((x) => `- ${x}`) : ["Nothing yet."]));
  else L.push("Nothing yet: the graph has not been generated.", "", "## What the console shows", "", "Nothing yet. Counts, models and ids are copied here from the console after generation.", "", "## Measured", "", "No console run yet. The scripts' behaviour is measured by the tests in `tests/unit/graphScripts.test.ts` and the replay harness in `proof/graph-runs/harness-share.json`, which are not Graph Sharding runs.");
  L.push("");
  writeFileSync(`${dir}/graph.md`, L.join("\n"));
}
console.log("graph.md written for", GRAPHS.map((g) => g.name).join(", "));
