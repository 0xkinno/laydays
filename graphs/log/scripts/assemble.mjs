// Last step of the SERV graph "laydays-log": the answer, in exactly the shape of the graph's output schema.
// `fit` is the word the log_fit decision chose. A log with a refusal or no usable fit never becomes usable by itself.

function assembleInner(input) {
  const b = input.built;
  const p = input.parsed;
  const fit = b.refused ? "needs_meera" : input.fit;
  return {
    result: {
      intervals: b.intervals, commences_at: b.commences_at, completed_at: b.completed_at, nor_at: b.nor_at, nor_valid: b.nor_valid, gaps: b.gaps,
      untrusted: p.untrusted, matched_by_table: p.events.length, read_by_model: b.read_by_model, fit, refused: b.refused,
    },
    case: fit,
  };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function assemble(input) {
  return assembleInner(input).result;
}
