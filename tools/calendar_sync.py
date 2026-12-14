"""Liest den öffentlichen Google-Kalender (ICS) und schreibt nur die belegten Tage
nach media/availability.json – ohne Titel oder Details. Läuft automatisch per GitHub Action."""
import json, re, sys, urllib.request
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

BERLIN = ZoneInfo("Europe/Berlin")

CAL = "0e80dbcfe5a7d05493688315afb7419580078471e5282cd5516ba92c7fcc1b4f@group.calendar.google.com"
URL = f"https://calendar.google.com/calendar/ical/{CAL.replace('@', '%40')}/public/basic.ics"
OUT = sys.argv[1] if len(sys.argv) > 1 else "media/availability.json"


def parse_day(line, is_end=False):
    """Tag eines DTSTART/DTEND in deutscher Zeit. Bei Terminen mit Uhrzeit ist der Endtag
    inklusive zurückgegeben (bis 24:00 zählt der Folgetag nicht mit)."""
    val = line.split(":", 1)[1].strip()
    if "T" not in val:
        return date(int(val[:4]), int(val[4:6]), int(val[6:8])), False
    dt = datetime.strptime(val[:15], "%Y%m%dT%H%M%S")
    if val.endswith("Z"):  # UTC → deutsche Zeit; sonst steht die Zeit schon in der Kalender-Zeitzone
        dt = dt.replace(tzinfo=timezone.utc).astimezone(BERLIN).replace(tzinfo=None)
    if is_end:
        dt -= timedelta(seconds=1)
    return dt.date(), True


def main():
    raw = urllib.request.urlopen(URL, timeout=30).read().decode("utf-8")
    raw = re.sub(r"\r?\n[ \t]", "", raw)  # gefaltete Zeilen zusammenfügen
    today = datetime.now(BERLIN).date()
    lo, hi = today - timedelta(days=40), today + timedelta(days=400)
    busy = set()
    for ev in raw.split("BEGIN:VEVENT")[1:]:
        ev = ev.split("END:VEVENT")[0]
        lines = ev.splitlines()
        # Status „Verfügbar“ wird bewusst ignoriert: jeder Eintrag in diesem Kalender heißt belegt
        # (Google legt ganztägige Termine sonst automatisch als „Verfügbar“ an).
        if any(l.startswith("STATUS:CANCELLED") for l in lines):
            continue
        s = next((l for l in lines if l.startswith("DTSTART")), None)
        e = next((l for l in lines if l.startswith("DTEND")), None)
        if not s:
            continue
        start, _ = parse_day(s)
        if e:
            end, timed = parse_day(e, is_end=True)
            if timed:
                end += timedelta(days=1)  # Termin mit Uhrzeit: Endtag zählt mit
        else:
            end = start + timedelta(days=1)
        end = max(end, start + timedelta(days=1))
        rule = next((l for l in lines if l.startswith("RRULE")), None)
        starts = [start]
        if rule:  # einfache Wiederholungen (täglich/wöchentlich) bis Ende/UNTIL/COUNT
            p = dict(kv.split("=", 1) for kv in rule.split(":", 1)[1].split(";"))
            step = {"DAILY": 1, "WEEKLY": 7}.get(p.get("FREQ"))
            if step:
                step *= int(p.get("INTERVAL", 1))
                until = date(int(p["UNTIL"][:4]), int(p["UNTIL"][4:6]), int(p["UNTIL"][6:8])) if "UNTIL" in p else hi
                count = int(p.get("COUNT", 10**6))
                d, n = start, 0
                while d <= min(until, hi) and n < count:
                    starts.append(d); d += timedelta(days=step); n += 1
        for st in starts:
            d = st
            while d < st + (end - start):
                if lo <= d <= hi:
                    busy.add(d.isoformat())
                d += timedelta(days=1)
    data = {"busy": sorted(busy)}
    new = json.dumps(data, indent=0) + "\n"
    try:
        if open(OUT).read() == new:
            print("unverändert"); return
    except FileNotFoundError:
        pass
    open(OUT, "w").write(new)
    print(f"{len(busy)} belegte Tage geschrieben")


main()
