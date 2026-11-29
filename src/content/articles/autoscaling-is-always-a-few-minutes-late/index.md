---
title: "Autoscaling Is Always a Few Minutes Late"
description: "When traffic outruns your servers, the extra requests wait somewhere, and your users feel every second of it."
date: "2026-11-29"
x: "https://x.com/fenillramoliya/status/2126972703735431574"
cover: "./cover.jpg"
coverAlt: "A red seven-segment display reading NOW SERVING 09600 on a dark wall, beside a paper queue ticket reading YOUR NUMBER 14400, 4,800 ahead, MON 09:04"
---
*When traffic outruns your servers, the extra requests wait somewhere, and your users feel every second of it. Follow one spike minute by minute and you can see where that wait comes from, why it outlasts the spike, and what each scaling technique changes for the person on the other end.*

Say you run an app where people upload expense reports. At 9:00 on a Monday, a company emails its staff and asks everyone to upload theirs before lunch. Within seconds your traffic triples, from 20 requests a second to 60.

Afterwards your dashboard tells a calm story. CPU climbed, the Auto Scaling group launched more EC2 instances, CPU settled. Nobody got paged.

Your users tell a different one. From about 9:01 to 9:10, the upload button spun for thirty seconds and then showed an error. Plenty of them clicked it again.

Both are true. The dashboard measures your servers, and your users measure how long they waited. To see why the two disagree, follow the requests your servers couldn't take right away. They sat in a line somewhere, and the time they spent there is all your users saw.

## Half busy looks like plenty of room

On a normal morning the app runs on five EC2 instances. Each runs four worker processes, and each worker handles one upload at a time. Together they can finish 40 uploads a second, and about 20 arrive, so the fleet is half busy. The other half is headroom: capacity you pay for in case you need it. The app waits 30 seconds for an answer before it gives up and shows an error.

That "half busy" is called utilization: what arrives divided by what the fleet can finish. The Auto Scaling group watches average CPU as a stand-in for it and adds instances when CPU passes a target you set. That works when requests mostly burn CPU. If yours mostly wait on a database or another API, every worker can be busy while CPU looks idle, and the policy never notices.

Half busy sounds like nobody should ever wait, but uploads don't arrive on a schedule. Four land in the same instant, then nothing for a moment, and the bunch queues behind itself even though the average is fine. The busier the fleet, the more often a bunch finds every worker taken.

Queueing theory has a standard model for this: random arrivals, random service times, and some number of workers pulling from one shared line (textbooks call it M/M/c, where c is the number of workers). The shape of its curve matters more than the formula. With a single worker, waiting stays modest for a while and then climbs steeply. At 90% busy, an upload takes about ten times longer than it would on an idle server. Put twenty workers on one shared line and the same 90% barely shows, because a bunch spreads across whoever is free.

![Chart: time in the system as a multiple of the time on an idle server, against utilization, for 1, 4 and 20 workers sharing a line. At 90% the values are 10x, 3.0x and 1.3x; every curve goes vertical at 100%.](./fig-1.jpg "With random arrivals, waiting grows slowly until utilization nears 100%, then sharply. More workers sharing one line push the bend to the right.")

Real traffic is lumpier than the model, since one slow query can hold a worker for seconds, so real curves sit higher. The surprise survives anyway: a big fleet can run fairly hot before waiting hurts. The main reason to keep headroom sits at the right edge of the chart, where every curve goes vertical. Below 100%, a line grows and shrinks around a typical length. Above it, the line only grows, and that's where Monday is headed.

## Above capacity, every second makes the line longer

At 9:00 the fleet falls a third short. The 20 uploads a second it can't take have nowhere to go but the line.

The fleet clears 40 a second, so each second of overload adds half a second to the wait. After a minute, a new upload waits 30 seconds before a worker even looks at it, which is exactly the app's timeout. From 9:01 on, every new upload times out, and that keeps happening until the line gets short again.

Where is this line, physically? Mostly in places nobody configured on purpose: the web server's backlog of accepted connections, a thread pool's internal queue, sockets the load balancer holds open while it waits for a reply. Every service has a queue. The choice is whether you designed yours and decided how long it's allowed to get.

## The fleet is 100% busy and helping almost nobody

Look at the workers at 9:03. They're flat out, CPU pinned, finishing uploads as fast as they can. But every upload they finish has waited more than 30 seconds, and its user has already seen the error. Nothing told the server the client left, so it does the work anyway and sends the reply to a closed connection.

Amazon's Builders' Library separates two things here. Throughput is every request the server handles. Goodput is the part handled correctly and soon enough for the client to use the answer. From just after 9:01 until about 9:10, throughput is at its maximum and goodput is close to zero. David Yanacek, who wrote that piece, compares a reply nobody is waiting for to a tree falling in a forest with no one around to hear it.

That's why the dashboard looked calm. Its metrics describe servers that worked hard and succeeded. The work was real; it arrived for people who had already left.

And people who leave come back. If half of them click again, demand climbs past 60 a second and the line grows faster still. Our Monday leaves retries out, so the real one would be worse.

## Capacity arrives at 9:06. Users feel it at 9:10.

The Auto Scaling group did its job. What it can't do is act on a spike before measuring it, and every step between "traffic went up" and "a new instance answers requests" takes time:

1. **The metric has to show the spike.** By default EC2 reports instance metrics every five minutes. Detailed monitoring brings that down to one minute, and target tracking, the usual policy type, can also use metrics published every few seconds.
2. **The policy has to see the rise last** long enough to act on it.
3. **The instance has to boot.** EC2 launches it, the OS starts, your app starts, and it has to pass the load balancer's health checks.
4. **It has to warm up.** A new instance can serve slowly while its caches and connection pools fill. AWS suggests five minutes as a starting value for the warmup setting.

How long the chain takes depends on your machine image, your app and your settings, so measure your own. Say ours takes six minutes end to end: at 9:06 the group doubles to ten instances, and the fleet can now finish 80 uploads a second.

You'd expect the errors to stop there. They don't, because six minutes of overload left a long line behind, and 60 uploads a second are still arriving. Only the surplus, 20 a second, goes toward the old line, the same rate at which it grew. So the line takes about as long to drain as it took to build. Users start getting answers inside 30 seconds again around 9:10, and the line is gone a couple of minutes later.

![Two-panel timeline from 9:00 to 9:15. Top: demand steps from 20 to 60 requests a second at 9:00, capacity from 40 to 80 at 9:06. Bottom: the wait for a new request rises to 120 seconds at 9:04 and falls back under the 30-second timeout at 9:10, reaching zero at 9:12.](./fig-2.jpg "New instances answer at 9:06, but the line they inherit drains only as fast as it grew, so new uploads keep timing out until 9:10.")

Add it up and every upload sent between about 9:01 and 9:10 failed, around 32,000 of them, on a morning when the servers never stopped working. A backlog shrinks only as fast as capacity exceeds demand. That's why scaling out by too little is so expensive, and why AWS designs target tracking to scale in gradually when traffic falls.

## Four places to put the excess

Each technique for handling a spike decides who absorbs the gap between demand arriving and capacity arriving. To see what each one costs, let's replay the same Monday and change one thing at a time.

**Have the capacity before you need it.** With eight instances running all the time instead of five, the spike never builds a backlog. Users notice nothing. You pay for it all day: at normal traffic the fleet runs about a third busy. If the spike is predictable, you can rent that capacity only around it, with a scheduled action for the 9:00 email you know about, or with predictive scaling, which forecasts the next two days from up to two weeks of history. Neither helps with a spike nobody saw coming.

**Make capacity arrive sooner.** Cut the reaction time from six minutes to three and the line peaks at half the height. Users recover by about 9:04, and about two-thirds fewer uploads time out than on the real Monday. The levers are faster metrics, a machine image (AMI) with your app already installed so boot doesn't mean installing packages, and warm pools, which keep pre-initialized instances stopped or hibernated beside the group so a scale-out can skip the slow part of boot.

A bigger step helps in a different way. Scale to 15 instances instead of 10 and the surplus that drains the line triples. Users recover by about 9:07, and about a third fewer uploads time out than on the real Monday. If you run on Kubernetes, note that the gap can show up twice. The Horizontal Pod Autoscaler checks every 15 seconds and new pods start quickly when nodes have room. When they don't, a node autoscaler such as Cluster Autoscaler or Karpenter has to launch EC2 instances, and you're back on instance time.

**Refuse some work at the door.** Cap how long a request may sit in line, say 5 seconds of work, and turn anything past that away immediately with an HTTP "busy" status (503 or 429) and a Retry-After header saying when to try again. Until capacity arrives, that turns away about one upload in three. Nobody times out. Everyone who gets in waits at most 5 seconds, and the moment capacity lands the system is healthy, because there's no backlog to clear. A refused user sees "busy, try again in a few seconds" straight away, which beats a 30-second spinner that ends in the same error. The cheapest version is a check before starting each piece of work: how long has this request already waited, and is anyone still waiting for it? Amazon describes doing exactly that when it pulls work off queues.

![Bar chart of failed requests out of 54,000: as configured 32,200 timed out; bigger step 21,500 timed out; faster scaling 10,600 timed out; refuse at the door 7,000 refused instantly and 0 timed out; headroom of 8 instances, no failures.](./fig-3.jpg "The same Monday spike with one change per row. Refusing work early beat every scale-out change tried here, and each of its failures was instant.")

**Change what the user is waiting for.** Look at what the person needs at 9:00. They need to know their file arrived. They don't need it processed inside the same request. So split the work: the upload request stores the file in S3, puts a message on an SQS queue, and replies "received" in milliseconds. A separate group of workers pulls from the queue at whatever pace it can manage. The wait still exists, but it has moved out of a hanging HTTP request into a queue you can see, and the user is no longer staring at it.

This one isn't on the chart, because it changes what counts as a failure. It's also the only option that changes the product itself, so let's look at it more closely.

## A queue turns "how busy are we" into "how far behind are we"

Once the slow work sits in SQS, the backlog stops being an invisible pile of sockets and becomes a number you can read. Little's Law turns that number into time. John Little proved in 1961 that, on average, the number of items in a system equals their arrival rate times how long each one stays. Flip it around: when the queue is steady, divide the backlog by how many messages your workers finish per second and you get what users care about, how long until their report is processed. You can show that on screen ("usually ready in about 2 minutes"), and you can scale on it.

AWS's guide to scaling on SQS does exactly that. Pick the longest delay you'll accept and divide it by how long one message takes; the result is how many waiting messages one instance can carry. Accept 10 seconds at a tenth of a second per message, and each instance can carry 100. When the backlog per instance goes past that, add instances. The same page warns against scaling on raw queue length, because a thousand waiting messages means one thing to a few workers and something else to a few hundred. SQS also reports the age of the oldest message, which is the user's wait measured directly.

A queue brings rules of its own:

- **A message can arrive twice.** When a worker takes a message, SQS hides it from other workers for the visibility timeout, 30 seconds by default. If the worker hasn't finished and deleted it by then, the message reappears and a second worker can pick it up. Standard queues also promise delivery at least once, not exactly once. Jobs need to be safe to run twice, and long jobs need a longer timeout.
- **Scaling in can kill a worker mid-job.** When the backlog clears, the group removes instances, and it doesn't know which ones are halfway through a long job. AWS's SQS scaling guide suggests turning on scale-in protection (a flag that tells the group not to terminate this instance) while a worker processes each unit of work, and turning it off between units.
- **A queue can hide overload for hours.** If workers fall behind, the queue grows and so does the age of the oldest message. A result that arrives tomorrow can be as useless as an error today, so decide in advance how old is too old.

## Retries multiply whatever the user feels

Queues and refusals both assume the client behaves. Clients retry, and a retry is a sensible thing for one client to do and an expensive thing for a struggling system to receive. Marc Brooker gives the arithmetic in the Builders' Library: if a request passes through five layers of services and each layer makes three attempts when the layer below fails, the database at the bottom can see 243 times the load. Under overload, the layers below are failing because they're out of capacity, so the retries land at the worst moment.

Four habits keep retries from piling up. Retry at one layer instead of every layer. Cap retries with a budget: the AWS SDKs use a token bucket for this, which allows retries while tokens remain and refills them at a fixed rate. Space retries out with exponential backoff plus random jitter, so a thousand clients don't all retry in the same instant. And for anything that changes state, send an idempotency key, a unique ID for the action that lets the server recognize a repeat, so a user who clicks "upload" twice gets one upload.

## The tier that can't autoscale sets your real capacity

Everything so far assumed that adding instances adds capacity. That holds until a request touches something that doesn't grow with the fleet, and Brooker's example already named the usual first one: the database at the bottom.

Each new instance opens its own database connections. On RDS for PostgreSQL the default connection limit is set by the database's memory, and a database with 4 GiB allows fewer than 450. If every worker keeps its own pool of connections, doubling the fleet doubles the connections it asks for. The scale-out that rescues the web tier can push the database past its limit at the worst possible moment, and adding more instances only makes it worse. RDS Proxy exists for this situation: it keeps a shared pool of database connections that many app instances reuse.

The same thing happens with anything you rent by the minute. If each upload calls a model API, your ceiling is the provider's rate limit. Anthropic, for example, sets limits per organization in requests, input tokens and output tokens per minute, and answers with a 429 and a retry-after header when you exceed them. More EC2 instances don't buy more tokens per minute. They only send more requests that get rejected.

So the whole system's capacity is the capacity of its narrowest tier, and the queue belongs in front of that tier. Let SQS hold the work, and size the workers that pull from it to what the database or the API can take.

## Where real traffic is messier

Our Monday treats every request as the same size, lets them arrive independently, and keeps them in one orderly line with no retries. Real traffic has heavy requests that hold a worker for seconds, arrivals that come in correlated waves, caches that make new instances slow and old ones fast, and clients that retry. Most of those make things worse, so treat everything above as the good case.

It also skips the hard parts of scaling state. Getting a database to take more writes (sharding, partitioning, choosing a key) is its own subject, and so are multi-region failover and Spot instances, which are cheaper because AWS can take them back.

## What to measure before the next spike

Four numbers about your own system cover most of it:

1. **How long users will wait** before they, or their client, give up. A line longer than this is serving ghosts.
2. **How long scaling takes**, from the first extra request to a new instance answering. Measure it with a load test.
3. **How much one instance really serves** per second at the latency you want.
4. **The limit of the tier you can't scale:** database connections, a provider's tokens per minute, a partner API's quota.

Until new instances answer, the only capacity you have is what's already running. So the headroom that keeps anyone from queueing is roughly how fast demand can climb multiplied by how long scaling takes. The first and third numbers tell you how big a line you can tolerate before refusing work at the door. The fourth tells you where the queue goes.

Next time the dashboard looks calm after a spike, pull up the age of the oldest request before you believe it.

## Sources

- [AWS, Scaling policy based on Amazon SQS (backlog per instance, scale-in protection)](https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html)
- [AWS, Target tracking scaling policies (metric intervals, high-resolution metrics, gradual scale-in)](https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html)
- [AWS, Configure monitoring for Auto Scaling instances](https://docs.aws.amazon.com/autoscaling/ec2/userguide/enable-as-instance-metrics.html)
- [AWS, Default instance warmup](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-default-instance-warmup.html)
- [AWS, Warm pools for Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-warm-pools.html)
- [AWS, How predictive scaling works](https://docs.aws.amazon.com/autoscaling/ec2/userguide/predictive-scaling-policy-overview.html)
- [AWS, Amazon SQS visibility timeout](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)
- [AWS, Amazon SQS standard queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html)
- [AWS, CloudWatch metrics for Amazon SQS (ApproximateAgeOfOldestMessage)](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-available-cloudwatch-metrics.html)
- [AWS, Amazon RDS quotas (default max_connections)](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Limits.html)
- [AWS, Amazon RDS Proxy](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html)
- [David Yanacek, "Using load shedding to avoid overload", Amazon Builders' Library](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/)
- [Marc Brooker, "Timeouts, retries, and backoff with jitter", Amazon Builders' Library](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [Kubernetes, Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)
- [Kubernetes, Node autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/cluster-autoscaling/)
- [Anthropic, API rate limits](https://platform.claude.com/docs/en/api/rate-limits)
- [John D. C. Little, "A Proof for the Queuing Formula: L = λW", Operations Research, 1961](https://ideas.repec.org/a/inm/oropre/v9y1961i3p383-387.html)
- The queueing curves use the standard M/M/1 and M/M/c (Erlang C) formulas. The Monday numbers come from a second-by-second simulation of the example app.
