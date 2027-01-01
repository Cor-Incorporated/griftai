---
title: 'Would a cutoff rule out our own tech lead?'
description: 'A hiring team across three countries checks the dates, sample size and work missing from Git before choosing a question for its shortlist interviews.'
who: 'International hiring teams'
problem: 'How do you shortlist people when their public records cover different kinds of work?'
lead: 'A spreadsheet would have dropped the team’s tech lead from consideration. Most of her recent work was missing from the columns.'
order: 4
publishedDate: 2027-01-01
---

## One percentage in a spreadsheet

A hiring team in Dublin, Toronto and Singapore needed a shortlist by Friday. Someone suggested a minimum percentage of changes that included tests in the same commit.

Mei, the tech lead, tried the rule on a public project of her own. She would have missed the cutoff. Her team often merged a failing test first so another developer could reproduce the bug.

## What the spreadsheet left out

Mei opened a Grift CLI summary a candidate had chosen to share. The recruiter read the dates aloud. The record covered one repository from January 2024 to November 2025.

Of 28 production code changes, zero included a test change in the same commit. The next figure showed 23 commits that changed tests without changing production code.

The team couldn’t tell from the counts which fixes those tests covered. They had no record of the candidate’s design reviews or incident calls, either.

## One question for every interview

Grift gives no score or ranking. The team removed the cutoff and went back to the experience required for the role. They chose the same opening question for every interview.

> Tell us about a bug that came back. How did you check the second fix?

Candidates could talk through an example from work, bring a personal project or use a sample bug the team supplied. Sharing a Git record was optional. Leaving it out carried no penalty.
