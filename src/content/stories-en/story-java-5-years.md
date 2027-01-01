---
title: 'What can I put next to “five years of Java”?'
description: 'An engineer applying for a remote role adds a specific test to an English résumé and makes clear which work came from a personal project.'
who: 'Engineers applying for remote roles'
problem: 'How do you describe your work when your employer’s repositories are private?'
lead: 'Ken could list every framework he had used. The hardest line to write in English was the one about how he checked his work.'
order: 2
publishedDate: 2027-01-01
---

## The example he was free to discuss

The remote job involved importing bank statements. Ken had worked on imports for five years, but the files, code and incident reports belonged to his employer.

Then he remembered the time his own budgeting app had counted his rent twice.

He opened his personal repository and ran Grift CLI on his laptop.

```bash
uv tool install grift-cli
grift me
```

After Ken confirmed which changes to count, the summary showed how often he changed tests alongside production code. It also counted commits that changed tests without changing production code. In the interactive menu, Ken chose `[2]` and then `[s]` to check the dates in the project table. He went back to Git and found the test he had added the evening before the fix.

## Two lines on an English résumé

Ken kept his job history under Employment. Under Personal projects, he wrote the two lines he wanted the interviewer to read.

> Built a Java importer for my household budget. Added a test that imports the same statement twice and checks that each payment appears only once.

He chose to share just those lines. In his interview, the engineer on the other end of the call asked, “What if you really did make two payments for the same amount?”

Ken drew two rows on a shared screen. The amounts matched. The transaction IDs were different. He could explain the test without opening a single file from work.
