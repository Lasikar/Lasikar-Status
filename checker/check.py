#!/usr/bin/env python3
"""Checks the four Lasikar addresses and writes status.json. Runs on GitHub every 5 minutes (.github/workflows/check.yml).

    python3 checker/check.py status.json

status.json: when the last check was, the state of each address, the days that were checked, and every problem.
A problem begins only when an address fails three times in a row within a minute.
"""
import concurrent.futures
import datetime
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request

SITES = json.loads(os.environ.get("SITES") or "null") or {
    "website": "https://lasikar.com/",
    "signin": "https://auth.lasikar.com/login",
    "fit": "https://fit.lasikar.com/healthz",
    "move": "https://move.lasikar.com/healthz",
}
# When everything fails at once, these tell whether it is us or the connection of the machine that checks.
OTHERS = (os.environ.get("OTHERS") or "https://www.google.com/generate_204 https://www.cloudflare.com/cdn-cgi/trace").split()
WAIT = float(os.environ.get("WAIT", "20"))
KEEP_DAYS = 400


def answer(url):
    """Milliseconds until the answer, or None when there is none or it is an error."""
    begin = time.monotonic()
    try:
        ask = urllib.request.Request(url, headers={"User-Agent": "Lasikar-Status/1.0 (+https://status.lasikar.com)"})
        with urllib.request.urlopen(ask, timeout=15, context=ssl.create_default_context()) as r:
            r.read(200000)
            return round((time.monotonic() - begin) * 1000) if 200 <= r.status < 300 else None
    except (urllib.error.URLError, OSError, ValueError, Exception) as e:  # anything else is "no answer" too
        print(f"  {url}: {type(e).__name__} {e}")
        return None


def look():
    took = {}
    for attempt in range(3):
        left = [k for k in SITES if took.get(k) is None]
        if not left:
            break
        if attempt:
            time.sleep(WAIT)
        with concurrent.futures.ThreadPoolExecutor() as pool:
            took.update(zip(left, pool.map(lambda k: answer(SITES[k]), left)))
    return took


def update(state, took, now):
    stamp = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    state["checked"] = stamp
    state.setdefault("since", stamp)
    days = state.setdefault("days", [])
    if now.strftime("%Y-%m-%d") not in days:
        days.append(now.strftime("%Y-%m-%d"))
    oldest = (now - datetime.timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")
    state["days"] = [d for d in days if d >= oldest]
    problems = state.setdefault("problems", [])
    for site, ms in took.items():
        now_open = next((p for p in problems if p["site"] == site and not p["to"]), None)
        if ms is None and not now_open:
            problems.append({"site": site, "from": stamp, "to": None})
        elif ms is not None and now_open:
            now_open["to"] = stamp
    state["problems"] = [p for p in problems if not p["to"] or p["to"][:10] >= oldest]
    state["sites"] = {site: {"up": ms is not None, "ms": ms} for site, ms in took.items()}
    return state


def main(path):
    state = {}
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            state = json.load(f)  # a damaged file stops here, so that the history is never replaced by an empty one
    took = look()
    if not any(ms is not None for ms in took.values()) and not any(answer(u) is not None for u in OTHERS):
        print("Nothing on the internet answers: this machine has no connection. Nothing recorded.")
        return 0
    update(state, took, datetime.datetime.now(datetime.timezone.utc))
    with open(path + ".new", "w", encoding="utf-8") as f:
        json.dump(state, f, separators=(",", ":"))
    os.replace(path + ".new", path)
    print(", ".join(f"{k} {'down' if v is None else str(v) + ' ms'}" for k, v in took.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
