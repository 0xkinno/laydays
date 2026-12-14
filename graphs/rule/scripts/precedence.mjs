// Step "precedence" of the SERV graph "laydays-rule": the three rulebook answers become one effect, in code.
// Same rules as lib/laytime/precedence.ts, which tests/unit/graphScripts.test.ts holds this file to.
// A decision step gives its route and its named word as two answers, and they can disagree. Both are read here
// and the run is refused when they differ.

const WORDS = ["counts", "excepted", "half", "ambiguous", "silent"];

function precedenceInner(input) {
  const names = ["cp", "definitions", "port"];
  const b = {};
  for (const n of names) {
    const d = input[n];
    if (!d || !WORDS.includes(d.finding)) return refuse("the " + n + " decision gave no usable answer");
    if (d.route !== undefined && d.route !== null && d.route !== d.finding) {
      return refuse("the " + n + " decision routed as " + d.route + " but named " + d.finding);
    }
    b[n] = d;
  }
  const speaks = (d) => d.finding !== "silent";
  const findings = names.filter((n) => speaks(b[n])).map((n) => b[n].finding);
  const conflict = new Set(findings).size > 1;
  const used = (decidedBy) => {
    const order = decidedBy === "port_rules" ? ["port", "cp", "definitions"] : decidedBy === "laytime_definitions" ? ["definitions", "cp", "port"] : ["cp", "port", "definitions"];
    return order.map((n) => b[n]).filter((d) => d.clause_id && d.clause_id !== "none").map((d) => d.clause_id);
  };
  const demClauses = input.demurrage_clause_ids || [];
  const finish = (effect, decidedBy, note, isConflict) => {
    const clauseIds = [...new Set(used(decidedBy))];
    return { result: { effect, decided_by: decidedBy, conflict: isConflict, note, clause_ids: clauseIds, applies_on_demurrage: clauseIds.some((c) => demClauses.includes(c)), refused: null }, case: effect === "ambiguous" ? "conflict" : "resolved" };
  };
  const make = (effect, decidedBy, note) => finish(effect, decidedBy, note, conflict);

  if (speaks(b.cp) && speaks(b.port) && b.cp.finding !== b.port.finding) {
    return finish("ambiguous", null, "charter party and port rules disagree", true);
  }
  if (speaks(b.cp)) {
    if (b.cp.finding === "ambiguous") return make("ambiguous", null, "charter party is itself ambiguous");
    return make(b.cp.finding, "charter_party", "charter party speaks");
  }
  if (speaks(b.port)) {
    if (b.port.finding === "ambiguous") return make("ambiguous", null, "port rules ambiguous");
    return make(b.port.finding, "port_rules", "charter party silent, port rules speak");
  }
  if (speaks(b.definitions)) {
    if (b.definitions.finding === "ambiguous") return make("ambiguous", null, "definitions ambiguous");
    return make(b.definitions.finding, "laytime_definitions", "only the definitions speak");
  }
  return finish("ambiguous", null, "all three rulebooks are silent", false);

  function refuse(why) {
    return { result: { effect: "ambiguous", decided_by: null, conflict: false, note: why, clause_ids: [], applies_on_demurrage: false, refused: why }, case: "conflict" };
  }
}

// The graph's output schema names the deciding rulebook cp, definitions or port, and gives an unresolved effect as null.
const WHO = { charter_party: "cp", laytime_definitions: "definitions", port_rules: "port" };
export default function precedence(input) {
  const o = precedenceInner(input);
  const r = o.result;
  return { result: { ...r, effect: r.effect === "ambiguous" ? null : r.effect, decided_by: r.decided_by ? WHO[r.decided_by] : null }, case: o.case };
}
