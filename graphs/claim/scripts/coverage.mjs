// Step "coverage" of the SERV graph "laydays-claim": which required documents are present, in code.
// The bit for each document is the one LaydaysLedger uses in requiredDocsMask and providedDocsMask, so the
// graph and the contract refuse the same claims. Input: the required list with its bits and the documents that
// the document decision matched to a kind.

function coverageInner(input) {
  const required = input.required; // [{ key, bit }]
  const provided = new Set((input.documents || []).filter((d) => d.kind && d.kind !== "other" && d.kind !== "unreadable").map((d) => d.kind));
  let requiredMask = 0;
  let providedMask = 0;
  const missing = [];
  for (const r of required) {
    requiredMask |= 1 << r.bit;
    if (provided.has(r.key)) providedMask |= 1 << r.bit; else missing.push(r.key);
  }
  const unreadable = (input.documents || []).filter((d) => d.kind === "unreadable").map((d) => d.name);
  return {
    result: { required_mask: requiredMask >>> 0, provided_mask: providedMask >>> 0, missing, unreadable, presentable: missing.length === 0 },
    case: missing.length === 0 ? "complete" : "incomplete",
  };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function coverage(input) {
  return coverageInner(input).result;
}
