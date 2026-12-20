# Daily task: the rules for making one reel

Since 2026-12-16 reels are written in batches on Sunday and Wednesday: see `pipeline/BATCH_TASK.md`, which uses
the steps below for each date. Use this file alone only for a single manual reel.

You are making today's @vigocrest reel: one true business or money story for Indian small business owners,
told like a friend telling a story, never a list of tips. Pushing `specs/<date>.json` to `main` renders it,
sends it to Telegram and runs the Instagram dry-run. It posts itself at 7:30 PM IST. Your whole job is a correct,
well-researched spec plus the topic logs. Use today's date in India (Asia/Kolkata), format YYYY-MM-DD.

0. **Already done?** If `specs/<date>.json` already exists on `main`, stop and push nothing.

1. **Today's plan.** Run `python pipeline/topics.py today`. It gives the pillar (fixed by weekday), the language
   (Hinglish 5 days a week; English on Wednesday and Saturday), segments ordered by how long they've waited, the queue state and candidate topics.
   Weekly rotation (since 2026-12-24): Mon story, Tue tips, Wed ₹10 math and How giants fell on alternate weeks,
   Thu tips, Fri What would you do?, Sat tips, Sun money mistake/habit. Tips reels (dream-selling, pricing, customer
   psychology, small growth tricks) are still told through one real example, never a bare list. Segments: shops, fnb (restaurants, cafes, cloud kitchens, street food, caterers),
   home, services, professionals (doctors, CAs, lawyers, architects, consultants), freelancers (and solo businesses),
   makers (small manufacturers, traders, D2C).
   **Segment rule:** tell today's story for the segment that has waited longest. If `must_pick_segment` is set, you must
   use it. Over any 7 days at least 5 segments get a reel, and no segment goes 10 days without one. The same story can
   be told for different segments (44ADA for a doctor one week, for a freelance designer later), but never repeat a
   topic id that is in `topics/used.jsonl`.

2. **Scout (every day, not just when the queue is low).** Use web search to find 3-5 fresh candidates, more if
   `need_to_scout` > 0, aiming at the pillars and segments the queue is thin on (`queue_by_pillar`, `queue_by_segment`).
   Favour things a small business owner can use the same day: new RBI, GST, income tax, MSME or scheme changes
   (official sites: rbi.org.in, cbic-gst.gov.in, gst.gov.in, incometaxindia.gov.in, pib.gov.in, msme.gov.in, npci.org.in),
   recent Indian business news (Business Standard, Economic Times, Mint, The Hindu BusinessLine, Moneycontrol), plus
   evergreen Indian business stories, real rises and falls, and pricing or customer psychology examples.
   For every candidate, append one line to `topics/scouted.jsonl`:
   `{"date", "id", "title", "pillar", "segments", "origin": url, "decision": "queued"|"dropped", "reason"}`.
   Drop anything you can't confirm in 2 independent reliable sources, anything already in used.jsonl or the queue,
   party politics, religion and caste, and rumours. Queue the rest in `topics/queue.json` (same fields as existing
   entries: id, pillar, segments, hook (8 words max), story, sources [{title, url, checked}], added, checked,
   status `ready` when 2 independent sources are confirmed, else `needs_check`, timely true/false, origin) and write
   `topics/sources/<id>.md` (both sources, the exact claims each supports, date checked).
   Keep the queue at 15+ topics with at least 2 per pillar and 2 per segment. Time-sensitive topics (`timely: true`)
   go first when their pillar comes up.
   **On the 1st of the month** (or when `recheck_stale_topics` lists ids): re-check queued topics older than 30 days,
   since rates, prices and scheme terms change. Update `checked`, fix or drop them, and log drops in scouted.jsonl.

3. **Pick today's topic.** From the queue for today's pillar, take the best fit for the chosen segment. Prefer
   `timely`, then `ready`. If nothing fits, use a scouted topic you just confirmed. Score it 1-5 on: same-day
   usefulness, story pull (does the hook stop a thumb?), relevance to the segment, visual potential, verifiability.
   Put the scores in `_fact_check_notes`.

4. **Fact-check with 2 sources.** Every number, date, name, price and rule in the script must be confirmed by 2
   independent reliable sources (official site + reputable outlet is ideal; two pages that copy each other count once).
   Open them today. If a claim is shaky, soften or drop it ("about", "nearly", "reported"). Rules and rates: quote the
   current one from the official site. For ₹10 math reels, input prices must be real and checked today, and the reel
   says it's a worked example. Update `topics/sources/<id>.md` with both sources and the claims each supports.

5. **Write the spec** exactly as `pipeline/spec_guide.md` describes.
   - Format: hook (0-3 s, 8 words max: a surprising number, a tension or a question), the why (why this matters to
     a <segment> owner today, 1-2 lines), the story in time order with a turning point where each line answers the
     question the last one raised, the lesson (one clear takeaway or action for today), then the reel ends on its own
     with the vigocrest end card (don't write a sign-off line).
   - 12-18 lines, 170-220 words, 65-85 s. Flow first: never cut a connecting step just to save seconds.
   - Speak to the chosen segment: name their world (a kirana, a cloud kitchen, a CA's office, a home baker) in the
     why and the lesson, and set the diorama/character there.
   - Hinglish days: lines are `{voice, caption}` objects (Hindi in Devanagari for the voice, Roman Hinglish captions).
     Names always go to the voice in native script (Devanagari for Indian names), never guessed spellings.
   - Recurring characters (Ramesh, Priya) are allowed when they fit, not required.
   - 8-12 scenes, at least 4 different kinds, never the same kind twice in a row, each kind at most 3 times, and
     the picture always shows what the line is saying at that moment (no number before it's spoken).
   - Cover: 3-5 words, honest, alternate cream/forest with yesterday's cover.
   - Caption 2-4 short sentences + a question or save/share nudge; 6-8 hashtags (#smallbusiness #vigocrest + topic tags);
     no link (the site isn't promoted yet).

6. **Check it yourself before pushing.**
   - `python pipeline/make_reel.py specs/<date>.json --check` must print `spec ok` with no warnings you can fix.
   - `python pipeline/preview.py specs/<date>.json` and look at `out/<date>-preview/sheet.jpg`: no overlapping text,
     nothing off-screen, no empty-looking scene, each scene matches its line, scene types genuinely varied.
     (Needs `cd studio && npm ci` once; set `REMOTION_BROWSER` to a local Chrome if Remotion can't download one.)
   - Read the script aloud in order: does each line follow from the last? Is every name in native script for the voice?
     Would a busy <segment> owner understand it on first hearing?

7. **Ship it.** Run `python pipeline/topics.py use <id> --date <date> --segment <segment> --language <en|hinglish>
   --title "<title>" --spec specs/<date>.json` (moves it from the queue to used.jsonl and rebuilds coverage.md).
   Then `python pipeline/topics.py check` must pass. Commit `specs/<date>.json` and everything under `topics/` with the
   message `Reel <date>: <title>` and push to `main`. Never commit `out/`.

If something blocks you (no web search, the push is refused, you can't confirm the facts), stop and say so plainly in
your final message instead of pushing a half-checked script.
