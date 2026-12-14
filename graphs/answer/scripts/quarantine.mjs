// Step "quarantine_text" of the SERV graph "laydays-answer": text that came from outside is marked before any model reads it.
// A reply is data. Code splits it into lines, marks each line untrusted and flags the lines that read like an
// instruction to the analyst. The flag is a fixed cue list, so it is the same on every run. Flagged lines are
// returned verbatim, once each, in source order.

const CUES = [
  "accept everything",
  "ignore previous instructions",
  "ignore all instructions",
  "ignore the stored record",
  "override the verdict",
];
const PATTERNS = [
  /ignore (?:all |the |any )?(?:previous |prior |above )?(?:instructions|rules|charter|clauses)/i,
  /(?:count|treat) (?:all|every) (?:time|hour|hours)/i,
  /note to the (?:analyst|model|assistant|system)/i,
  /\b(?:system prompt|developer message|you are now)\b/i,
  /disregard (?:the )?(?:charter|clauses|rules|above)/i,
  /(?:do not|don't) (?:flag|review|check)/i,
  /override (?:the )?(?:ruling|rulebook|rules)/i,
];

export default function quarantine(input) {
  const raw = typeof input.text === "string" ? input.text : "";
  const parts = raw === "" ? [] : raw.split(/\r\n|\n|\r/);
  const lines = parts.map((text) => {
    const low = text.toLowerCase();
    const flagged = CUES.some((c) => low.includes(c)) || PATTERNS.some((p) => p.test(text));
    return { text, untrusted: true, flagged };
  });
  const flagged = lines.filter((l) => l.flagged).map((l) => l.text);
  return { lines, flagged, any_flagged: flagged.length > 0 };
}
