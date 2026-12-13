# laydays-rule

The core. The charter party's own terms settle every hour no reading could change. Three Jev decisions, one per rulebook, rule the rest. A larger model reads only the hours where the rulebooks still disagree.

Runs: Once per interval, in order, because a run stops after 50 visits.

Status: designed and tested here, not yet generated in the console. No graph id exists for it yet, and none is shown anywhere until the console gives one.

It is generated from `prompt.md`, `input.schema.json` and `output.schema.json` in this folder. The script steps run the files in `scripts/`, pasted in as they are.

## The steps (design)

| Step | Kind | Runs on | Reads | Returns | Why this kind |
| --- | --- | --- | --- | --- | --- |
| `settle_by_terms` | script | no model | the interval, the structured terms, earlier rulings | a settled ruling with a code-written reason, or open | An hour that no reading could change is code. |
| `cp_branch` | decision | Jev | the interval, the log, the charter party clauses | counts, excepted, half, silent or ambiguous, and a clause id | Branch one of the old Multipath graph, now a visible, separately tested decision. |
| `definitions_branch` | decision | Jev | the interval, the laytime definitions | the same five words and a clause id | Branch two. |
| `port_branch` | decision | Jev | the interval, the port rules and calendar | the same five words and a clause id | Branch three. |
| `precedence` | script | no model | the three answers, route and word | one effect, or conflict; refuses when a decision's route and word differ | Precedence is a table; the same table lives in lib/laytime/precedence.ts. |
| `weigh_conflict` | agent | gpt-6.1-sol, medium effort | conflict intervals only | a suggested effect and two sentences | The only step where real thought is needed. It suggests; a person decides. |
| `reason_holds` | decision | Jev | the suggestion and the three answers | supported or unsupported | A cheap check on the expensive step. |
| `write_reason` | agent | gpt-6-luna, low effort | resolved intervals not settled by code | one plain sentence naming the clause and the line | Words for the statement. |
| `final_checks` | script | no model | everything | the final answer; any failed check becomes REVIEW with the cause | Code checks the answer as if a stranger wrote it. |

```mermaid
flowchart LR
  settle_by_terms[script: settle_by_terms] --> cp_branch
  cp_branch[decision: cp_branch] --> definitions_branch
  definitions_branch[decision: definitions_branch] --> port_branch
  port_branch[decision: port_branch] --> precedence
  precedence[script: precedence] --> weigh_conflict
  weigh_conflict[agent: weigh_conflict] --> reason_holds
  reason_holds[decision: reason_holds] --> write_reason
  write_reason[agent: write_reason] --> final_checks
```

## Files

| File | Characters | SHA-256 |
| --- | --- | --- |
| `scripts/final_checks.mjs` | 4469 | `dc5ec6f4a09fd643ea939ad4250436e3938012fd81c163d11beb2eecb1bc4d5d` |
| `scripts/precedence.mjs` | 3007 | `c868c1b3d8d944c3cb8b8549020b997dd785dac1099d59fa1eee5bdda773168b` |
| `scripts/settle_by_terms.mjs` | 6545 | `e7b7fc8f598d601874e420b4a6365fa72b071e7d154ded432c15910a634ff963` |
| `prompt.md` | 8594 | `8fe9e9c062efa7f7c866b9edbb02be687113e3dfc918f5f3fb74156c8c25dc7d` |

After each paste into the console, read the text back from the editor and compare its length and hash with this table (`npx tsx scripts/graph-script-hash.ts` prints it).

## What we changed after SERV generated it

Nothing yet: the graph has not been generated.

## What the console shows

Nothing yet. Counts, models and ids are copied here from the console after generation.

## Measured

No console run yet. The scripts' behaviour is measured by the tests in `tests/unit/graphScripts.test.ts` and the replay harness in `proof/graph-runs/harness-share.json`, which are not Graph Sharding runs.
