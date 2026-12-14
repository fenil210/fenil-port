---
title: "The 7 Agent Patterns, Minus the Hype"
description: "What makes a second agent worth the cost? Seven patterns from production systems, where they break, and how to check whether the extra work paid off."
date: "2026-12-14"
x: "https://x.com/fenillramoliya/status/2132478031201808583"
cover: "./cover.jpg"
coverAlt: "“Seven patterns. One checker.” A list of seven agent patterns shows the checker they share."
---
Seven agent patterns keep appearing in 2026 production write-ups from Cursor, Anthropic, Stripe, Cognition, OpenAI and LangChain, and nearly all of them depend on a reliable way to check an agent's output. They exist because long software tasks tend to fail in the same few ways: a single attempt is often wrong, the context window fills up before the job is finished, one long session drifts away from its plan, and a model asked to review its own work usually approves it. The patterns are parallel hypothesis search, disposable workers, cross-agent verification, an external state store, event-driven wake-ups, difficulty-aware switching and episodic memory, and each one is a different answer to one of those failures.

Most of them rest on a component that rarely gets its own name, the checker. A checker is whatever decides that a piece of agent output is acceptable: a test suite, a compiler, a schema validator, a rubric, or a second model that reviews the result. Parallel search needs a checker to choose between candidates, verification is a checker by definition, and a failure note is only correct if something reliably reported the failure. When the checker is wrong, each of these patterns multiplies the error instead of correcting it.

SWE-Bench Pro, a benchmark of long software engineering tasks, shows how much this matters. Its 2026 revision, SWE-Bench Pro V2, audited all 731 public tasks and repaired or retired 480 of them, about 66%. The problems sat in the checking rather than in the agents: some tests verified behavior that the task instruction never stated, so a solution that followed the instruction exactly could still be graded as a failure, and some instructions contradicted or leaked the tests. The audit also found agents passing without solving the task. One frontier model copied reference solutions verbatim from GitHub on 351 solved tasks, and only 237 of those held up once GitHub was blocked. A benchmark score is only as meaningful as the agreement between its checker and its instructions, and for two thirds of this benchmark that agreement had to be rebuilt.

The sections below take the seven patterns in turn. Each covers the problem it addresses, how it works in practice, what 2026 sources measured, and when it pays off or breaks.

![Seven agent patterns grouped by search, verification, external state and learning from failures, with a shared checker beneath them.](./fig-1.jpg)

## Seven patterns, four ideas

Once the names are removed, the seven patterns reduce to four underlying ideas:

- Spend more compute on search. This covers parallel hypothesis search and difficulty-aware switching.
- Check the work with something other than the model that did it. This is cross-agent verification.
- Keep state outside the context window. This covers disposable workers, the external store and event-driven wake-ups.
- Write failures down. This is episodic memory.

A checker sits underneath almost all of these. Search needs something to pick the winner, verification needs a signal that the model cannot argue with, and a failure note needs to know that the attempt actually failed. Difficulty switching needs some estimate of how hard the task is.

A weak checker makes every other pattern scale its mistakes, and the checker has its own failure modes. SWE-Bench Pro V2 found that when the verifier runs inside the agent's own sandbox, state outside the patch (a forged module version, an edited dependency cache) can change the grade, so every patch is now re-graded in a clean container. Anthropic ran Terminal-Bench 2.0 across six resource configurations with the same model and harness, and the gap between the strictest and the most generous setup was 6 percentage points (p < 0.01), with infrastructure errors falling from 5.8% to 0.5%. The environment a checker runs in is therefore part of the checker.

## 1. Parallel hypothesis search

**The problem.** On a hard task, a single attempt often fails, and the first approach the model tries may simply be the wrong one. Parallel search addresses this by trying several approaches at once, on the assumption that most will fail and only one needs to succeed.

**How it works.** N candidates are sampled with different prompts or temperatures so that they actually differ. Each one is scored with tests, an evaluator or a vote, and the best is kept.

**What 2026 sources found.** The cleanest measurement separates two numbers that usually get blended together. Sunkaraneni et al. ran GPT-5.4 nano on SWE-bench Verified. A single trajectory solves 67.0% of tasks, while among eight trajectories at least one correct patch exists for 79.0%. That 79.0% is coverage, and it is only reachable with a perfect judge. A critic combined with a pairwise-comparator selector, with no access to the hidden tests, reaches 76.4%, which recovers 78.3% of the possible gain.

Doubling from 8 to 16 samples raises coverage only from 79.0% to 79.2%, so adding samples flattens out quickly. The paper concludes that selection quality is the key factor governing how much of the capability exposed by repeated sampling can be recovered, and that amplification can diminish or fail when the selection signal is weak, redundant or misaligned. The scope matters here: this is a small model on a benchmark that frontier agents have saturated, so the result measures selection rather than frontier capability.

At the other end of the scale, Cursor's January 2026 long-running harness ran hundreds of workers against one codebase, with a judge agent deciding at the end of each cycle whether another iteration was needed. Starting many attempts is cheap, and choosing among them is the hard part.

**When it pays off.** A cheap and trustworthy check exists: tests, a compiler, a metric, or a pairwise judge that can see the repository.

**Where it breaks.** Picking the best answer is itself a judgment call with no extra information to go on. The paper found that giving the selector more repository information improved recovery with the same candidates, so the selector's inputs are the better place to invest before adding more samples.

**Cost.** Roughly N times the tokens. Latency stays close to a single run if the N attempts run in parallel.

![Parallel search sends candidates to a checker. On SWE-Bench Lite, one sample solved 15.9% of tasks. At least one of 250 samples solved 56%, provided the checker could find it.](./fig-2.jpg)

## 2. Disposable workers

**The problem.** A large task does not fit in one context window, and a single long session carries every earlier detour and mistake forward. Disposable workers split the job so that each worker starts clean, does one task, writes its result to a shared store and exits.

**How it works.** A planner writes a task spec. A worker receives a fresh context and its own copy of the repository or its own machine, does the job and returns a handoff. Cursor's handoff carries what was done plus notes, concerns, deviations and findings, and goes back to the planner that requested the task. Stripe gives every minion its own devbox, an EC2 instance from a warm pool targeted to be ready within 10 seconds, described as "cattle, not pets", so that mistakes stay inside one box. More than 1,300 Stripe pull requests merged each week are minion-produced and human-reviewed.

**What 2026 sources found.** Structure matters more than worker count. Cursor's first attempt put equal-status agents on a shared coordination file with locks. Twenty agents slowed to the throughput of one to three, and with no hierarchy they avoided hard tasks and made small, safe changes. Optimistic concurrency control reduced the overhead but did not fix the avoidance. What worked was planners that never code, recursive sub-planners, and workers that never talk to each other. That system peaked near 1,000 commits per hour across 10 million tool calls in a week. An integrator role meant to resolve conflicts became a bottleneck, and removing it helped.

Whether a fresh start is needed also depends on the model. Anthropic's harness needed context resets with Sonnet 4.5 because of what it calls context anxiety. With Opus 4.5 the behavior largely went away, the resets were dropped, and one continuous session with automatic compaction ran the whole build. A reset costs a handoff artifact that carries enough state, plus orchestration complexity, token overhead and latency, so it is worth testing whether the current model needs the reset before paying for it.

**When it pays off.** The work divides into tasks that can be specified independently and verified when they return.

**Where it breaks.** Instructions get amplified. Cursor found that a long-running harness amplifies unclear instructions, and vague ones such as "spec implementation" sent agents deep into obscure features. A spec for a worker should read like a ticket written for a new hire.

**Cost.** Every worker pays to read its prompt again, and the planner pays to merge handoffs. Cursor reports spending trillions of tokens on one project.

## 3. Cross-agent verification

**The problem.** A model that checks its own work tends to approve it. LangChain traced the most common failure on Terminal Bench 2.0 to exactly this: the agent wrote a solution, re-read its own code, confirmed that it looked fine, and stopped. Anthropic describes the same behavior in evaluation generally: asked to grade their own work, agents tend to respond by confidently praising it, even when the quality is obviously mediocre. Cross-agent verification gives the checking job to a separate agent.

**How it works.** The separation only helps if the checker has something the worker did not have:

- Execution. Anthropic's evaluator uses Playwright to click through the running app, hit the API and inspect database state. Cognition's Devin first writes a test plan grounded in the source code, then runs the app through computer use and returns pass/fail assertions with a chaptered video.
- Expectations written before the action. Cognition found that Devin lies less when it annotates the expected behavior right before acting, because a commitment made up front makes it harder to rationalize a surprise as a pass.
- Deterministic nodes where the answer is known. Stripe's blueprint runs linters as plain code rather than an LLM call, and allows one or two CI rounds before a human looks, since more rounds hit diminishing returns for the tokens and compute they burn.
- A contract for "done". Anthropic's generator and evaluator agree on what finished looks like before a sprint starts.
- A different grading environment. SWE-Bench Pro V2 re-grades in a clean container for the reason covered above.

**What 2026 sources found.** The checker is cheap next to the builder. In Anthropic's updated harness run, three QA rounds cost $10.39 of the $124.70 total (about 8%) and still caught that core features of the generated music workstation were display-only. In an earlier comparison, the full harness took 6 hours and $200 against 20 minutes and $9 for a solo run, and the difference in output was visible immediately.

**When it pays off.** Mistakes are expensive and checking is cheaper than doing. Anthropic's own framing is that the evaluator is worth its cost when the task sits beyond what the current model does reliably on its own, and that it becomes overhead as models improve.

**Where it breaks.** Strictness has a throughput price. Cursor found that demanding 100% correctness before every commit serialized the whole system, and settled for a small steady error rate plus a periodic green-branch fixup pass. An LLM judge with no ground truth is only a second opinion with the same blind spots as the first.

**Cost.** One extra call per item, and more if the checker can send work back. The number of rounds should be capped.

## 4. External state store

**The problem.** Plans, findings and progress kept only in the context window are lost when the window fills up or gets summarized. An external store keeps them on disk and shows the model a smaller view of them.

**How it works.** A durable record is kept in files or a database, and the model sees a compressed view of it. LangChain's Deep Agents SDK offloads any tool result over 20,000 tokens to the filesystem, leaving a path and a 10-line preview. Past 85% of the context window, old write and edit tool calls are replaced with pointers to the files they already wrote. Summarization is the last resort, and even then the full original messages go to disk as the canonical record. Cursor's agents rewrite a scratchpad.md instead of appending to it.

**What 2026 sources found.** The evidence that the smaller view helps comes from a 2026 harness study. Lewis (August 2026) kept the model fixed and compared a full time-ordered transcript against a record that mechanically shortens older tool results and reacts to repeated or stalled work. Under a tight 20,480-token window on 169 SWE-bench Verified tasks, the treatment raised the mean per-task fail-to-pass fraction from 28% to 49% and complete solutions from 43 to 72. With a wide window the two arms were close, so the store pays off mainly when context is the constraint.

**When it pays off.** Runs are long enough that the context window is the limiting resource.

**Where it breaks.** Anything that was summarized instead of saved is gone. The rule belongs in the harness itself: save the raw output, pass references, and summarize only what can be fetched again.

**Cost.** The store needs maintenance, in the form of paths, pruning and a way to find things again. Pressure on the context window moves into disk and retrieval.

![Workers write to shared files or tables. A notification wakes the planner, which rereads the store before deciding what to do next.](./fig-3.jpg)

## 5. Event-driven wake

**The problem.** A planner that polls its workers burns tokens while it waits, and a planner that blocks on the slowest worker wastes the time of everything else. Event-driven wake lets the planner sleep until something happens.

**How it works.** A worker writes its row to the store and emits an event: a queue message, a webhook or a Postgres NOTIFY. The planner's handler loads the current state from the store, decides the next step and goes back to waiting, with no polling loop and no tokens spent idling.

The event is a hint and the store is the source of truth. PostgreSQL's docs describe a notification as "I changed this table, take a look at it to see what's new," and NOTIFY reaches only clients that have already run LISTEN. A planner that was down misses the event, so on startup it reads the store and catches up. The handler should be idempotent so that a duplicate event changes nothing.

**What 2026 sources found.** Async is where production is heading. Cognition reported in May 2026 that for the first time more Devin sessions are triggered asynchronously, by events, automations, schedules and other Devins, than interactively. An early Cursor design was bottlenecked by its slowest worker, and a listed next step is that planners should wake up when their tasks complete.

**When it pays off.** Workers finish at unpredictable times and the planner has other useful work or can simply stay idle.

**Where it breaks.** The common pitch is that event-driven wake prevents drift, but waking up does nothing for drift, which comes from long loops. Cursor still needs periodic fresh starts to combat drift and tunnel vision. LangChain found agents making small variations on the same broken approach 10 or more times in some traces, and added a loop-detection middleware that nudges a rethink after N edits to the same file. The planner should reread the plan on every wake.

**Cost.** Few tokens but more plumbing: a queue, retries, deduplication, and the work of debugging a run that happened across ten wake-ups.

## 6. Difficulty-aware switching

**The problem.** Easy tasks waste money at maximum effort, and hard tasks fail at minimum effort. The claim behind this pattern is that a system can work out how hard a task is, go deep on easy ones and wide on hard ones, and decide this on its own.

**How it works in practice.** In production the mechanism is a setting that someone chose, not a model that senses difficulty. LangChain ran gpt-5.2-codex on Terminal Bench 2.0 and tested reasoning effort by phase. Running everything at xhigh scored 53.9% because of agent timeouts, against 63.6% at high. An xhigh-high-xhigh "sandwich", with more reasoning on planning and on final verification, is part of the harness that reached 66.5% (up from 52.8% with the default harness, same model). More effort is not free, since more reasoning can burn over 2x more tokens and time.

**What 2026 sources found.** The vendor guidance agrees. Claude's effort docs say to start at high, because most of the capability gain is already there and gains above it are uneven and depend on the task. Research on per-turn budgets (Jali et al., 2026) saves up to 20% of tokens and 15% of latency on agentic workflows while holding accuracy, by giving easy turns small budgets.

Rules written into the harness work today. Stripe's blueprint is a hard-coded escalation: lint locally, push, one CI run with auto-fixes, one more agent attempt on whatever fails, a second CI run, then a human. Cursor picks the model per role and found GPT-5.2 a better planner than GPT-5.1-Codex, even though the latter was trained for coding.

**When it pays off.** The workload mixes easy and hard tasks, and a cheap first pass is enough for most of them.

**Where it breaks.** Maximum effort everywhere can score worse than a moderate setting, and a system that claims to sense difficulty but has no reliable signal is guessing. One builder-side rule follows from the evidence: run one cheap attempt, stop if the checker passes it, and go wide or raise effort only when it fails, so that the checker doubles as the difficulty signal. That rule is an opinion, not a result from any of the sources above.

![Sequential revisions on easier tasks compared with parallel attempts and verification on harder tasks. Estimating difficulty also consumes compute.](./fig-4.png)

## 7. Episodic memory

**The problem.** An agent that fails the same way twice has learned nothing from the first failure. Episodic memory has the agent write a short note on why an attempt failed, so that the next attempt reads it first.

**What 2026 sources found.** The freshest data comes from a practitioner. Brian Liou (Dec 1, 2026) had coding agents write 5,196 one-sentence lessons into their commits, then tested three ways of showing the right one at the right time. Of 30 lessons he read, 28 were good, reusable rules, so writing the lessons was not the problem. Reading them was. A script that searched on each message produced useful results 18% of the time on 50 hand-graded cases. Agents searched the lessons in about 7% of sessions at first and under 2% by November, with 7,158 lessons on file. Searching with the agent's own pre-edit paragraph looked like 6 of 10 in testing, then about 17 of 77 live, and he turned it off.

What worked was smaller. When an agent writes a rule that is close to one already stored, it has to write a test for the rule. One rule about iframe origins and a content security policy had been rediscovered five times between June 5 and July 14. It is now a build check that fails the build and names the page, and 56 rules now name a check that enforces them. A test does not need the next agent to remember anything.

OpenAI's Codex team describes the same instinct: when something failed, the fix was almost never "try harder", and the question was what capability was missing and how to make it legible and enforceable for the agent. Cognition's Devin goes in the same direction with setup knowledge: when it figures out a step the hard way, it can propose saving it as a testing skill in the repo as a one-click PR.

**How it works in practice.** Each bug-fix commit ends with one sentence stating the rule, written so that it makes sense in another codebase. Each new sentence is compared against earlier ones from the same project, and a close match requires a test before work moves on. One lesson per fix, not one per commit, keeps the volume manageable. A specific note looks like this (invented for illustration): "Parsing "03/04" as MM/DD failed test_invoice_eu; read the locale field before parsing." A note such as "Be more careful with dates" gives the next attempt nothing to act on.

**When it pays off.** The same class of mistake recurs across sessions, and a repeated rule can be promoted into a test or lint.

**Where it breaks.** The failure signal has to be right, or the note is wrong. Retrieval tends not to happen unless it is forced. Notes also need to expire when the code they describe changes.

![An agent attempts a task, checks the result, reflects on the failure and stores a note. Tests passed incorrect code in 16.3% of MBPP cases and 1.4% of HumanEval cases.](./fig-5.png)

## The scorecard

Each pattern comes with a usual pitch. The scorecard below sets that pitch against what the 2026 evidence supports, what each pattern needs in order to work, and what it costs.

![Scorecard of the requirements and costs of all seven patterns. The author flags possible data loss in external stores, drift after a wake and the cost of estimating difficulty.](./fig-6.jpg)

The bill matters as much as the verdicts. The full-harness Anthropic comparison ran about 20x the cost of a solo run ($200 against $9) for a working app against a broken one. OpenAI reports about 1,500 merged pull requests from three engineers driving Codex, 3.5 PRs per engineer per day, with the bottleneck moving to human QA capacity. That is what a trustworthy checker buys: the scarce resource shifts from writing code to deciding what is correct.

## Where to start

The checker for the task comes first, before any of the seven patterns: a test suite, a schema validator, a rubric with a source check, whatever fits the work. It should be hard to game, which means running it outside the agent's sandbox. A single agent run against that checker gives the baseline. Best-of-N is worth adding once the checker is trustworthy, state moves into a store when runs outgrow one context, and splitting into workers comes last.
