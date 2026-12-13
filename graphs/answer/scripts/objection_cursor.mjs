// Step "objection_cursor" of the SERV graph "laydays-answer": take the next objection, or end the loop.
// A run stops after 50 visits, so the cursor never hands out more than six objections. Any further objection is
// reported as `overflow` and goes to a person, so a long email can never push the run past its budget.

const MAX_OBJECTIONS = 6;

export default function objectionCursor(input) {
  const all = input.objections || [];
  const done = input.handled || [];
  const next = all.slice(0, MAX_OBJECTIONS).find((o, i) => !done.includes(i));
  const index = next ? all.indexOf(next) : -1;
  if (!next) return { result: { done: true, index: -1, objection: null, overflow: Math.max(0, all.length - MAX_OBJECTIONS) }, case: "done" };
  return { result: { done: false, index, objection: next, overflow: Math.max(0, all.length - MAX_OBJECTIONS) }, case: "next" };
}
