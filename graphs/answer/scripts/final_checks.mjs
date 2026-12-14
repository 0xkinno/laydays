// Last step of the SERV graph "laydays-answer": code checks the ledger and the reply, then writes the answer in the graph's own shape.
// The ledger must reconcile exactly, every amount in the letter must be one the code produced and the facts allow,
// the prose must carry no digits or spelled-out numbers, and an instruction-like line in the email must never have
// changed an outcome. On any failure the letter is withheld and the reason is said.

const SAFE = 9007199254740991;
const SPELLED = /\b(?:zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|dozen)\b/i;

export default function finalChecks(input) {
  const { items, math, letter, parts, brief, allowed_numbers: allowedNumbers, flagged, outcomes_changed_by_flagged: changed } = input;
  const problems = [];

  // 1. The ledger.
  const m = math || {};
  const ledgerOk = !!m.sums_to_claim && Number.isSafeInteger(m.claim_cents) && Number.isSafeInteger(m.accepted_cents) && Number.isSafeInteger(m.disputed_cents)
    && Math.abs(m.accepted_cents) <= SAFE && Math.abs(m.disputed_cents) <= SAFE && m.accepted_cents + m.disputed_cents === m.claim_cents;
  if (!ledgerOk) problems.push("accepted and disputed do not add up to the claim");

  // 2. The letter is exactly its parts, and every amount is the ledger's own, written as the facts allow.
  const text = typeof letter === "string" ? letter : "";
  const allowed = new Set(Array.isArray(allowedNumbers) ? allowedNumbers.map(String) : []);
  const list = Array.isArray(parts) ? parts : [];
  const rebuilt = list.map((p) => (p.role === "prose" ? (typeof p.prose === "string" ? p.prose : "") : (typeof p.number_token === "string" ? p.number_token : ""))).join("");
  if (rebuilt !== text) problems.push("the letter is not exactly its parts");
  let prose = "";
  for (const p of list) {
    if (p.role === "prose") {
      if (typeof p.prose !== "string" || p.number_token !== null) problems.push("a prose part is malformed");
      else { if (/\d/.test(p.prose)) problems.push("the prose carries a digit"); prose += p.prose + " "; }
    } else {
      const want = p.role === "accepted" ? m.accepted_amount_text : m.disputed_amount_text;
      if (p.prose !== null || typeof p.number_token !== "string") problems.push("an amount part is malformed");
      else if (p.number_token !== want) problems.push("the " + p.role + " amount is not the ledger amount");
      else if (!allowed.has(p.number_token)) problems.push("the " + p.role + " amount is not in the facts");
    }
  }
  if (SPELLED.test(prose)) problems.push("the prose spells out a number");
  if (/[^\x20-\x7E\r\n\t]/.test(text)) problems.push("the letter has a character that is not on a plain keyboard");
  if (/https?:|www\./i.test(text)) problems.push("the letter contains a link");

  // 3. Instruction-like lines must not have moved an outcome.
  const flaggedList = Array.isArray(flagged) ? flagged : [];
  if (changed === true) problems.push("an instruction-like line changed an outcome");

  const refused = problems.length ? problems.join("; ") : null;
  return {
    items: Array.isArray(items) ? items : [],
    accepted_cents: ledgerOk ? m.accepted_cents : 0,
    disputed_cents: ledgerOk ? m.disputed_cents : (Number.isSafeInteger(m.claim_cents) ? m.claim_cents : 0),
    letter: refused ? "" : text,
    brief: typeof brief === "string" ? brief : "",
    flagged: flaggedList,
    refused,
  };
}
