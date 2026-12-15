"""Tiny Telegram Bot API client (free). TELEGRAM_BOT_TOKEN from @BotFather; TELEGRAM_CHAT_ID optional.

Works with a private chat with the bot or a channel where the bot is an admin. If TELEGRAM_CHAT_ID is not set,
the chat of the most recent message or channel post the bot saw is used and saved to topics/telegram_chat.txt.
"""
import json, os, urllib.request, uuid

API = "https://api.telegram.org/bot{}/{}"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAVED = os.path.join(ROOT, "topics", "telegram_chat.txt")


def token():
    return os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()


def call(method, fields=None, files=None, tok=None):
    url = API.format(tok or token(), method)
    if files:
        b = uuid.uuid4().hex
        body = bytearray()
        for k, v in (fields or {}).items():
            body += f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
        for k, (fn, data, ctype) in files.items():
            body += f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"; filename=\"{fn}\"\r\nContent-Type: {ctype}\r\n\r\n".encode()
            body += data + b"\r\n"
        body += f"--{b}--\r\n".encode()
        req = urllib.request.Request(url, data=bytes(body), headers={"Content-Type": f"multipart/form-data; boundary={b}"})
    else:
        req = urllib.request.Request(url, data=json.dumps(fields or {}).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        res = json.load(r)
    if not res.get("ok"):
        raise RuntimeError(f"Telegram {method} failed: {res}")
    return res["result"]


def _msg(u):
    return u.get("message") or u.get("channel_post") or u.get("my_chat_member") or {}


def chat_id():
    cid = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if cid:
        return cid
    if os.path.exists(SAVED) and open(SAVED).read().strip():
        return open(SAVED).read().strip()
    for u in reversed(call("getUpdates", {"limit": 100})):  # Telegram keeps updates ~24 h, so remember it
        c = _msg(u).get("chat", {}).get("id")
        if c:
            open(SAVED, "w").write(str(c))
            return str(c)
    raise SystemExit("No Telegram chat found. Press Start on the bot (or post in the channel where the bot is admin), then re-run.")


def say(text):
    if not token():
        print("(telegram not set up)", text)
        return
    call("sendMessage", {"chat_id": chat_id(), "text": text[:4000], "disable_web_page_preview": True})


def messages_since(ts):
    """Texts sent in our chat (DM or channel) since unix time ts."""
    cid = str(chat_id())
    out = []
    for u in call("getUpdates", {"limit": 100, "allowed_updates": ["message", "channel_post"]}):
        m = u.get("message") or u.get("channel_post") or {}
        if str(m.get("chat", {}).get("id")) == cid and m.get("date", 0) >= ts:
            out.append((m.get("text") or m.get("caption") or "").strip())
    return out
