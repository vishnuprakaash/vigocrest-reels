# Batch task (run by the scheduled Claude task on Sunday and Wednesday)

Vishnu, 2026-12-16: specs are written twice a week instead of every morning, to save Claude usage.
Sunday's run writes Monday to Wednesday; Wednesday's run writes Thursday to Sunday.
Each reel still renders on its own posting day (`.github/workflows/reel.yml` morning schedule), is sent to
Telegram that morning for review, and posts itself at 7:30 PM IST. Your job is the specs plus the topic logs.

`pipeline/DAILY_TASK.md` stays the rulebook for one reel: follow its steps 1-7 for every date below, with the
changes listed here. Where this file and DAILY_TASK.md differ, this file wins.

## Which dates

Let T = today's date in India (Asia/Kolkata).
- Sunday run: T+1, T+2, T+3 (Mon, Tue, Wed).
- Wednesday run: T+1 .. T+4 (Thu, Fri, Sat, Sun).
- Any other day (a manual or catch-up run): every date from T+1 up to and including the next Wednesday or Sunday.
- Also include T itself if `specs/<T>.json` is missing and it is before 5 PM IST (a catch-up: it renders on push
  in about 20 minutes and posts at 7:30 PM). Write T first in that case, before anything else.
- Skip any date whose `specs/<date>.json` already exists on `main`. If every date is done, stop and push nothing.
- Check: `ls specs/` after the run must show a spec for every date from T+1 (or T) to the end of the batch.
  `reel.yml` warns on Telegram each morning if today or the next 2 days have no spec.

Work through the dates in order, oldest first.

## Once per batch (not per reel)

- **Scout once** (DAILY_TASK step 2): find enough fresh candidates for the whole batch, about 3 per reel being made,
  more if `need_to_scout` > 0. Aim at the pillars of the batch's dates and at thin pillars/segments. Log every
  candidate in `topics/scouted.jsonl` with today's date, as before.
- **Relevance check** (DAILY_TASK "Relevance check"): give every candidate a 0-5 business relevance score as you scout
  it, and score anything in `needs_relevance_score`. Only 3+ is queued or made; lower is dropped or reframed first.
  If a date's pillar has no topic at 3+, scout more for that pillar rather than using a weak one.
- **Stale re-check**: if any batch date is the 1st of a month, run `python pipeline/topics.py today --date <that date>
  --all-stale` and re-check everything it lists. Otherwise re-check what `recheck_stale_topics` lists for the first date.
- **Timely topics**: a topic tied to news, a deadline or a rate change goes on the EARLIEST matching date in the batch.
  Don't schedule anything whose facts could change before its posting date unless it is said in a way that will
  still be true then.

## For each date D (in order)

1. `python pipeline/topics.py today --date D` (pillar, language, segment gaps). It counts the reels you already
   added for earlier dates in this batch, so the segment rotation stays correct.
2. Pick the topic (DAILY_TASK step 3, relevance 3+ for the chosen segment), fact-check with 2 sources (step 4), write `specs/D.json` (step 5).
   Cover colour: alternate with the spec for the day before D (which may be one you just wrote).
3. Check it (step 6): `--check` must print `spec ok`; run the preview and look at the sheet.
4. Ship it: `python pipeline/topics.py use <id> --date D ...` (step 7), then `python pipeline/topics.py check`.
   Commit `specs/D.json` and `topics/` with the message `Reel D: <title>` and push to `main` right away,
   one commit per reel, so finished reels are kept even if the run stops early.

## Never repeat a topic

`topics/used.jsonl` is the history of every reel (date, id, pillar, segment, title). `topics/scouted.jsonl` is
the history of every candidate looked at. Before queuing or picking a topic, check both: never reuse an id in
used.jsonl, and don't re-queue a topic dropped in scouted.jsonl unless the reason for dropping it no longer holds.
Also avoid a different id that tells the same story for the same segment (same company, same rule, same numbers).
`topics.py check` blocks reused ids; the "same story" check is yours.

## Finish

End with one short line per date: date, pillar, segment, title, relevance score and its angle. Then list anything you softened or couldn't verify.
If something blocks you, keep the reels already pushed, push nothing half-checked, and say plainly which dates are
still missing and why.
