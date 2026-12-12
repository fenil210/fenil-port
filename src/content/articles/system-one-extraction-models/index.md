---
title: "System One Extraction Models"
description: "Cloudflare’s Clairic launched with no output tokens. A month later, it was generating tokens again. What changed, and when does it beat asking an LLM for JSON?"
date: "2026-12-07"
x: "https://x.com/fenillramoliya/status/2129979935737721091"
cover: "./cover.jpg"
coverAlt: "The words “Reading is not reasoning” beside four extracted fields showing order A-88412, 701.10 paid, 11 days since delivery and a missing tracking number."
---
*A lot of our LLM calls aren't asking the model to think. They're asking it to read: what's the invoice total, when was this delivered, how many days late is it. @Cloudflare built a model just for that job. Here's how it works, and why the most interesting part is what they changed a month after launch.*

Quick context first.

In September, TypeSafe released Jev and called it a System One model. The name comes from Kahneman's Thinking, Fast and Slow. System One is fast and intuitive. System Two is slow and deliberate. LLMs are System Two: they reason, write and generate one token at a time.

Jev was a decision model. You give it some state and a list of questions with fixed answers, and it returns a probability for each answer. Cloudflare followed on Oct 1 with their own decision models, Clef and Clef-flash.

Then on Oct 19 they shipped something different. Clairic, a System One extraction model.

## The problem it goes after

If you've built anything with agents, you've written this prompt:

"Return the invoice number, vendor and due date as JSON."

It works most of the time. The trouble is the other times.

The JSON comes back broken. A digit gets misread while it's being generated. A field gets a plausible value that isn't in the document at all. And once a value comes back, you can't point to where in the source it came from.

So we build pipelines around it. Parsing, schema validation, retries, spot checks. And we pay for reasoning and output tokens on every field of every document.

Cloudflare's framing is simple. Most model tasks want one of three kinds of output:

- a number or a typed value: Clairic
- a choice from a fixed set: Clef
- open-ended text: an LLM

Their one-liner for the pipeline is worth keeping:

Extraction models turn raw input into typed values, decision models turn values into decisions, and LLMs turn decisions into words.

![Clairic extracts order and damage details from an email. Clef uses them to choose a resolution, then a language model writes the customer’s reply.](./fig-1.jpg "Three boxes: Clairic returns typed values in 0.46 s, Clef picks refund or repair in 0.22 s, an LLM writes the reply in 18.6 s.")

## What a request looks like

You send a state (the text, plus up to four images) and a map of typed fields. Each field has a name, a type and optional plain-language instructions.

Here's Cloudflare's own example. A support email:

"Hi, order A-88412 arrived on Sept 28, 2026 with a cracked screen and a dented corner. I paid $649.00 plus $52.10 tax. It's now Oct 9, 2026 and I'd like this fixed or refunded. Thanks, Dana"

And the request:

```javascript
const { answers } = await env.AI.run("@cf/cloudflare/clairic", {
  state: email,
  fields: {
    order_id: {
      type: "text",
      instructions: "Order number",
    },
    delivered_on: {
      type: "date",
      instructions: "Delivery date",
    },
    amount_paid: {
      type: "number",
      decimals: 2,
      unit: "USD",
      instructions: "Total paid including tax",
    },
    days_since_delivery: {
      type: "duration",
      unit: "days",
      integer: true,
      instructions: "Days from delivery to the date the customer wrote",
    },
    damage: {
      type: "list",
      items: "text",
      instructions: "Each kind of damage described",
    },
    tracking_number: {
      type: "text",
    },
  },
});
```

What comes back is where it gets good:

- order_id is "A-88412", with its character offsets [10, 17] in the email.
- amount_paid is 701.1. That number isn't written anywhere. The model added price and tax.
- days_since_delivery is 11, worked out from two dates.
- damage is two exact spans, "cracked screen" and "dented corner".
- tracking_number is null. There isn't one. The model's best guess was "$52.10", with confidence 0.42 and p_null 1, so the value came back null.

That last one is my favourite. An LLM asked for a tracking number tends to hand you something that looks like one. Clairic hands you null plus a number telling you how sure it is that the value isn't there.

Every scalar answer carries confidence and p_null. Estimates and forecasts come back as a distribution: a median and an 80% interval. Outputs always match the declared type, and dates come back in ISO form.

## Why one pass was the whole pitch

To see why this is fast, you need one bit of inference basics.

An LLM call has two phases. Prefill reads your whole prompt in parallel. The GPU is good at that. Decode writes the answer one token at a time, and every step waits on the one before it. That's the slow part, and it's why output tokens are priced higher. TypeSafe's launch table puts output at roughly 5x the price of input.

A JSON answer is a lot of decode steps. Braces, quotes, keys, the values, maybe a reasoning trace before all of it.

The October Clairic skipped decode entirely. One forward pass over the input, every field answered in parallel, no output tokens. Billing was input only, $0.10 per million tokens. Cloudflare said asking for thirty fields cost about the same as asking for three.

They didn't publish the preview's internals. Their Clef post does describe the sibling design: a Qwen backbone does a prefill-only pass, then a trained head scores the valid answers in parallel. My guess is the preview worked the same way. Text answers would be pointers to start and end positions in the input, numbers would come from typed heads.

## Then they changed it

On Nov 18, Cloudflare released an updated Clairic plus a smaller Clairic-flash.  Clairic is 27B, built on Qwen3.8-27B. Clairic-flash is 9B, built on Qwen3.5-9B. One detail I didn't expect: the preview endpoint everyone tested in October was the 9B model.

And this is the line almost nobody quoted:

"For ordinary text and number extraction fields, we now use parallel slot autoregressive generation instead of a single forward pass."

So Clairic generates tokens again.

Each field gets its own slot. It writes its value token by token and stops at its own end marker. All the slots advance together in the serving batch. Estimates, forecasts, durations, calculated dates and arithmetic still go through special trained heads.

![An LLM writes the JSON one token at a time. The October preview extracts all values in one pass. The November version generates each field in its own parallel slot.](./fig-2.jpg "Three timelines comparing token-by-token JSON output, a single forward pass, and per-field parallel slots.")

Why do that? Cloudflare's answer is accuracy, and their own evals show a big jump:

- Tracked customer assertions: preview 1,033/1,263, new Clairic 1,263/1,263
- Synthetic receipt fields in text and images: preview 369/576, new Clairic 576/576
- Image reading errors on their internal benchmark: 207 down to 0

![Clairic 27B gets 335 of 336 fresh text fields, 221 of 226 mixed-input fields, 1,263 of 1,263 customer assertions and 576 of 576 synthetic receipt fields correct.](./fig-3.jpg "self-reported Cloudflare evals")

My read on why: a pointer into the text can only return characters that are already there. A number printed on a crumpled receipt photo has no characters to point at. Writing out a value token by token is just the more natural way to read it. That part is my inference, not theirs.

The latency stayed low because these values are short. An order ID is a handful of tokens, a long way from a full JSON object with a reasoning trace in front of it. Cloudflare's self-hosted numbers, p50 for the full HTTP response:

- Text fields: 358 ms on Clairic, 155 ms on Clairic-flash
- Image fields: 453 ms and 305 ms

They also kept input-only pricing. In their words, "we eat the cost of the output token generation."

I like this more than the original. They shipped a pure idea, watched where it broke, and walked part of it back. The API contract didn't move: typed fields, spans, confidence and p_null are all still there. What changed is the machinery under the contract, which is how it should work.

## The fine print I'd actually check

A few things worth knowing before you wire this into anything.

**Fields aren't free anymore.** The current docs say each text field gets its own pass, other fields share one, and every pass re-reads the full state. Their docs example: 61 state tokens, 472 schema tokens, 655 input tokens billed, 3 passes. On short inputs your field definitions are most of the bill. On long documents, every extra text field re-bills the document. It's still cheap, but "asking for thirty fields costs about the same as asking for three" was a preview claim. Watch usage.passes.

**Pricing changed on Dec 1.** The launch promo ended. Clairic (27B) is now $0.24 per million input tokens and Clairic-flash (9B) stays at $0.10.

**Type-safe isn't the same as correct.** Cloudflare says it plainly: "The architecture makes every answer well formed, not necessarily correct." The model card also says schema constraints are enforced with xgrammar during generation, the same constrained-decoding approach used for structured outputs elsewhere. You can't get a malformed date. You can get the wrong date.

**The evals are self-reported.** Cloudflare says so and calls them "directional guidance." There's no public extraction benchmark yet. Two of their four internal sets now sit at 100%, which tells me those evals are saturated more than it tells me the model is done.

**Multi-step math was weak.** At launch, Cloudflare said one- and two-step arithmetic was reliable, while longer chains and sums across many table rows were not. The November version added a trained head for arithmetic, but they haven't published new numbers on long chains. Their October advice still holds for me: have Clairic predict the value and let code do the math.

## Estimates and forecasts

This part gets less attention than it deserves.

Ask an LLM to estimate something and you get one number. Your code can't tell a confident $180 from a guessed $180.

Clairic returns a distribution inside the bounds you declare. In the launch post's home-price example it read five comparable sales and returned a median of $415,000 with an 80% range of $370,000 to $470,000.

The forecasting test is interesting. Every morning for 21 days, they gave Clairic the real count of people screened at US airport checkpoints so far and asked for the next day. It was off by 3.3% on average. 17 of the 21 actual counts landed inside the 80% interval, close to what an honest 80% interval should do.

The misses are the useful part. Three of the four misses fell on the Columbus Day weekend. The model learned the weekly rhythm from the numbers alone, but it had no way of knowing about a holiday the series didn't show.

Cloudflare is clear that this isn't a replacement for a time-series model trained on your data. I'd use it for rough, low-stakes forecasts where an interval is more useful than a point.

## Where I'd start

Don't rebuild your agent around this.

Pick one structured-output call that runs thousands of times with the same shape. Invoice totals, ticket fields, dates out of emails. Run Clairic beside your current LLM call and log both. Then route on the numbers it gives you:

```javascript
const a = answers.amount_paid;

if (a.value === null || a.p_null > 0.5) {
  askForMissingInfo();
} else if (a.confidence < 0.99) {
  sendToReview(a); // A human looks at it
} else {
  autoApprove(a.value); // Code does any further math
}
```

The thresholds there are placeholders. Tune them on your own data, the same way you'd tune a decision threshold for an eval.

The bigger idea is the one I keep coming back to. We spent years making every kind of intelligence come out as text, then wrote parsers to turn the text back into values. Clairic skips the round trip.

And the funniest part is that the model that made "no output tokens" its whole pitch now writes tokens again, for accuracy. That's fine. The idea was never "no tokens." It was "typed answers your code can trust a little more than a string." That part stayed.

If you've tried Clairic-flash locally or on Workers AI, I'm curious where it broke for you. Tables? Long PDFs? :)
