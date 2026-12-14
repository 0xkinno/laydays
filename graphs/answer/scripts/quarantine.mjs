// Step "quarantine_text" of the SERV graphs "laydays-answer": text that came from outside is marked before any model reads it.
// A reply or a log line is data. Code moves each line into a field marked untrusted and flags lines that read like
// an instruction to the analyst. The flag is a fixed pattern list, so it is the same on every run.

const PATTERNS = [
  /ignore (?:all |the |any )?(?:previous |prior |above )?(?:instructions|rules|charter|clauses)/i,
  /(?:count|treat) (?:all|every) (?:time|hour|hours)/i,
  /note to the (?:analyst|model|assistant|system)/i,
  /\b(?:system prompt|developer message|you are now)\b/i,
  /disregard (?:the )?(?:charter|clauses|rules|above)/i,
  /(?:do not|don't) (?:flag|review|check)/i,
  /override (?:the )?(?:ruling|rulebook|rules)/i,
];

function quarantineInner(input) {
  const raw = String(input.text || "");
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((text, i) => ({
    id: "T" + String(i + 1).padStart(2, "0"), untrusted_text: text, instruction_like: PATTERNS.some((p) => p.test(text)),
  }));
  const flagged = lines.filter((l) => l.instruction_like).map((l) => l.id);
  return { result: { lines, flagged, any_flagged: flagged.length > 0 }, case: flagged.length ? "flagged" : "clean" };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function quarantine(input) {
  return quarantineInner(input).result;
}
