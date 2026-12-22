# Vigocrest daily reels

One animated business story a day for **@vigocrest** (Indian small business owners), made, reviewed on Telegram and
posted to Instagram automatically. Same architecture as curiouslydesi-reels. Cost: ₹0.

| Time (IST) | What happens |
|---|---|
| ~5:30 AM | **Scheduled Claude task** follows [pipeline/DAILY_TASK.md](pipeline/DAILY_TASK.md): reads today's pillar and language, picks the business segment that has waited longest, scouts fresh topics (keeps the queue at 15+), fact-checks with 2 sources, writes `specs/<date>.json`, updates the topic logs, pushes. |
| ~6:00 AM | **GitHub Action** ([reel.yml](.github/workflows/reel.yml)): Gemini TTS voice (one request; free local voice if that fails) → word-timed captions → animated scenes in the Vigocrest palette (Remotion) → music under the voice → watermark + end card → cover image. Sends the reel, cover, caption, hashtags, sources and fact-check notes to Telegram. Then the **dry-run** uploads to Instagram without publishing and reports pass/fail to Telegram. |
| 7:05 PM | **Scheduled Claude task** starts [post.yml](.github/workflows/post.yml): uploads, waits, publishes at **7:30 PM**. Reply **skip** to the bot (or in the channel) any time before then to hold that day's reel. A GitHub cron at 7:10 PM is a backup and never double-posts. |
| Sunday 9:30 AM | Weekly summary to Telegram: topics scouted, queue size, segments covered, any segment falling behind. |

## Day to day
- **Hold today's reel:** reply `skip` (or `hold`, `stop`) to the bot before 7:30 PM.
- **Post anyway after a skip:** Actions → *Post reel* → Run workflow, tick *force*.
- **Change what's coming:** edit `topics/queue.json`, or tell Claude. **See what's been covered:** [topics/coverage.md](topics/coverage.md).
- **Re-render:** Actions → *Make reel* → Run workflow, give the spec path. Every reel stays downloadable on its run for 3 days.
- **Change the narrator voice:** Settings → Secrets and variables → Actions → *Variables* → `REEL_VOICE` (a Gemini voice name, default `Charon`).

## Topic logs (ongoing scouting)
| File | What it holds |
|---|---|
| `topics/queue.json` | Topics waiting to be made (15+), with pillar, segments, hook, sources, status and a 0-5 business relevance score (below 3 is never made) |
| `topics/scouted.jsonl` | Every topic found, kept or dropped, why, and its relevance score |
| `topics/used.jsonl` | Every topic turned into a reel: date, pillar, segment, language, Instagram link |
| `topics/sources/<id>.md` | The two fact-check sources per topic and the claims each supports |
| `topics/coverage.md` | Reels per segment and pillar; overdue segments flagged |

`python pipeline/topics.py today | check | summary` shows the plan, validates the queue, and prints the weekly summary.

## One-time setup

### 1. Telegram (new Vigocrest bot)
1. In Telegram, message **@BotFather** → `/newbot` → name it (e.g. "Vigocrest Reels") → copy the token.
2. **Private chat:** open the bot and press **Start**. **Channel:** add the bot to the channel as an **admin** (it needs to post messages), then post anything in the channel once.
3. Add secret `TELEGRAM_BOT_TOKEN`. For a channel, also add `TELEGRAM_CHAT_ID` = `@yourchannelname` (public) or the `-100…` id (private). For a private chat it's found automatically.
4. Actions → *Telegram test* → Run workflow. You should get a hello message.

### 2. Gemini voice (free)
1. Create a **new Google Cloud project** for Vigocrest, then a key at https://aistudio.google.com/apikey in that project. Do **not** enable billing.
2. Add secret `GEMINI_API_KEY`. One reel uses one request a day.

### 3. Instagram auto-posting
1. Instagram app → Settings → Account type and tools → switch **@vigocrest** to a **professional** account (Creator or Business).
2. Link it to a Facebook Page (create a "Vigocrest" Page if needed): Instagram → Edit profile → Page.
3. https://business.facebook.com → Settings: add the Instagram account (Accounts → Instagram accounts) and the Page (Pages).
4. https://developers.facebook.com/apps → your existing app or Create app (type **Business**) → add the **Instagram** product (Instagram API with Facebook Login).
5. Business settings → Users → **System users** → assign the system user full control of the Vigocrest Page, Instagram account and the app.
6. **Generate new token** for the system user: your app, expiry **Never**, scopes `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management`.
7. Open `https://graph.facebook.com/v25.0/me/accounts?fields=name,instagram_business_account&access_token=YOUR_TOKEN` in a browser and copy the `instagram_business_account.id` next to the Vigocrest Page.
8. Add secrets `IG_ACCESS_TOKEN` (the token) and `IG_USER_ID` (that id). Never paste them anywhere else.
9. Actions → *Post reel* → Run workflow with *check_only* ticked to test the connection.

### Secrets summary (Settings → Secrets and variables → Actions → New repository secret)
| Name | Needed for |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Delivery, skip replies, dry-run and summary reports |
| `TELEGRAM_CHAT_ID` | Only for a channel (or to pin a specific chat) |
| `GEMINI_API_KEY` | Gemini voice (without it, the free local voice is used) |
| `IG_ACCESS_TOKEN`, `IG_USER_ID` | Auto-posting and the morning dry-run |

## Files
- `pipeline/spec_guide.md`: the spec format (lines, scene kinds, cover). `pipeline/DAILY_TASK.md`: the morning task.
- `pipeline/make_reel.py` (spec → reel), `voice.py`, `plan.py`, `mix.py`, `studio.py`, `deliver.py`, `post_instagram.py`, `topics.py`, `preview.py`.
- `studio/`: the Remotion renderer. Scene kinds in `studio/src/scenes/`, characters in `Character.tsx`, props and icons in `Things.tsx`, colours in `theme.ts`.

## Credits
Poppins (SIL OFL, via @fontsource) · India outline from Natural Earth (public domain, India's official boundary view) ·
music beds and sound effects from hassancs91/claude-faceless-shorts-creator (MIT) · Gemini TTS · Indic Parler-TTS (Apache-2.0) ·
faster-whisper (MIT) · Remotion (free for individuals and small teams; check https://remotion.dev/license if the company grows past 3 people).
