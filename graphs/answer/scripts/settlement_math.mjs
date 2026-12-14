// Step "settlement_math" of the SERV graph "laydays-answer": the amount the charterer accepts and the amount in dispute, in code.
// Money is integer cents. The two numbers add up to the claim, and they are the exact amounts the charterer's
// answer() call on the ledger must carry. No model sees a cent.

function settlementMathInner(input) {
  const claim = input.claim_cents;
  const disputed = input.items.filter((i) => i.status === "maintained" || i.status === "needs_meera").reduce((a, i) => a + i.cents, 0);
  const conceded = input.items.filter((i) => i.status === "conceded").reduce((a, i) => a + i.cents, 0);
  const disputedCents = Math.min(claim, disputed);
  const acceptedCents = claim - disputedCents;
  return { result: { claim_cents: claim, accepted_cents: acceptedCents, disputed_cents: disputedCents, conceded_cents: conceded, sums_to_claim: acceptedCents + disputedCents === claim }, case: "ok" };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function settlementMath(input) {
  return settlementMathInner(input).result;
}
