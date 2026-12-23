# Daily task: the rules for making one reel

Since 2026-12-16 reels are written in batches on Sunday and Wednesday: see `pipeline/BATCH_TASK.md`, which uses
the steps below for each date. Use this file alone only for a single manual reel.

You are making today's @vigocrest reel: one true business or money story for Indian small business owners,
told like a friend telling a story, never a list of tips. Pushing `specs/<date>.json` to `main` renders it,
sends it to Telegram and runs the Instagram dry-run. It posts itself at 7:30 PM IST. Your whole job is a correct,
well-researched spec plus the topic logs. Use today's date in India (Asia/Kolkata), format YYYY-MM-DD.

0. **Already done?** If `specs/<date>.json` already exists on `main`, stop and push nothing.

1. **Today's plan.** Run `python pipeline/topics.py today`. It gives the pillar (fixed by weekday), the language
   (always Hinglish, every day), segments ordered by how long they've waited, the queue state and candidate topics.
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
   `{"date", "id", "title", "pillar", "segments", "origin": url, "relevance", "decision": "queued"|"dropped", "reason"}`.
   Score every candidate with the **Relevance check** below BEFORE researching it further, and log the score even
   when you drop it. Drop anything scoring 0-2 that you can't honestly reframe, anything you can't confirm in
   2 independent reliable sources, anything already in used.jsonl or the queue, party politics, religion and caste, and rumours. Queue the rest in `topics/queue.json` (same fields as existing
   entries: id, pillar, segments, hook (8 words max), story, sources [{title, url, checked}], added, checked,
   status `ready` when 2 independent sources are confirmed, else `needs_check`, timely true/false, origin, relevance) and write
   `topics/sources/<id>.md` (both sources, the exact claims each supports, date checked).
   Keep the queue at 15+ topics with at least 2 per pillar and 2 per segment. Time-sensitive topics (`timely: true`)
   go first when their pillar comes up.
   **On the 1st of the month** (or when `recheck_stale_topics` lists ids): re-check queued topics older than 30 days,
   since rates, prices and scheme terms change. Update `checked`, fix or drop them, and log drops in scouted.jsonl.

3. **Pick today's topic.** Score anything listed in `needs_relevance_score` first. `candidates` only shows topics
   scoring 3+; never make one below that, even if the pillar or segment is thin (scout a better one instead).
   From the queue for today's pillar, take the best fit for the chosen segment. Prefer
   `timely`, then `ready`. If nothing fits, use a scouted topic you just confirmed. Score it 1-5 on: same-day
   usefulness, story pull (does the hook stop a thumb?), visual potential, verifiability. Also re-check the 0-5
   relevance score for the segment you chose.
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
   - The why and the lesson must carry the topic's `relevance.angle`: what this owner does differently in the business.
   - 12-18 lines, 170-220 words, 65-85 s. Flow first: never cut a connecting step just to save seconds.
   - Speak to the chosen segment: name their world (a kirana, a cloud kitchen, a CA's office, a home baker) in the
     why and the lesson, and set the diorama/character there.
   - **100% Hinglish** (Vishnu, 2026-12-23): voice, captions, on-screen text, cover and Instagram caption. No English reels.
     Lines are `{voice, caption}` objects (Hindi in Devanagari for the voice, Roman Hinglish captions).
     Names always go to the voice in native script (Devanagari for Indian names), never guessed spellings.
   - Recurring characters (Ramesh, Priya) are allowed when they fit, not required.
   - 8-12 scenes, at least 4 different kinds, never the same kind twice in a row, each kind at most 3 times, and
     the picture always shows what the line is saying at that moment (no number before it's spoken).
   - Cover: 3-5 words in Roman-script Hinglish (title and tag), honest, alternate cream/forest with yesterday's cover.
   - Caption in Roman-script Hinglish, 2-4 short sentences + a question or save/share nudge; 6-8 hashtags (#smallbusiness #vigocrest + topic tags);
     no link (the site isn't promoted yet).

6. **Check it yourself before pushing.**
   - `python pipeline/make_reel.py specs/<date>.json --check` must print `spec ok` with no warnings you can fix.
   - `python pipeline/preview.py specs/<date>.json` and look at `out/<date>-preview/sheet.jpg`: no overlapping text,
     nothing off-screen, no empty-looking scene, each scene matches its line, scene types genuinely varied.
     (Needs `cd studio && npm ci` once; set `REMOTION_BROWSER` to a local Chrome if Remotion can't download one.)
   - Read the script aloud in order: does each line follow from the last? Is every name in native script for the voice?
     Would a busy <segment> owner understand it on first hearing?

7. **Ship it.** Run `python pipeline/topics.py use <id> --date <date> --segment <segment> --language hinglish
   --title "<title>" --spec specs/<date>.json` (moves it from the queue to used.jsonl and rebuilds coverage.md).
   Then `python pipeline/topics.py check` must pass. Commit `specs/<date>.json` and everything under `topics/` with the
   message `Reel <date>: <title>` and push to `main`. Never commit `out/`.

## Relevance check (every topic, before it is queued or made)

Vishnu, 2026-12-22, about a reel on a ₹20 personal accident cover: how is this relevant to small businesses? The
viewer is an Indian small business owner of any segment, so a topic has to matter to the *business*.

Write `"relevance": {"score": 0-5, "areas": [...], "angle": "..."}` on the scouted row and the queue entry.

- `areas`: which of these it really touches: `income` (what the owner earns, getting paid), `costs` (expenses, margins,
  taxes paid, borrowing), `customers` (winning, keeping, pricing for them), `compliance` (GST, tax, licences, contracts,
  labour rules), `growth` (new products, staff, scaling, surviving).
- `angle`: one sentence saying what an owner would decide or do differently in the business after watching.
- `score`: how strongly, not how many areas:

| Score | Meaning |
|---|---|
| 5 | Changes what an owner does or pays in the business this week (a rule that hits them, a margin, a customer tactic) |
| 4 | Directly about a decision most owners face, though not urgent |
| 3 | A company story or lesson with one clear, specific business decision an owner can copy or avoid |
| 2 | Personal finance, motivation or general news; a business angle exists but isn't what the topic is about |
| 1 | Only a loose link to business |
| 0 | None |

**The salaried test:** if the same reel would be just as useful to someone with a salaried job, the score is 2 at most.
Making the character a shopkeeper or an electrician doesn't change that.

**3 or more:** can be queued and made. **0-2:** drop it (reason: "low relevance: ..."), or reframe it, meaning the story,
the numbers and the lesson are about the business, then re-score. Example: "₹20 accident cover for you" is 2;
"your helper gets hurt at work: what does the law say you owe, and what covers it?" could be 5 once it is fact-checked.
A queued topic that is worth reframing later keeps its low score, gets status `reframe`, and says in `angle` what
the reframe needs. It is not offered as a candidate and does not count towards the 15+.
When you reframe, update hook, story, sources and relevance together, and set status back to `needs_check` until the new
claims have 2 sources. If the topic was changed enough to be a different story, give it a new id.

`topics.py check` fails on a missing or low score, and `topics.py use` refuses the topic. Never raise a score just to
get past them.

If something blocks you (no web search, the push is refused, you can't confirm the facts), stop and say so plainly in
your final message instead of pushing a half-checked script.
