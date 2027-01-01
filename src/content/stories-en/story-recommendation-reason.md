---
title: 'Which part of the checkout did she build?'
description: 'A recruiter rewrites a referral so a client can see what an engineer changed, what she told the recruiter and what still needs a conversation.'
who: 'Recruitment agencies'
problem: 'How do you explain what a candidate contributed to a team project?'
lead: 'The client had already read the résumé. What they wanted to know was who had fixed the duplicate orders.'
order: 1
publishedDate: 2027-01-01
---

## A line the recruiter couldn’t send

Priya had written “led the checkout redesign” in her referral. She called Ana before sending it.

“I worked on retries,” Ana said. “The checkout team had eight people. I’d hate to take credit for the whole thing.”

The client needed someone who could maintain the payments service when customers pressed Pay twice. Priya needed to explain how Ana had worked on retries.

## What Ana agreed to share

The store’s code was private. Ana had also built a small public booking service with a friend. She ran `grift me` on that project locally, read the summary and picked out a few details Priya could pass on.

The summary showed changes to server code and separate commits for tests on the booking service. It couldn’t tell Priya who had decided how the store should handle retries. Priya asked which change Ana remembered best.

> I sent the same booking twice and checked that the second request got the original reservation number. My friend wrote the mobile app.

## What went into the referral

With Ana’s permission, Priya sent the client a shorter introduction.

> Ana worked on payment retries at the store. She can walk you through a similar problem in a personal project. The Git history she shared covers the booking service. Ask her what happens if the first request succeeds but the customer never gets a reply.

The client now had a question for Ana. They still needed to ask who chose the retry policy at the store and what part she played in that decision.
