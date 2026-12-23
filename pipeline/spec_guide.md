# Spec guide: `specs/<date>.json`

The morning task writes one spec a day. Pushing it to `main` renders the reel. Everything on screen is drawn
by `studio/` (Remotion) from this file, so the spec decides what the viewer sees and hears.

## Top level

```json
{
  "date": "2026-12-14",
  "title": "₹3 ke packet ne bade brands ko hila diya",
  "topic_id": "nirma-3-rupees",
  "pillar": "story",              // story | money | math | tips | wwyd | giants
  "segment": "makers",            // the ONE segment this reel is told for (shops | fnb | home | services | professionals | freelancers | makers)
  "segments": ["makers", "shops"],// every segment it speaks to
  "language": "hinglish",         // always hinglish (Vishnu, 2026-12-23)
  "music": "docu-pluck",          // optional: docu-pluck | lofi-warm | soft-pad | cinematic-min
  "lines": [ ... ],
  "scenes": [ ... ],
  "cover": { ... },
  "caption": "Instagram caption in Roman-script Hinglish, 2-4 short sentences, ends with a question or a nudge to save/share.",
  "hashtags": ["#smallbusiness", "#businessstory", "#vigocrest", "..."],
  "sources": [{"title": "Publisher: headline", "url": "https://...", "claims": "what this source confirms"}],
  "_fact_check_notes": "One paragraph: which claims each source confirmed, what was softened, topic scores."
}
```

## Lines (the narration)

12-18 lines, 170-220 spoken words, so the reel runs 65-85 s. Line 0 is the hook (8 words max).

**Old English format** (kept only so old specs still render; don't write new ones): each line is a string. Anything that must be *shown* one way and *said* another uses
`{display|spoken}`:
- numbers and money: `{₹3|three rupees}`, `{1969|nineteen sixty-nine}`, `{₹2,50,000|two lakh fifty thousand rupees}`, `{30%|thirty percent}`
- names and Hindi words, spoken in their native script, never guessed phonetic spellings:
  `{Karsanbhai Patel|करसनभाई पटेल}`, `{Haldiram|हल्दीराम}`, `{dabbawalas|डब्बावाले}`
- English brand names that any Indian says correctly can stay plain (Flipkart, Zomato, Nokia).
No digits outside braces (the checker warns).

**Every reel is 100% Hinglish, cover included** (Vishnu, 2026-12-23). Each line is an object:
```json
{"voice": "ये हैं रमेश। Catering का छोटा business है।", "caption": "Ye hain Ramesh. Catering ka chhota business hai."}
```
- `voice`: Hindi words in Devanagari, English words in English (that's how people actually mix them), numbers
  written as words in Devanagari or English (`दो लाख`, `two lakh`), names in Devanagari.
- `caption`: the same sentence in Roman-script Hinglish, with numbers as digits (`₹2 lakh`, `₹2,50,000`).
- On-screen labels, scene text, speech bubbles, the cover (title, tag, stamp) and the Instagram caption are in
  Roman-script Hinglish too: "Kharcha kaun uthaye?", not "Who pays?". Everyday English words people really say in
  Hinglish (client, order, recipe, sample, free), brand names and place names stay as they are. Never a full
  English sentence or phrase on screen, and never Devanagari on screen.

## Scenes

A scene starts at `from_line` and runs until the next scene. Scenes change only at line starts, so a cut
always lands on a sentence break. 8-12 scenes per reel; **at least 4 different kinds, never the same kind twice
in a row**, and each kind used at most 3 times. Scene 0 starts at line 0 and its picture must show the hook
(the hook text itself is drawn big at the top automatically, word by word, so don't add a `title` to scene 0).

Common fields for every scene:
- `bg`: `cream` or `forest` (default alternates).
- `title`: optional short text (max ~5 words) in the title zone above the picture, `title_at`: the word it appears on,
  `title_color`: `leaf` | `red`. Use it only when the picture needs a label; most scenes need none.
- `stamp`: a red rubber stamp across the picture ("PENALTY", "BANKRUPT", "FREE"), `stamp_at`: the word it lands on.
- Anything with `at` appears when that word is spoken: give the first word of the phrase, as it appears in the
  caption (the Roman-script one).

Only one text element besides captions may be on screen: if a scene has a `title`, keep labels inside the picture
short (a price tag, a sign). Never put a sentence on screen; the captions already carry the words.

### Kinds

**object**: a big close-up of one thing.
`{"kind": "object", "item": "packet", "label": "DETERGENT", "sub": "₹3/kg", "action": "slam|zoom|spin|float", "at": "word",
  "extra": [{"item": "coin", "label": "₹3", "at": "word"}]}`

**character**: a person, big, behind a counter, with expression and gesture changes on words.
`{"kind": "character", "who": "ramesh" | {"name": "Priya", "look": "woman", "skin": "light|medium|dark|wheat", "outfit": "maroon",
  "mustache": true, "glasses": true, "beard": true, "cap": true, "apron": true, "coat": true},
  "expression": "happy|worried|shocked|thinking|confident|sad|angry|neutral", "gesture": "none|point|wave|chin|cheer|shrug",
  "change": [{"at": "penalty", "expression": "shocked", "gesture": "shrug"}],
  "bubble": "Cash only!", "bubble_at": "word", "props": [{"type": "phone", "label": "₹2L", "at": "UPI"}]}`
Looks: `man`, `woman`, `elder_man`, `elder_woman`, `young_man`, `young_woman`. Doctors: `"coat": true`; cooks: `"apron": true`.
Recurring characters (optional): `ramesh` (caterer, green kurta, moustache), `priya` (home baker).

**diorama**: a little animated set: who, where, what they do.
`{"kind": "diorama", "setting": "shop|kitchen|stall|office|clinic|home|factory|street|market", "time": "day|night",
  "sign": "SHARMA STORES", "crowd": 3, "characters": [{"who": "ramesh", "x": 35, "expression": "happy", "gesture": "wave", "at": "word",
  "change": [{"at": "word", "expression": "worried"}]}], "props": [{"type": "cashbox", "x": 70, "at": "word", "label": "", "size": 170}]}`
`x` is 0-100 across the set; props sit on the counter unless `y` (0-100 down the set) is given.

**money**: coins or notes flying between up to 3 labelled boxes.
`{"kind": "money", "boxes": [{"label": "Customer", "icon": "person"}, {"label": "Ramesh", "icon": "cashbox", "value": "₹2.5 lakh", "value_at": "lakh", "tone": "gain|loss"}],
  "flows": [{"from": 0, "to": 1, "at": "cash", "item": "note|coin", "count": 6, "label": "CASH", "tone": "loss"}]}`

**counter**: one big number ticking (Indian digit grouping), green going up, red going down.
`{"kind": "counter", "from": 0, "to": 250000, "prefix": "₹", "suffix": "", "label": "penalty", "at": "penalty", "duration": 1.6,
  "tone": "gain|loss|neutral", "crash": true, "icon": "doc", "icon_label": "269ST"}`

**chart**: `type: "bar"` (up to 6 bars), `"line"` (a line drawing itself), or `"stack"` (where the money goes: a total
bar splitting into costs, the last part is what's left). Best for the ₹10 math pillar.
`{"kind": "chart", "type": "stack", "prefix": "₹", "total": 10, "total_label": "₹10 a cup",
  "items": [{"label": "Milk", "value": 3.2, "display": "₹3.20", "at": "milk"}, {"label": "Tea + sugar", "value": 1.3, "at": "tea"},
            {"label": "Gas + cup", "value": 1.5, "at": "gas"}, {"label": "Kept", "value": 4, "display": "₹4", "at": "keeps"}]}`
Bars: `{"type": "bar", "items": [{"label": "Nirma", "value": 3, "display": "₹3/kg", "tone": "gain"}, ...], "highlight": 0}`.

**map**: India with pins, an optional route between them, and `spread` (up to 40 city dots popping up).
`{"kind": "map", "pins": [{"name": "Bikaner", "label": "Started here", "at": "Bikaner"}, {"name": "Delhi", "at": "Delhi"}],
  "route": true, "spread": 30, "spread_at": "across"}`
Known city names get coordinates automatically (Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Ahmedabad, Pune,
Jaipur, Lucknow, Patna, Bhopal, Indore, Nagpur, Surat, Kochi, Guwahati, Bhubaneswar, Chandigarh, Bikaner, Jodhpur, Kanpur,
Agra, Goa, Varanasi, Amritsar, Udaipur, Coimbatore, Madurai ...). Others need `"lon"` and `"lat"`.

**timeline**: dated markers; the camera glides to each one as it's spoken. 2-5 events.
`{"kind": "timeline", "events": [{"year": "1959", "label": "7 women, ₹80", "icon": "coin", "at": "1959", "tone": "up|down"}]}`

**split**: two sides. `mode`: `vs`, `then_now`, or `choice` (the "What would you do?" pause: a gold question chip and a
countdown ring until `reveal.at`, then the chosen side gets a tick).
`{"kind": "split", "mode": "choice", "question": "Aap kya karenge?", "question_at": "karenge",
  "left": {"label": "Bech do", "icon": "rupee", "value": "$1 million"}, "right": {"label": "Chalate raho", "icon": "chart_up"},
  "reveal": {"side": "right", "at": "ruke", "text": "Woh ruke"}}`
A side can show a person instead of an icon: `"who": "ramesh", "expression": "worried"`.

**headline**: a newspaper spinning in, for real news moments (crises, collapses, rule changes).
`{"kind": "headline", "paper": "THE MARKET DAILY", "date": "17 APRIL 2019", "text": "Jet Airways grounds all flights", "icon": "plane", "tone": "loss"}`
Never use a real newspaper's name or logo; the masthead stays generic.

### Things (icons and props)

`shop factory house office bank person chef doctor phone oldphone laptop coin note notes cashbox cart truck scooter cycle
plane car camera packet sachet receipt calendar price_tag chai cup plate ledger box sack tiffin jar shield doc clock chart_up
chart_down warning check cross question handshake bulb rupee scissors printer lpg milk star lock megaphone fire trophy heart
signboard shutter gst stall`. Most take a `label` (and some a `sub`) printed on them: packet, sachet, phone (screen text;
no label = UPI QR), receipt, calendar (big number + `sub` month), price_tag, note, coin, ledger, box, sack, jar, doc,
signboard, gst, shield, bank, laptop, milk.

Real brands: show a generic look-alike object (a plain packet labelled "DETERGENT", not a copy of a real logo or pack).

## Cover

```json
"cover": {"title": "₹3 ne giants ko haraya", "key": "haraya", "key_color": "leaf|red", "item": "packet", "item_label": "₹3/kg",
          "who": null, "expression": "shocked", "stamp": null, "bg": "cream|forest", "tag": "KAHANI"}
```
3-5 words in Roman-script Hinglish, one key word coloured. Either `item` (a Thing) or `who` (a character's face). Alternate `bg` day to day
(check yesterday's spec) so the grid reads as a checkerboard. Tags: KAHANI, PAISE KI GALTI, ₹10 KA HISAAB, BUSINESS TIP,
AAP KYA KARENGE?, GIANTS KAISE GIRE. Click-worthy but honest: the reel must pay off the cover's promise.

## Checks

`python pipeline/make_reel.py specs/<date>.json --check` validates the spec (kinds, hook length, word count, repeats).
`python pipeline/preview.py specs/<date>.json` renders stills of every scene and the cover to
`out/<date>-preview/sheet.jpg` without using any voice quota. Look at it before pushing.
