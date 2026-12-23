"""Topic queue, scouting log and segment rotation for @vigocrest.

  python pipeline/topics.py today [--date YYYY-MM-DD]   what to make today: pillar, language, most overdue segments, candidates
  python pipeline/topics.py check                       validate queue.json (15+ ready, balanced, no repeats); exit 1 on problems
  python pipeline/topics.py use ID --date D --segment S --language L --title T --spec specs/D.json
  python pipeline/topics.py posted --date D --url URL   record the Instagram link (run by the post workflow)
  python pipeline/topics.py coverage                    rebuild topics/coverage.md
  python pipeline/topics.py summary [--days 7]          the weekly Telegram summary text

Files (all in topics/):
  queue.json     topics waiting to be made (always 15+ with status "ready"), each with a 0-5 business relevance score
  scouted.jsonl  every topic ever found, kept or dropped, with why and its relevance score
  used.jsonl     every topic turned into a reel (date, pillar, segment, language, link)
  sources/<id>.md  the two fact-check sources per topic and the claims each supports
  coverage.md    reels per segment and pillar, overdue segments flagged (generated)
"""
import argparse, datetime as dt, json, os, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, "topics")
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))

EPOCH = dt.date(2026, 12, 14)  # Monday (week anchor)
# Vishnu, 2026-12-23: every reel is 100% Hinglish, cover included. Add weekdays here (Monday = 0) only if he asks for English.
ENGLISH_DAYS = set()
PILLARS = {"story": "Real business story", "money": "Money mistake or success habit", "math": "The ₹10 business math",
           "tips": "Business tips and tricks", "wwyd": "What would you do?", "giants": "How giants fell"}
# Vishnu, 2026-12-20: business tips three times a week (Tue, Thu, Sat). ₹10 math and How giants fell share Wednesday,
# alternating weekly (math in odd weeks from EPOCH, so 23 Dec is math, 30 Dec giants). Money moves to Sunday.
WEEK = ["story", "tips", ("math", "giants"), "tips", "wwyd", "tips", "money"]  # Monday .. Sunday
SEGMENTS = {"shops": "Shops and retail", "fnb": "Food and beverage", "home": "Home businesses", "services": "Local services",
            "professionals": "Professionals", "freelancers": "Freelancers and solo", "makers": "Small manufacturers and traders"}
MIN_READY, MAX_GAP_DAYS, STALE_DAYS = 15, 10, 30
# Vishnu, 2026-12-22: every topic must matter to a small business, not just to a person. Each topic carries
# relevance = {"score": 0-5, "areas": [...], "angle": "what the owner does differently in the business"}.
# Rubric: pipeline/DAILY_TASK.md, "Relevance check". Below MIN_RELEVANCE it is dropped, or parked with status "reframe".
RELEVANCE_AREAS = {"income": "Owner income", "costs": "Costs", "customers": "Customers", "compliance": "Compliance and legal", "growth": "Growth"}
MIN_RELEVANCE = 3
RELEVANCE_LOG_FROM = "2026-12-23"  # scouted.jsonl rows from this date on must carry the score


def today_ist():
    return dt.datetime.now(IST).date()


def load_queue():
    p = os.path.join(T, "queue.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []


def save_queue(q):
    json.dump(q, open(os.path.join(T, "queue.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    open(os.path.join(T, "queue.json"), "a").write("\n")


def jsonl(name):
    p = os.path.join(T, name)
    if not os.path.exists(p):
        return []
    return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]


def append_jsonl(name, row):
    with open(os.path.join(T, name), "a", encoding="utf-8") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")


def plan_for(d):
    lang = "en" if d.weekday() in ENGLISH_DAYS else "hinglish"
    p = WEEK[d.weekday()]
    if isinstance(p, tuple):
        p = p[((d - EPOCH).days // 7) % 2 == 0]  # odd weeks -> p[0] (math), even weeks -> p[1] (giants)
    return p, lang


def relevance_problem(t):
    """Why this topic's relevance entry is missing or malformed, or None if it is well formed (whatever the score)."""
    r = t.get("relevance")
    if not isinstance(r, dict):
        return "no relevance score"
    score, areas = r.get("score"), r.get("areas")
    if type(score) is not int or not 0 <= score <= 5:
        return "relevance score must be a whole number 0-5"
    if not isinstance(areas, list) or any(a not in RELEVANCE_AREAS for a in areas):
        return f"relevance areas must be a list from {list(RELEVANCE_AREAS)}"
    if score >= MIN_RELEVANCE and not areas:
        return f"relevance {score} needs at least one area"
    if not isinstance(r.get("angle"), str) or not r["angle"].strip():
        return "relevance needs an angle (what the owner does differently, or why there isn't one)"
    return None


def usable(t):
    """Relevant enough to be made: scored, at or above MIN_RELEVANCE, and not parked for a reframe."""
    return relevance_problem(t) is None and t["relevance"]["score"] >= MIN_RELEVANCE and t.get("status") != "reframe"


def segment_gaps(d, used):
    last = {}
    for u in used:
        ud = dt.date.fromisoformat(u["date"])
        if ud < d:
            for s in [u.get("segment")] + u.get("segments", []):
                if s in SEGMENTS:
                    last[s] = max(last.get(s, ud), ud)
    gaps = {s: ((d - last[s]).days if s in last else 999) for s in SEGMENTS}
    return sorted(gaps.items(), key=lambda kv: -kv[1])


def cmd_today(a):
    d = dt.date.fromisoformat(a.date) if a.date else today_ist()
    pillar, lang = plan_for(d)
    used, q = jsonl("used.jsonl"), load_queue()
    gaps = segment_gaps(d, used)
    rank = {s: i for i, (s, _) in enumerate(gaps)}
    week = [u for u in used if 0 < (d - dt.date.fromisoformat(u["date"])).days <= 6]
    week_segs = sorted({u.get("segment") for u in week})
    ready = [t for t in q if t.get("status") == "ready" and usable(t)]
    cands = [t for t in q if t.get("pillar") == pillar and usable(t)]
    cands.sort(key=lambda t: (t.get("status") != "ready", min(rank.get(s, 99) for s in t.get("segments", ["?"]) or ["?"]), not t.get("timely"), -t["relevance"]["score"], t.get("added", "")))
    stale = [t["id"] for t in q if t.get("checked") and (d - dt.date.fromisoformat(t["checked"])).days > STALE_DAYS]
    out = {
        "date": d.isoformat(), "weekday": d.strftime("%A"), "pillar": pillar, "pillar_name": PILLARS[pillar], "language": lang,
        "segments_most_overdue_first": [{"segment": s, "days_since_last_reel": g if g < 999 else "never"} for s, g in gaps],
        "segments_this_week_so_far": week_segs,
        "must_pick_segment": [s for s, g in gaps if g >= MAX_GAP_DAYS - 1][:1],
        "queue_ready": len(ready), "queue_total": len(q), "need_to_scout": max(0, MIN_READY + 1 - len(ready)),
        "queue_by_pillar": dict(Counter(t.get("pillar") for t in ready)),
        "queue_by_segment": dict(Counter(s for t in ready for s in t.get("segments", []))),
        "candidates": [{k: t.get(k) for k in ("id", "status", "segments", "hook", "timely", "checked", "relevance")} for t in cands[:8]],
        "needs_relevance_score": [t["id"] for t in q if relevance_problem(t)],
        "parked_for_reframe": [{"id": t["id"], "pillar": t.get("pillar"), "relevance": t["relevance"]} for t in q if not relevance_problem(t) and not usable(t)],
        "recheck_stale_topics": stale if d.day == 1 or a.all_stale else stale[:2],
        "sunday_summary_day": d.weekday() == 6,
        "language_note": "Hinglish: lines are {voice, caption} objects" if lang == "hinglish" else "English: lines are strings with {display|spoken} markup",
    }
    print(json.dumps(out, indent=1, ensure_ascii=False))


def cmd_check(a):
    q, used = load_queue(), jsonl("used.jsonl")
    errs, warns = [], []
    ids = Counter(t.get("id") for t in q)
    for i, n in ids.items():
        if n > 1:
            errs.append(f"duplicate id {i}")
    used_ids = {u.get("id") for u in used}
    for t in q:
        for k in ("id", "pillar", "segments", "hook", "story", "added", "status"):
            if not t.get(k):
                errs.append(f"{t.get('id')}: missing {k}")
        if t.get("pillar") not in PILLARS:
            errs.append(f"{t.get('id')}: unknown pillar {t.get('pillar')}")
        bad = [s for s in t.get("segments", []) if s not in SEGMENTS]
        if bad:
            errs.append(f"{t.get('id')}: unknown segments {bad}")
        if t.get("id") in used_ids:
            errs.append(f"{t.get('id')}: already used")
        if len(t.get("hook", "").split()) > 8:
            warns.append(f"{t.get('id')}: hook over 8 words")
        if t.get("status") == "ready" and len(t.get("sources", [])) < 2:
            errs.append(f"{t.get('id')}: status ready needs 2 independent sources")
        rp = relevance_problem(t)
        if rp:
            errs.append(f"{t.get('id')}: {rp}")
        elif t["relevance"]["score"] < MIN_RELEVANCE and t.get("status") != "reframe":
            errs.append(f"{t.get('id')}: relevance {t['relevance']['score']} is below {MIN_RELEVANCE}; drop it or set status \"reframe\"")
        elif t["relevance"]["score"] >= MIN_RELEVANCE and t.get("status") == "reframe":
            warns.append(f"{t.get('id')}: relevance is now {t['relevance']['score']}; set status back to needs_check or ready")
        if not os.path.exists(os.path.join(T, "sources", f"{t.get('id')}.md")):
            warns.append(f"{t.get('id')}: no topics/sources/{t.get('id')}.md")
    for s in jsonl("scouted.jsonl"):
        if s["date"] >= RELEVANCE_LOG_FROM:
            rp = relevance_problem(s)
            if rp:
                errs.append(f"scouted.jsonl {s.get('id')}: {rp}")
            elif s.get("decision") == "queued" and s["relevance"]["score"] < MIN_RELEVANCE:
                errs.append(f"scouted.jsonl {s.get('id')}: queued with relevance {s['relevance']['score']}, below {MIN_RELEVANCE}")
    good = [t for t in q if usable(t)]
    ready = [t for t in good if t.get("status") == "ready"]
    if len(good) < MIN_READY:
        errs.append(f"queue has {len(good)} usable topics; keep it at {MIN_READY}+")
    if len(ready) < MIN_READY:
        warns.append(f"only {len(ready)} topics are fully checked (status ready); {MIN_READY}+ is the goal")
    for p in PILLARS:
        n = sum(1 for t in good if t.get("pillar") == p)
        if n < 2:
            warns.append(f"pillar {p} has only {n} queued topics")
    for s in SEGMENTS:
        n = sum(1 for t in good if s in t.get("segments", []))
        if n < 2:
            warns.append(f"segment {s} has only {n} queued topics")
    for w in warns:
        print("warning:", w)
    for e in errs:
        print("ERROR:", e)
    print(f"queue: {len(q)} topics, {len(good)} relevant enough to make, {len(ready)} ready")
    sys.exit(1 if errs else 0)


def cmd_use(a):
    q = load_queue()
    t = next((x for x in q if x["id"] == a.id), None)
    if not t:
        sys.exit(f"{a.id} not in queue")
    if not usable(t):
        why = relevance_problem(t) or (f"relevance {t['relevance']['score']}/5, status {t.get('status')}")
        sys.exit(f"{a.id} can't be made: {why}. Needs {MIN_RELEVANCE}+ and not parked; reframe and re-score it, or pick another topic.")
    q = [x for x in q if x["id"] != a.id]
    save_queue(q)
    append_jsonl("used.jsonl", {"date": a.date, "id": a.id, "pillar": t["pillar"], "segment": a.segment, "segments": t.get("segments", []),
                                "language": a.language, "title": a.title, "spec": a.spec, "post_url": "",
                                "relevance": t["relevance"]})
    cmd_coverage(a)
    print(f"used {a.id}; queue now {len(q)}")


def cmd_posted(a):
    rows = jsonl("used.jsonl")
    for r in rows:
        if r["date"] == a.date:
            r["post_url"] = a.url
    with open(os.path.join(T, "used.jsonl"), "w", encoding="utf-8") as fh:
        for r in rows:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    cmd_coverage(a)


def cmd_coverage(a=None):
    used, q = jsonl("used.jsonl"), load_queue()
    d = today_ist()
    gaps = dict(segment_gaps(d + dt.timedelta(days=1), used))
    seg_n = Counter(u.get("segment") for u in used)
    pil_n = Counter(u.get("pillar") for u in used)
    lines = ["# Coverage", "", f"Generated {d.isoformat()} from used.jsonl and queue.json. Do not edit by hand.", "",
             f"Reels made: **{len(used)}**. Queue: **{len(q)}** topics ({sum(1 for t in q if t.get('status') == 'ready')} fully checked).", "",
             "## Segments", "", "| Segment | Reels | Days since last | Queued |", "|---|---|---|---|"]
    for s, name in SEGMENTS.items():
        g = gaps.get(s, 999)
        flag = " ⚠️ overdue" if g >= MAX_GAP_DAYS and used else ""
        lines.append(f"| {name} | {seg_n.get(s, 0)} | {'never' if g >= 999 else g}{flag} | {sum(1 for t in q if s in t.get('segments', []))} |")
    lines += ["", "## Pillars", "", "| Pillar | Reels | Queued |", "|---|---|---|"]
    for p, name in PILLARS.items():
        lines.append(f"| {name} | {pil_n.get(p, 0)} | {sum(1 for t in q if t.get('pillar') == p)} |")
    lines += ["", "## Last 14 reels", "", "| Date | Pillar | Segment | Lang | Title | Link |", "|---|---|---|---|---|---|"]
    for u in used[-14:][::-1]:
        lines.append(f"| {u['date']} | {u['pillar']} | {u.get('segment', '')} | {u.get('language', '')} | {u.get('title', '')} | {u.get('post_url', '')} |")
    open(os.path.join(T, "coverage.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")


def cmd_summary(a):
    d = today_ist()
    since = d - dt.timedelta(days=a.days)
    used = [u for u in jsonl("used.jsonl") if dt.date.fromisoformat(u["date"]) > since]
    sc = [s for s in jsonl("scouted.jsonl") if dt.date.fromisoformat(s["date"]) > since]
    q = load_queue()
    gaps = segment_gaps(d + dt.timedelta(days=1), jsonl("used.jsonl"))
    behind = [SEGMENTS[s] for s, g in gaps if g >= 7]
    segs = sorted({SEGMENTS.get(u.get("segment"), u.get("segment")) for u in used})
    kept = sum(1 for s in sc if s.get("decision") == "queued")
    low = sum(1 for s in sc if s.get("decision") == "dropped" and not relevance_problem(s) and s["relevance"]["score"] < MIN_RELEVANCE)
    txt = [f"📊 Vigocrest weekly summary ({since + dt.timedelta(days=1):%d %b} to {d:%d %b})", "",
           f"Reels made: {len(used)}" + (f" ({', '.join(u['pillar'] for u in used)})" if used else ""),
           f"Topics scouted: {len(sc)} ({kept} queued, {len(sc) - kept} dropped" + (f", {low} of them not relevant enough to a business" if low else "") + ")",
           f"Queue now: {len(q)} topics, {sum(1 for t in q if t.get('status') == 'ready')} fully checked",
           f"Segments covered this week: {len(segs)} of 7" + (f": {', '.join(segs)}" if segs else ""),
           "Falling behind: " + (", ".join(behind) if behind else "none")]
    print("\n".join(txt))


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("today"); p.add_argument("--date"); p.add_argument("--all-stale", action="store_true"); p.set_defaults(f=cmd_today)
    p = sp.add_parser("check"); p.set_defaults(f=cmd_check)
    p = sp.add_parser("use"); p.add_argument("id"); p.add_argument("--date", required=True); p.add_argument("--segment", required=True)
    p.add_argument("--language", required=True); p.add_argument("--title", required=True); p.add_argument("--spec", default=""); p.set_defaults(f=cmd_use)
    p = sp.add_parser("posted"); p.add_argument("--date", required=True); p.add_argument("--url", required=True); p.set_defaults(f=cmd_posted)
    p = sp.add_parser("coverage"); p.set_defaults(f=cmd_coverage)
    p = sp.add_parser("summary"); p.add_argument("--days", type=int, default=7); p.set_defaults(f=cmd_summary)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
