import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { answerAnswerZ, answerInputZ, claimAnswerZ, claimInputZ, logAnswerZ, logInputZ, ruleAnswerZ, ruleInputZ } from "../lib/graphs/schemas";

// Writes graphs/<name>/input.schema.json and output.schema.json from the same zod schemas the app validates with,
// so the console's graph and Laydays can never describe two different shapes.
const set: Record<string, [z.ZodType, z.ZodType]> = { log: [logInputZ, logAnswerZ], rule: [ruleInputZ, ruleAnswerZ], claim: [claimInputZ, claimAnswerZ], answer: [answerInputZ, answerAnswerZ] };
for (const [name, [i, o]] of Object.entries(set)) {
  mkdirSync(`graphs/${name}`, { recursive: true });
  const strip = (s: Record<string, unknown>) => { delete s.$schema; return s; };
  writeFileSync(`graphs/${name}/input.schema.json`, JSON.stringify(strip(z.toJSONSchema(i) as Record<string, unknown>), null, 2) + "\n");
  writeFileSync(`graphs/${name}/output.schema.json`, JSON.stringify(strip(z.toJSONSchema(o) as Record<string, unknown>), null, 2) + "\n");
}
console.log("schemas written for", Object.keys(set).join(", "));
