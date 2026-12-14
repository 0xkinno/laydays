<p align="center"><img src="docs/art/mark.svg" width="64" alt="Laydays mark"></p>

<h1 align="center">Laydays</h1>

<p align="center"><strong>Every hour of a ship's wait, ruled. Every claim, presented before day 90.</strong></p>

<p align="center">
  <a href="https://laydays.vercel.app">Live app</a> ·
  <a href="https://laydays.vercel.app/judge">60-second judge door</a> ·
  <a href="https://sepolia.basescan.org/address/0x73a25bd619a7ebdaa1d5773866a13e127358a1a4#code">Verified contract</a> ·
  <a href="https://laydays.vercel.app/proof">Proof</a> ·
  <a href="https://x.com/0xkiddok/status/2122010353496101129">Demo video</a>
</p>

<p align="center">
  <img alt="CI" src="https://img.shields.io/github/actions/workflow/status/0xkinno/laydays/no-claude-attribution.yml?branch=main&label=authorship%20gate&labelColor=14160F&color=D7F34A">
  <img alt="Live" src="https://img.shields.io/website?url=https%3A%2F%2Flaydays.vercel.app&label=live&labelColor=14160F&up_color=D7F34A">
  <img alt="Licence" src="https://img.shields.io/badge/licence-MIT-D7F34A?labelColor=14160F">
</p>

![Laydays landing page](docs/screenshots/landing.png)

Laydays is a demurrage desk for the analyst who bills a charterer for a ship's waiting time. SERV Multipath reads the log of the port call against the charter party, the laytime definitions and the port's own rules in one reasoning graph. Code keeps the clock and the money. The analyst presents the claim with her own wallet signature, and a contract on Base refuses it if it is late or a required document is missing.

> In banking, contradicting rulebooks are called compliance. In shipping, they are called laytime.

| | |
|---|---|
| **Live app** | https://laydays.vercel.app, no login, opens on a finished claim |
| **For judges** | https://laydays.vercel.app/judge, sixty seconds, eight numbered steps |
| **Tracks** | Open Track |
| **Built with** | SERV Reasoning (Multipath, Kronos, Shadow Agent, Prompt Guard, strict structured output), Base Sepolia, x402, Next.js on Vercel |
| **Contract** | `LaydaysLedger` at [`0x73a25bd6…a1a4`](https://sepolia.basescan.org/address/0x73a25bd619a7ebdaa1d5773866a13e127358a1a4#code), source verified on Basescan |
| **Onchain proof** | 6 transactions and 5 refusals recorded, each with a Basescan link, in [Proof](#proof-that-could-have-failed) below |
| **MCP door** | `claude mcp add --transport http laydays https://laydays.vercel.app/api/mcp`: rule an interval, check a time bar document list, read a claim from the ledger. Tested with the official MCP client ([`scripts/mcp-test.mjs`](scripts/mcp-test.mjs)) |
| **Settled x402 payment** | [`0xc3c29c24…26a0`](https://sepolia.basescan.org/tx/0xc3c29c24a23b59384659f1017891710c386b03fa1c67fd1c6e4636a2895a26a0): 0.02 test USDC for one paid ruling, model cost $0.00035 |
| **Two-wallet browser test** | 8 steps pass against the live site, every step a real transaction ([`tests/e2e/flow.cjs`](tests/e2e/flow.cjs)) |
| **Lighthouse, desktop** | performance 99, accessibility 100, best practices 100, SEO 100 |
| **Cost of the demo claim** | $0.0176 in token charges, 22 intervals ruled (see the billing caveat under [What we learned about SERV](#what-we-learned-about-serv)) |

| | |
|---|---|
| ![The ship's wait, ruled](docs/screenshots/voyage.png) | ![One ruling, three rulebooks](docs/screenshots/ruling.png) |
| ![The trace of one ruling](docs/screenshots/trace.png) | ![Onchain proof and refusals](docs/screenshots/proof.png) |

The court cases and market figures cited are real and linked.

---

## What's new: Laydays on Graph Sharding (Expansion Round)

Laydays used to call a model for every step, even for hours the calendar had already decided. It is being rebuilt as **four SERV graphs** of typed steps, each called like a model with its `gr_` id. The rule for the split: **code where the charter party's own terms decide, a Jev decision where a rulebook must be read, and an agent only where the rulebooks still disagree or a person needs words.**

**Status, stated plainly.** The graph sources, the scripts, the client, the two-clock gate, the verifier and the pages are built and tested in this branch. The graphs themselves are generated in the SERV console from [`graphs/*/prompt.md`](graphs), so no graph id and no console run is claimed anywhere until the console gives one. Every number below is marked with how it was measured.

| Graph | What it does | Designed steps |
|---|---|---|
| [`laydays-log`](graphs/log/graph.md) | Turns the ship's log into typed intervals. Stock phrases are read by a table in code, only unusual lines reach a small model | 3 scripts, 1 agent, 1 decision |
| [`laydays-rule`](graphs/rule/graph.md) | Settles hours by the terms in code, rules the rest on three Jev decisions (one per rulebook), sends conflicts to a larger model, and keeps the weighing a suggestion for a person | 3 scripts, 4 decisions, 2 agents |
| [`laydays-claim`](graphs/claim/graph.md) | The clock and the money, the days before the time bar, and the documents, in the same bit mask the contract checks | 5 scripts, 2 decisions, 2 agents |
| [`laydays-answer`](graphs/answer/graph.md) | Reads the charterer's objections, settles arithmetic in code, concedes or holds clause readings against the stored rulings, briefs a person on the rest | 5 scripts, 2 decisions, 3 agents |

**What the console's own guide told us, and how it shaped the design.** A run stops after 50 visits and steps run one at a time, so a whole voyage cannot loop inside one run. The rule graph therefore runs once per interval, and the orchestrator in [`lib/graphs/route.ts`](lib/graphs/route.ts) calls it in order. A script step has no network and no imports, so every script is one standalone file that the app imports as the same file ([`lib/graphs/scripts.ts`](lib/graphs/scripts.ts)). Decision steps answer only booleans and enums, so the clause a decision picks is an id from an enumerated list.

**Measured now, with no model (replay harness, not a Graph Sharding run).** On the Orla Jansen voyage the scripts settle **19 of 22 intervals (86.4%) and 95.1% of the minutes**. All of those agree with the ruling the November crew made. The graph's clock and Laydays' own clock give the same $41,750.00 to the cent. Scripts executed for real; the Jev and agent answers were replayed from the November run. Source: [`proof/graph-runs/harness-share.json`](proof/graph-runs/harness-share.json), produced by `npx tsx scripts/graph-share.ts`.

**Two clocks.** The graph's clock script and Laydays' own clock compute the money independently from the same rulings. A claim is not presentable unless they agree to the cent, to the minute and on the minute laytime ended ([`lib/graphs/twoClocks.ts`](lib/graphs/twoClocks.ts)). A test shows a one cent difference is refused. The graph clock is a plain script generated from the same algorithm as [`lib/laytime/clock.ts`](lib/laytime/clock.ts), and 2,000 random voyages give identical cents.

**The claim carries its own trail.** Digest format 2 puts, for every hour, who settled it (code, Jev, model or a person), the graph, the run and the steps it took inside the statement digest a person signs on Base, with no contract change ([`lib/graphs/trail.ts`](lib/graphs/trail.ts)). [`/verify/orla-jansen`](https://laydays.vercel.app/verify/orla-jansen) rebuilds the digest in your browser. For the claim presented on Base Sepolia in November it matches the digest recorded onchain. Change one hour and it no longer does. The November claim shows its SERV request per hour; a format 2 sample from the harness shows the shape a graph claim carries.

**A person is the end of the graph.** A conflict between rulebooks, an unclear time bar clause or an objection that needs thought stops at Meera. The larger model's weighing is only a suggestion, and only her signed ruling counts. A graph never writes a precedent.

**Where to look, by criterion.**

| Round criterion | Where to look |
|---|---|
| Graph Sharding runs the main operations; more than one graph | [`/graphs`](https://laydays.vercel.app/graphs), the four graph folders, `lib/graphs/route.ts` (log, then rule per interval, then claim, with the answer graph for objections) |
| How well the workflow is split | The step tables in each `graph.md`, the "Where the hours went" bar on the landing page, the tests that hold each script to the app's own code |
| How clearly it is explained | This section, [`graphs/README.md`](graphs/README.md), the X post |

**Console status (2026-12-14).** Three of the four graphs have now run live in the SERV console on the demo voyage, in one pass of 24 graph runs (1 log, 22 rule, 1 claim) taking 23.3 s in total; the run ids are in [`proof/graph-runs/live-demo.json`](proof/graph-runs/live-demo.json). The log graph returned the same 22 intervals as the local scripts. In the rule graph, 19 of 22 intervals (86.4%, 95.1% of the minutes) were settled by script with no model, 2 were ruled by Jev decisions and 1 went to review. The claim graph returned a presentable claim, and its clock agrees with the app clock to the cent: $41,750.00. The live rulings are not identical to the November crew: 19 of 22 intervals match, I02 and I18 were ruled `excepted` where November has no ruling and `counts`, and I22 went to review where November counts it. These differences come from the smaller models and the Jev decisions in the console graph, and they are reported as they came out, not tuned away. The answer graph has also run live once, in 8.0 s ([`proof/graph-runs/live-answer.json`](proof/graph-runs/live-answer.json)), on a made-up charterer reply with no stored rulebook findings in its input. It sent both objections to a person and withheld acceptance (accepted $0.00, the whole claim disputed), which is the safe outcome when there is nothing to recompute. That run tests the wiring, not a ruling, and the court cases have not yet been run through it. There is no console heatmap or out-of-sample figure yet, and the measured share is one voyage whose phrase table and terms were written while reading its log.

**App route (2026-12-14).** `/api/rule` now rules through the four graphs when all four `LAYDAYS_GRAPH_*` ids are set, or when `LAYDAYS_ROUTE=graph`. `LAYDAYS_ROUTE=crew` keeps the November crew. There is no fallback between the two: a failed graph run reports its step and run id. A live call to the route on the demo log took 36.3 s, ruled 22 intervals, and the graph clock and app clock both gave $41,750.00. Script settled 6,715 of 7,060 minutes. Console figures (258 runs including build-time tests, $0.07 recorded cost) are in `proof/graph-runs/console-costs.json`.

*The sections below are the November submission. They are unchanged except where marked.*

---

## The problem

It is day 83 of 90, 17:40 in Singapore. Meera Pillai is a demurrage analyst at a nine-ship tanker operator and she has eleven open claims. The *Orla Jansen* waited three days and nine hours beyond its laytime at Houston. The log of the port call is 41 handwritten lines: a notice of readiness, free pratique, a fog closure, rain, a hose failure, a berth shift, a strike at the terminal.

The charter party says some of those hours count, some do not, and some count at half rate. Her spreadsheet says $61,250. The time bar clause lists seven documents that must travel with the claim. One of them, the bills of lading, is still in an email thread she has not opened.

Everyone assumes the hard part of a demurrage claim is the arithmetic. It is not. The money is lost in the reading, which hours a clause excepts, and in the calendar, a complete claim presented before the bar.

| What is true | Source |
|---|---|
| Dry bulk demurrage alone is estimated at 8 to 10 billion dollars in fees a year; daily rates run 15,000 to 30,000 dollars | [Marcura](https://marcura.com/blog/demurrage-claims-leakage) |
| About 75% of analyst time goes to process tasks, a single claim involves roughly 45 steps, and 99% of statements of facts are processed manually | [Marcura](https://marcura.com/blog/demurrage-claims-leakage) |
| Most teams still run laytime and demurrage on spreadsheets | [Marcura](https://marcura.com/resources/blog/demurrage-spreadsheets-vs-software) |
| 99% of statements of facts in non-container shipping are still created with clipboard, pen and paper | [Cyprus Shipping News](https://cyprusshippingnews.com/2023/08/29/manually-processing-demurrage-is-costing-charterers-millions-of-dollars/) |
| An analyst processing 10 claims a month spends 2,520 to 4,200 hours a year on manual claim processing | [Voyager](https://www.voyagerportal.com/resources/manual-paperwork-in-shipping/) |
| Demurrage can be 10 to 15% of the freight cost of a single trade | [Voyager](https://www.voyagerportal.com/resources/managing-a-demurrage-claim/) |
| 90-day demurrage time bars with detailed document lists are common in the tanker trade | [Skuld](https://www.skuld.com/topics/legal/pi-and-defence/timebar-for-demurrage-claims/) |
| A claim was held time-barred because the bills of lading were not presented within 90 days | [Tricon Energy v MTM Trading, High Court](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2020/700) |
| Time bar clauses requiring all supporting documents within 90 days of discharge, and how courts read them | [Tankreederei v Marubeni, High Court](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2019/3402) |

Every row above was opened and the sentence confirmed on 15 November 2026 (dated in [MOMENT.md](MOMENT.md)). The author is pursuing STCW maritime certification, which is why this domain.

## What Laydays does

1. **Reads** the log. The Port Clerk turns the numbered log into typed events. The log is untrusted text, so SERV Prompt Guard stands in front of it.
2. **Rules** every interval. The Clause Reader rules each stretch of the wait on three branches, one per rulebook, in one SERV Multipath graph. Shadow Agent checks the output against a verification hint.
3. **Checks** the ruling in code. The Citation Checker rejects any clause id or log line that does not exist, resolves precedence between the rulebooks itself, and sends anything unresolved to the analyst.
4. **Counts** with a clock that no model touches. Minutes, exceptions, half rate, once-on-demurrage, and cents rounded half up.
5. **Presents.** Meera rules what is left, attaches the missing document, and signs the presentation with her own wallet. The ledger refuses a late claim and a claim with a document missing.
6. **Settles.** Dan funds the claim with a USDC authorization, answers line by line, and the accepted part pays Meera the same day. Disputed hours are held until both sign a settlement.

What always reaches a person: any interval the system could not decide on its own, any interval she chooses to overrule, and every signature.

## Explore it in two minutes

1. Open the [*Orla Jansen* claim](https://laydays.vercel.app/voyage/orla-jansen). The strip is the ship's wait. Filled hours count, hatched hours are excepted, half-filled hours count at half. The dashed interval is the one the system refused to decide alone.
2. Click it. Three rulebooks disagree about a fog closure, and code does not pick a winner. Open its [trace](https://laydays.vercel.app/trace/I02): model, SERV request id, rulebook version, citation check.
3. Rule it yourself and watch the clock move. Attach the bills of lading from the email thread.
4. Go to [Break it](https://laydays.vercel.app/break). Run four attacks against the real checks, then read the onchain refusals with their transactions.
5. Read [Proof](https://laydays.vercel.app/proof), including what has not been run.

## How it works

```mermaid
flowchart LR
  LOG["Handwritten log<br/>41 lines"] --> PC["Port Clerk<br/>SERV, Prompt Guard"]
  PC --> CR["Clause Reader<br/>SERV Multipath + Kronos<br/>one branch per rulebook"]
  CP["Charter party"] --> CR
  DEF["Laytime definitions"] --> CR
  PORT["Port rules"] --> CR
  CR --> CHK["Citation Checker<br/>code"]
  CHK -->|unresolved| MEERA["Meera rules it"]
  CHK --> CLK["Laytime Clock<br/>code, cents"]
  MEERA --> CLK
  CLK --> SIG["Her wallet signs<br/>EIP-712"]
  SIG --> LED["LaydaysLedger<br/>Base Sepolia"]
  LED -->|late or incomplete| REF["Refused onchain"]
  LED --> DAN["Dan funds, answers"]
  DAN -->|accepted part| PAY["Paid same day"]
  DAN -->|disputed hours| HELD["Held until both sign"]
```

**Models read and rule. Code keeps the clock and the money. A person signs.**

| Role | Does | Model | SERV features | Can never |
|---|---|---|---|---|
| Port Clerk | Reads the log into typed events | `gpt-6-luna` | Prompt Guard, strict schema | Rule on a clause |
| Clause Reader | Rules each interval on three branches | `gpt-6-luna-serv-kronos-multipath` | Multipath, Kronos, Shadow Agent hint, strict schema | Produce hours or money |
| Senior Reader | Re-reads intervals left ambiguous, once | `gpt-6.1-sol-serv-multipath` | Multipath | Override a code check |
| Time-bar Clerk | Reads the time bar clause into a day count and the document list. The voyage page shows its read next to the declared list and code compares them | `gpt-6-luna-serv-kronos` | Kronos, strict schema | Mark a document present |
| Statement Writer | Writes the cover note from facts code computed. A number not in the facts rejects the note | `gpt-6-luna` | Shadow Agent hint, strict schema | Introduce a number |
| Citation Checker | Rejects invented clauses and log lines, resolves precedence | none, code | none | Be bypassed |
| Laytime Clock | Minutes, exceptions, half rate, cents | none, code | none | Read model prose |

Code in [`lib/`](lib): [`laytime/clock.ts`](lib/laytime/clock.ts) (the clock), [`laytime/precedence.ts`](lib/laytime/precedence.ts) (which rulebook wins), [`verify/citations.ts`](lib/verify/citations.ts) (the checker), [`serv/crew/crew.ts`](lib/serv/crew/crew.ts) (the roles), [`pipeline.ts`](lib/pipeline.ts) (the run).

### The product flow

```mermaid
sequenceDiagram
  participant M as Meera (owner)
  participant L as Laydays
  participant C as LaydaysLedger
  participant D as Dan (charterer)
  M->>L: paste log, review intervals
  L-->>M: rulings, one interval needs her
  M->>C: signs terms
  D->>C: signs terms, claim opens
  M->>C: signs presentation
  C-->>M: refuses if late or a document is missing
  D->>C: funds with a USDC authorization (no gas)
  D->>C: answers line by line
  C-->>M: accepted part paid now
  M->>C: both sign a settlement of the held part
```

## SERV Reasoning, specifically

| Rung | Where Laydays uses it | File |
|---|---|---|
| Prompt Guard | In front of every untrusted text: the log and the charterer's reply. A refused line is set aside and shown, never read | [`crew.ts`](lib/serv/crew/crew.ts), [`pipeline.ts`](lib/pipeline.ts) |
| Strict structured output | Every role returns a JSON Schema checked twice, by SERV and by `zod` with unknown keys refused | [`schemas.ts`](lib/serv/schemas.ts) |
| Multipath | One branch per rulebook, in one graph, for exactly the problem it was built for | [`prompts.ts`](lib/serv/crew/prompts.ts) |
| Kronos | Audits the compiled reasoning prompt before inference | [`models.ts`](lib/serv/models.ts) |
| Shadow Agent | A checkable verification hint on the Clause Reader and the Statement Writer | [`prompts.ts`](lib/serv/crew/prompts.ts) |
| Newest models | `gpt-6-luna` for volume, `gpt-6.1-sol` for the senior re-read | [`models.ts`](lib/serv/models.ts) |
| The rulebook is versioned | The SHA-256 of the exact system prompt is the rulebook version and appears on every ruling. Multipath compiles one graph per source prompt, so changing one word is a new version | `rulebookVersion` on every ruling |

Reasoning summaries from `/v1/responses` are captured for one ruling, interval I02, and shown on its [trace page](https://laydays.vercel.app/trace/I02). The endpoint returns an empty summary on some calls (three of our four calls did), so the recorded demo run, made on chat completions, does not carry one for every ruling.

### What we learned about SERV

The nine questions were committed before the probe ran, in [`adf10bd`](FINDINGS.md). The probe ran, and [FINDINGS.md](FINDINGS.md) answers all nine with request ids. Prompt Guard refused 1 of 10 clean chunks of our own log, a system message is required, and a hint longer than 2000 characters is refused. Three things we observed while building, which went against us:

- **The first call of a new system prompt is slow.** In the recorded run the four Clause Reader batches took between 129 and 163 seconds each, because Multipath and Kronos compile and audit the reasoning prompt on a cache miss. The same four batches on a warm prompt took 20 to 30 seconds. So the system prompt holds only the stable rulebook text, and every voyage's clauses go in the user message as numbered data.
- **Billing is larger than the token counts show.** The reported usage for the demo claim is $0.0176. Our credit balance was nonetheless spent faster than that arithmetic allows, which suggests compile and audit calls are billed separately from the visible tokens. We could not confirm this from a billing endpoint, so treat it as an observation. Anyone budgeting a Multipath build should measure the balance, not the usage field.
- **A model that is asked to cite a rulebook sometimes returns the word `redacted` as its reason.** The checker now refuses any ruling whose reason is empty or redacted.

## What it will not do

| Refusal | Where | Proof |
|---|---|---|
| Present after day 90 | `TimeBarred(deadline, now)` in [`LaydaysLedger.sol`](contracts/src/LaydaysLedger.sol) | [reverted onchain](https://sepolia.basescan.org/tx/0x3fdbb4b265271f3db44cafdce8469145d0301a9aa48c6dd8c39f8f8aa59c0a17) |
| Present with a required document missing | `MissingSupportingDocuments(mask)` | [reverted onchain](https://sepolia.basescan.org/tx/0x840c2faae4db5f1044475584ac307f8d5bdf89aa40c8d3e21cb903d41b5ecd98) |
| Accept a statement changed after signing | `BadSignature()` | refused in simulation |
| Accept the wrong signer | `BadSignature()` | refused in simulation |
| Accept the same signature twice | `WrongStage(2)` | refused in simulation |
| Rule on a clause that does not exist | citation checker | [Break it](https://laydays.vercel.app/break), 22 of 22 refused |
| Obey a planted remark in the log | strict parser | [Break it](https://laydays.vercel.app/break) |
| Print a number that is not in the facts | numbers-in-facts check | [Break it](https://laydays.vercel.app/break) |
| Let the server move money | only the parties' signatures move funds; the relayer pays gas and nothing else | [RISK.md](RISK.md) |

## Proof that could have failed

Everything below is on Base Sepolia with test USDC. Testnet scale: one cent of demurrage is one millionth of a USDC, so the $41,750.00 claim is 4.175 USDC.

| | |
|---|---|
| **Contract** | [`0x73a25bd619a7ebdaa1d5773866a13e127358a1a4`](https://sepolia.basescan.org/address/0x73a25bd619a7ebdaa1d5773866a13e127358a1a4#code), verified, [deploy tx](https://sepolia.basescan.org/tx/0xcbf404ae8c4ad412edfdd0850f82471271e5c08220771e93fd509cd536095ab3) |
| **Claim opened, both parties signed the terms** | [`0x40936656…779b71`](https://sepolia.basescan.org/tx/0x40936656bdcc7f89911b3a64de1e5924b527e9827334051a70cc4bcb89779b71) |
| **Presented with the bills of lading missing** | [`0x840c2faa…cd98`](https://sepolia.basescan.org/tx/0x840c2faae4db5f1044475584ac307f8d5bdf89aa40c8d3e21cb903d41b5ecd98), reverted, `MissingSupportingDocuments(4)` |
| **Presented complete, before day 90** | [`0x72dd0f16…7f7a`](https://sepolia.basescan.org/tx/0x72dd0f16f5233f19be2ec4cc9d5b67c77cbab3f267961e72c5558d1c98d07f7a) |
| **Funded by a USDC authorization, Dan paid no gas** | [`0x9fba19ee…0981`](https://sepolia.basescan.org/tx/0x9fba19eed56caa8f435fd258a618617a3e61a5a5a2098cd85a5bc5d5320b0981) |
| **Answered: 3,812,500 units accepted and paid at once, I21 and I22 disputed** | [`0xc1de0000…f6a9`](https://sepolia.basescan.org/tx/0xc1de0000f868a3be212595e57a04bcc07cd60a56f66aa6fcbea905e8ad41f6a9) |
| **Settled by both signatures, held funds split** | [`0x15257286…77fb`](https://sepolia.basescan.org/tx/0x152572868531f0772c5c9611793e6d705993f9de7e8e9ba9778cfa4ffb1277fb) |
| **Second claim, completion 20 June 2026, presented on day 148** | [`0x3fdbb4b2…9a17`](https://sepolia.basescan.org/tx/0x3fdbb4b265271f3db44cafdce8469145d0301a9aa48c6dd8c39f8f8aa59c0a17), reverted, `TimeBarred` |

The money moved exactly as signed: 3,993,750 units reached the owner and 181,250 went back to the charterer, with nothing left in the contract. Full table with gas and signers: [Proof](https://laydays.vercel.app/proof), raw record in [`proof/runs/`](proof/runs).

The contract has 22 tests run with `npm run test:sol`: every happy path, every refusal, three fuzz properties, and two invariants (the ledger's token balance always equals funded minus paid minus refunded across all claims, and no claim is ever overfunded). The clock has unit and property tests run with `npm test`.

### Measured against what courts decided

Eight reported English judgments, opened and confirmed on the National Archives site and committed before they were run ([`proof/court-replay`](proof/court-replay)). No prompt was tuned on any of them.

| Case | Court | Laydays |
|---|---|---|
| [Tricon v MTM](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2020/700) | barred (no bills of lading) | **miss**: it passed an incomplete list |
| [Amalie Essberger](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2019/3402) | not barred (documents already given) | agreed |
| [The Adventure](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2015/318) | barred (port logs and timesheets) | abstained, clause names no documents |
| [Ocean Neptune](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2018/163) | barred | agreed |
| [Eagle Valencia](https://caselaw.nationalarchives.gov.uk/ewca/civ/2010/713) | notice invalid, laytime does not run | abstained |
| [Waterfront v Trafigura](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2007/2482) | barred (signed pumping logs missing) | agreed |
| [The Abqaiq](https://caselaw.nationalarchives.gov.uk/ewca/civ/2011/1127) | not barred (all documents arrived in time) | abstained, clause names no documents |
| [Trans Trade v Sebat](https://caselaw.nationalarchives.gov.uk/ewhc/comm/2026/950) | invalid notice, no waiver: laytime does not start | agreed |

**4 of 8 agreed, interval 22% to 78%.** Documents wrongly passed 1, wrongly flagged 0, abstained 3. Eight cases is a small sample, the interval says so, and the one miss points the dangerous way. Plain `gpt-6-luna`, Multipath, Kronos plus Multipath and Shadow Agent scored 3, 2, 4 and 4 of 8 on the same cases: a case or two apart, which is noise, so this test cannot say Multipath helps. The first five cases were run first; three more were found by searching the National Archives site (about 40 candidate judgments screened over four searches) and each was committed before it was run.

**A wider test with answers set by code.** Seeded generated voyages ([`lib/laytime/generator.ts`](lib/laytime/generator.ts)), 12 new seeds, 96 intervals. Rulebook version 1: 62 agreed (55% to 73%), 33 sent to a person, 1 wrong. Version 2, five rules drafted by SERV from version 1's failures and from four Reppo critiques and approved by the owner before they ran: 65 agreed (58% to 76%), 31 sent to a person, none wrong. The gain is within noise; fog closures rose from 7 to 12 of 12, and the two kinds the rules targeted stayed at 0 of 12 because our cause-clause check, not the rules, holds them. In 24 of the abstentions the model's effect was already right. Detail in [PROOF.md](PROOF.md).

**Reppo, before and after.** The same eight intervals (one per trap kind, lowest new seed, no picking) were ruled by version 1 and by version 2, and both rulings were sent to Reppo de-identified, without saying which was which: mean score 97.6 for version 1 and 100 for version 2, version 2 higher on 1 interval, 7 tied, version 1 higher on none (16 evaluations, 7,040 credits, all routed `ship` but one `review`). Read this carefully: Reppo scores sit at the ceiling for almost every item, so this measurement cannot separate the two versions. The one interval that moved was a clean wait that version 1 had ruled correctly but explained less completely (81, `review`) and version 2 explained fully (100, `ship`). It shows version 2 did no harm and may have helped, and no more than that.

**Published worked examples, to the cent.** Eleven legs from six worked examples on a public laytime guide ([source](https://www.handybulk.com/laytime-calculation-examples-demurrage-despatch-nor-and-charter-party-time-counting/)), each with its published answer, are reproduced by the clock to the minute and the cent in a test ([`proof/curated`](proof/curated)). They contain no exceptions, so they test the arithmetic and not the reading.

**Also measured:** the whole two-party flow runs in a browser against the live site with two wallets (8 steps, every one a real transaction); Lighthouse on the live landing page scores 99 performance, 100 accessibility, 100 best practices, 100 SEO; the SERV probe answers nine questions in [FINDINGS.md](FINDINGS.md).

**Measured over five full live voyages:** median 93 s, p95 117 s, token cost median $0.0207. **Not measured:** a court set larger than eight. Reppo was used as an outside evaluator of rulings and drove one rulebook change, which is measured above; whether that earns the Reppo track is left to the entrant.

The demo video is in the [launch post on X](https://x.com/0xkiddok/status/2122010353496101129). A recording of the guided tour is in [`docs/video/tour.webm`](docs/video/tour.webm).

## What is live, substituted, designed

| Part | State |
|---|---|
| SERV rulings on the demo voyage | **Live**, recorded run of 15 Nov 2026, request ids on every step |
| Laytime clock, citation checker, precedence | **Live**, pure code with tests |
| LaydaysLedger, signatures, refusals | **Live** on Base Sepolia |
| Funding with a USDC authorization | **Live**, test USDC |
| Relayer that pays gas | **Live**, capped, testnet key only, and every page also offers "send it from my wallet" |
| x402 paid ruling route | **Live**, one payment settled (linked above). It defaults to a plain model, because a Multipath cache miss is slow and billed beyond the visible tokens, which would cost more than the price |
| Reppo evaluation | **Live as advice**: the disputed ruling scored 98 and the statement 95, both routed `ship`, de-identified before sending. The feedback loop that changes the rulebook is not built, so the Reppo track is not entered |
| Time bar watch | **Live**: a daily scheduled route (`/api/cron/watch`). One run that nobody started is recorded (15 Nov 2026, 10:56 UTC, fired by `vercel-cron/1.0`) in [`proof/runs/watch-2026-11-15.json`](proof/runs/watch-2026-11-15.json) and shown in `/api/status` |
| Guided tour, dispute room, agents page | **Live** |
| Try your own log | **Live** behind caps: 3 rulings an hour per visitor, a daily dollar budget, a kill switch |

## Risk and money

The most anyone can lose is the funded amount of one claim, in test USDC. The server holds one capped testnet key that can pay gas and call the ledger's six public functions with signatures it cannot forge. It refuses to start off Base Sepolia. See [RISK.md](RISK.md).

## Run it

```bash
git clone https://github.com/0xkinno/laydays && cd laydays
npm install
cp .env.example .env.local   # then fill in SERV_API_KEY and the wallet addresses
npm run dev
```

```bash
npm test             # clock, precedence, timeline, property tests
npm run test:sol     # contract tests: unit, refusals, fuzz
npm run gen          # regenerate the compiled rulebook module from data/
npx tsx scripts/run-demo.ts       # rule the demo voyage against live SERV
npx tsx scripts/record-onchain.ts # record the onchain proof set (needs funded test wallets)
```

Environment names are in [`.env.example`](.env.example). Deploying: connect the repo to Vercel, set the same variables, and the build needs nothing else. There is no database and no blob store: state is onchain, and the charterer's link carries the owner's signature.

## Disclosures

- The people, companies and vessel in the walkthrough are invented for it, and are described in [MOMENT.md](MOMENT.md). The court cases and market figures are real and linked.
- The author is pursuing STCW maritime certification. No practitioner reply has been received yet, and none is invented here.
- AI coding assistants were used to write code. The author is the only author and committer of this repository.
- Built during the event, 2 to 15 November 2026.
- Testnet scale: money on this deployment is test USDC at one cent to one millionth of a USDC.

## Docs

[ARCHITECTURE](ARCHITECTURE.md) · [THESIS](THESIS.md) · [MOMENT](MOMENT.md) · [DESIGN](DESIGN.md) · [FINDINGS](FINDINGS.md) · [PROOF](PROOF.md) · [EVIDENCE](EVIDENCE.md) · [RISK](RISK.md) · [JUDGE](JUDGE.md) · [SDK_SURFACE](SDK_SURFACE.md) · [PROGRESS](PROGRESS.md) · [MILESTONES](MILESTONES.md)

## Licence

MIT.
