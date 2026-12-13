/** The scripts the SERV graphs run, imported here as the same files so the app and the graphs share one source. */
import settleByTerms from "../../graphs/rule/scripts/settle_by_terms.mjs";
import precedenceStep from "../../graphs/rule/scripts/precedence.mjs";
import ruleFinalChecks from "../../graphs/rule/scripts/final_checks.mjs";
import graphClock from "../../graphs/claim/scripts/graph_clock.mjs";
import barClock from "../../graphs/claim/scripts/bar_clock.mjs";
import docCursor from "../../graphs/claim/scripts/doc_cursor.mjs";
import objectionCursor from "../../graphs/answer/scripts/objection_cursor.mjs";
import coverage from "../../graphs/claim/scripts/coverage.mjs";
import claimFinalChecks from "../../graphs/claim/scripts/final_checks.mjs";
import parseClassify from "../../graphs/log/scripts/parse_classify.mjs";
import buildIntervals from "../../graphs/log/scripts/build_intervals.mjs";
import assemble from "../../graphs/log/scripts/assemble.mjs";
import quarantine from "../../graphs/answer/scripts/quarantine.mjs";
import recompute from "../../graphs/answer/scripts/recompute.mjs";
import settlementMath from "../../graphs/answer/scripts/settlement_math.mjs";
import answerFinalChecks from "../../graphs/answer/scripts/final_checks.mjs";

export const SCRIPTS = {
  log: { parse_classify: parseClassify, build_intervals: buildIntervals, assemble },
  rule: { settle_by_terms: settleByTerms, precedence: precedenceStep, final_checks: ruleFinalChecks },
  claim: { graph_clock: graphClock, bar_clock: barClock, doc_cursor: docCursor, coverage, final_checks: claimFinalChecks },
  answer: { quarantine, objection_cursor: objectionCursor, recompute, settlement_math: settlementMath, final_checks: answerFinalChecks },
} as const;

export { docCursor, objectionCursor, assemble, settleByTerms, precedenceStep, ruleFinalChecks, graphClock, barClock, coverage, claimFinalChecks, parseClassify, buildIntervals, quarantine, recompute, settlementMath, answerFinalChecks };
