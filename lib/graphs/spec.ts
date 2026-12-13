/**
 * The design of the four graphs, written once. The /graphs page, graphs/*\/graph.md and a unit test that compares it with
 * each prompt.md all read this file, so the picture, the prompt and the table cannot drift apart.
 * After the graphs are generated in the console, the counts the console shows are recorded in graphs/*\/graph.md and
 * any difference from this design is listed there with its reason.
 */
export type StepType = "script" | "decision" | "agent";
export interface StepSpec { name: string; type: StepType; model: string; reads: string; returns: string; why: string }
export interface GraphSpec { key: "log" | "rule" | "claim" | "answer"; name: string; runs: string; blurb: string; steps: StepSpec[] }

const S = "no model";
const JEV = "Jev";
const SMALL = "gpt-6-luna, low effort";
const LARGE = "gpt-6.1-sol, medium effort";

export const GRAPHS: GraphSpec[] = [
  {
    key: "log", name: "laydays-log", runs: "Once per voyage, when a Statement of Facts is loaded.",
    blurb: "Turns a handwritten log into typed intervals. Stock phrases are read by a table in code; only unusual lines reach a small model.",
    steps: [
      { name: "parse_classify", type: "script", model: S, reads: "the raw log", returns: "numbered lines, parsed times, untrusted marks, events from a phrase table, the unmatched lines", why: "Numbering, time parsing and stock phrases are rules." },
      { name: "read_unmatched", type: "agent", model: SMALL, reads: "the unmatched lines only", returns: "a time, a kind and a cause for each line", why: "Free text from an unusual line needs reading, and the model never sees the charter party." },
      { name: "build_intervals", type: "script", model: S, reads: "events, notice time", returns: "ordered intervals, gaps, commencement", why: "Ordering and gaps are arithmetic." },
      { name: "log_fit", type: "decision", model: JEV, reads: "interval summary, gaps, untrusted lines", returns: "usable, usable_with_gaps or needs_meera", why: "Whether a log can be ruled is a choice from a fixed list." },
      { name: "assemble", type: "script", model: S, reads: "the three results", returns: "the final answer", why: "The answer is written by code in the schema's own shape." },
    ],
  },
  {
    key: "rule", name: "laydays-rule", runs: "Once per interval, in order, because a run stops after 50 visits.",
    blurb: "The core. The charter party's own terms settle every hour no reading could change. Three Jev decisions, one per rulebook, rule the rest. A larger model reads only the hours where the rulebooks still disagree.",
    steps: [
      { name: "settle_by_terms", type: "script", model: S, reads: "the interval, the structured terms, earlier rulings", returns: "a settled ruling with a code-written reason, or open", why: "An hour that no reading could change is code." },
      { name: "cp_branch", type: "decision", model: JEV, reads: "the interval, the log, the charter party clauses", returns: "counts, excepted, half, silent or ambiguous, and a clause id", why: "Branch one of the old Multipath graph, now a visible, separately tested decision." },
      { name: "definitions_branch", type: "decision", model: JEV, reads: "the interval, the laytime definitions", returns: "the same five words and a clause id", why: "Branch two." },
      { name: "port_branch", type: "decision", model: JEV, reads: "the interval, the port rules and calendar", returns: "the same five words and a clause id", why: "Branch three." },
      { name: "precedence", type: "script", model: S, reads: "the three answers, route and word", returns: "one effect, or conflict; refuses when a decision's route and word differ", why: "Precedence is a table; the same table lives in lib/laytime/precedence.ts." },
      { name: "weigh_conflict", type: "agent", model: LARGE, reads: "conflict intervals only", returns: "a suggested effect and two sentences", why: "The only step where real thought is needed. It suggests; a person decides." },
      { name: "reason_holds", type: "decision", model: JEV, reads: "the suggestion and the three answers", returns: "supported or unsupported", why: "A cheap check on the expensive step." },
      { name: "write_reason", type: "agent", model: SMALL, reads: "resolved intervals not settled by code", returns: "one plain sentence naming the clause and the line", why: "Words for the statement." },
      { name: "final_checks", type: "script", model: S, reads: "everything", returns: "the final answer; any failed check becomes REVIEW with the cause", why: "Code checks the answer as if a stranger wrote it." },
    ],
  },
  {
    key: "claim", name: "laydays-claim", runs: "Once per voyage after the hours are ruled, and again when a document is added.",
    blurb: "Keeps the clock and the money, counts the days before the time bar, and checks the documents against the same bit mask the contract uses.",
    steps: [
      { name: "graph_clock", type: "script", model: S, reads: "rulings, laytime allowed, rate", returns: "laytime used, the minute it ended, demurrage in cents", why: "Money is code. Laydays recomputes it and refuses a claim if the two differ by one cent." },
      { name: "bar_clock", type: "script", model: S, reads: "completion of discharge, bar days, today", returns: "deadline, days left, barred", why: "Dates are code." },
      { name: "read_bar_clause", type: "agent", model: SMALL, reads: "the time bar clause only", returns: "the document types the clause demands", why: "Reading a clause into a list." },
      { name: "doc_cursor", type: "script", model: S, reads: "provided documents", returns: "the next document, up to twelve", why: "A loop inside a 50 visit budget." },
      { name: "doc_kind", type: "decision", model: JEV, reads: "one document's name and first page", returns: "one of fifteen document kinds", why: "Matching a document to a type is a choice from a fixed list." },
      { name: "coverage", type: "script", model: S, reads: "required list, matched documents", returns: "required and provided masks, missing list", why: "Same bit encoding as LaydaysLedger, so graph and contract refuse the same claims." },
      { name: "bar_strictness", type: "decision", model: JEV, reads: "the clause wording", returns: "strict, list_only or unclear", why: "Unclear goes to a person." },
      { name: "write_checklist", type: "agent", model: SMALL, reads: "coverage, days left", returns: "a short note for the analyst", why: "Words only." },
      { name: "final_checks", type: "script", model: S, reads: "everything", returns: "presentable or not, with the reasons", why: "Code decides whether the claim may leave the graph." },
    ],
  },
  {
    key: "answer", name: "laydays-answer", runs: "When the charterer's objections arrive.",
    blurb: "Reads the charterer's email against the stored record. Arithmetic is settled by code and never argued, readings are judged against the rulings already made, and only what needs thought reaches a person.",
    steps: [
      { name: "quarantine_text", type: "script", model: S, reads: "the email", returns: "untrusted lines and instruction flags", why: "The email is data. Code marks it before any model reads it." },
      { name: "extract_objections", type: "agent", model: SMALL, reads: "the quarantined text only", returns: "up to six objections", why: "Free text into a list; the model never sees rulings or money." },
      { name: "objection_cursor", type: "script", model: S, reads: "objections", returns: "the next objection, or done", why: "A loop inside a 50 visit budget." },
      { name: "map_objection", type: "decision", model: JEV, reads: "one objection, the interval ids", returns: "an interval and a category", why: "Which hour, and what kind of objection." },
      { name: "recompute", type: "script", model: S, reads: "arithmetic and calendar objections", returns: "upheld or rejected, with minutes and cents", why: "Arithmetic is settled by code, never argued." },
      { name: "judge_reading", type: "decision", model: JEV, reads: "a clause reading and the stored findings", returns: "concede, maintain or needs_meera", why: "A judgement against a record already made." },
      { name: "brief_meera", type: "agent", model: LARGE, reads: "needs_meera objections only", returns: "a short brief for a person", why: "Thought, for the human who decides." },
      { name: "settlement_math", type: "script", model: S, reads: "verdicts and cents", returns: "accepted and disputed cents that add up to the claim", why: "Exactly the amounts the charterer's answer() call must carry." },
      { name: "write_reply", type: "agent", model: SMALL, reads: "verdicts and amounts", returns: "the reply letter", why: "Words only; numbers only from facts." },
      { name: "final_checks", type: "script", model: S, reads: "everything", returns: "the final answer; any number not in the facts refuses the letter", why: "Code checks the answer." },
    ],
  },
];

export const COUNTS = GRAPHS.reduce((a, g) => {
  for (const s of g.steps) a[s.type]++;
  return a;
}, { script: 0, decision: 0, agent: 0 } as Record<StepType, number>);
