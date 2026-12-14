// Step "coverage" of the SERV graph "laydays-claim": which required documents are present, in code.
// The bit for each document is the one LaydaysLedger uses in requiredDocsMask and providedDocsMask, so the
// graph and the contract refuse the same claims. Input: the required list with its bits and the documents that
// the document decision matched to a kind.

function coverageInner(input) {
  const required = Array.isArray(input.required) ? input.required : []; // [{ key, bit }]
  // The matched documents may arrive as objects with a kind, or as the kind words alone; take either.
  const rawDocs = Array.isArray(input.documents) ? input.documents : input.documents && typeof input.documents === "object" ? Object.values(input.documents) : [];
  const docs = rawDocs.map((d) => (typeof d === "string" ? { name: "", kind: d } : { name: (d && d.name) || "", kind: (d && (d.kind || d.case || (d.result && d.result.kind))) || "" }));
  const provided = new Set(docs.filter((d) => d.kind && d.kind !== "other" && d.kind !== "unreadable").map((d) => d.kind));
  let requiredMask = 0;
  let providedMask = 0;
  const missing = [];
  for (const r of required) {
    requiredMask |= 1 << r.bit;
    if (provided.has(r.key)) providedMask |= 1 << r.bit; else missing.push(r.key);
  }
  const unreadable = docs.filter((d) => d.kind === "unreadable").length; // the schema wants a count
  return {
    result: { required_mask: requiredMask >>> 0, provided_mask: providedMask >>> 0, missing, unreadable, presentable: missing.length === 0 },
    case: missing.length === 0 ? "complete" : "incomplete",
  };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function coverage(input) {
  return coverageInner(input).result;
}
