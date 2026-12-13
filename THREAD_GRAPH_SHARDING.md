# Expansion Round post (draft, not posted)

Numbers marked [fill] come from the console after the first real runs. Do not post before they are filled. The post must show the console and the graph submission: attach a screenshot of `laydays-rule` with its nodes, the Runs panel of one real run, and `/graphs` or the "Where the hours went" bar.

```
Laydays now runs on @openservai Graph Sharding.

A ship's waiting-time claim is ruled hour by hour against three rulebooks that disagree. Most of those hours never needed a model.

Graph Sharding splits the work into typed steps:
- Scripts: plain code, no model
- Decisions: Jev picks from fixed answers
- Agents: write or weigh, on the model each needs

Laydays is now four graphs: read the log, rule the hours, assemble the claim, answer the charterer.

The rule graph settles an hour by the charter party's own terms in code. Three Jev decisions read the rest, one per rulebook. A larger model sees only the hours where the rulebooks still disagree, and only suggests.

On the demo voyage, scripts settled [fill: share] of the hours. My own code recomputes the money from the graph's rulings and refuses any claim where the two clocks differ by a cent.

Every hour on a signed claim carries the graph run that ruled it, inside the statement signed on Base.

Live: laydays.vercel.app/graphs
Code: github.com/0xkinno/laydays
```
