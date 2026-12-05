#!/usr/bin/env python3
"""Genera Bibbia/storia/data/events.json (cronologia dettagliata) da Theographic.

Uso:
    git clone --depth 1 https://github.com/robertrouse/theographic-bible-metadata /percorso/theographic
    python3 tools/build_events.py --src /percorso/theographic/json

Dati: Theographic Bible Metadata, CC BY-SA 4.0 (il file generato ne e' un adattamento e resta sotto la stessa licenza).
Le date seguono la cronologia tradizionale di Ussher e F. N. Jones: sono diverse da quelle degli "Eventi chiave" del portale.
I titoli restano in inglese (nome originale del dataset); versetti e personaggi sono collegati al lettore e alla sezione Personaggi.
"""
import argparse, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from build_people import OSIS, NOME  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent / "Bibbia"
UNIT = {"D": "giorni", "W": "settimane", "M": "mesi", "Y": "anni"}


def era(y):
    for lim, e in ((-2000, "ori"), (-1500, "pat"), (-1050, "esodo"), (-931, "reg"), (-586, "div"), (-332, "esi"), (-5, "int"), (34, "ges")):
        if y < lim:
            return e
    return "chi"


def label(s):
    if re.fullmatch(r"-\d+", s):
        return -int(s) + 1, f"{-int(s) + 1} a.C."
    y = int(s[:4]) if re.fullmatch(r"\d{4}-\d\d-\d\d", s) else int(s)
    return y, f"{y} d.C."


def dur(s):
    m = re.fullmatch(r"(\d+)([DWMY])", s)
    if not m or s == "1D":
        return ""
    return f"{m.group(1)} {UNIT[m.group(2)]}" if m.group(1) != "1" else {"D": "1 giorno", "W": "1 settimana", "M": "1 mese", "Y": "1 anno"}[m.group(2)]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--src", required=True); a = ap.parse_args()
    src = Path(a.src)
    ld = lambda n: json.load(open(src / n, encoding="utf-8"))
    ev, ver, ppl, pls = ld("events.json"), {v["id"]: v["fields"]["osisRef"] for v in ld("verses.json")}, {p["id"]: p["fields"] for p in ld("people.json")}, {p["id"]: p["fields"] for p in ld("places.json")}
    mine = {p["id"]: p["n"] for p in json.load(open(ROOT / "storia/data/people.json", encoding="utf-8"))["people"]}
    itpl = {}
    for p in json.load(open(ROOT / "mappa/data/places.json", encoding="utf-8"))["places"]:
        k = p["e"].lower(); itpl[k] = None if k in itpl else p["n"]
    out = []
    for e in sorted(ev, key=lambda x: x["fields"]["sortKey"]):
        f = e["fields"]
        sy, d = label(f["startDate"])
        r = None
        vs = sorted((ver[v] for v in f.get("verses", []) if v in ver), key=lambda o: 0)
        if vs:
            b, c, v = vs[0].split(".")[:3]
            bid = OSIS.get(b)
            if bid:
                r = [f"{NOME[bid]} {c}:{v}", f"{bid.lower()}-{c}-{v}"]
        pe = []
        for pid in dict.fromkeys(f.get("participants", [])):
            p = ppl.get(pid)
            if p and len(pe) < 6:
                pe.append([mine.get(p["slug"], p["displayTitle"]), p["slug"] if p["slug"] in mine else 0])
        lo = []
        for pid in dict.fromkeys(f.get("locations", [])):
            p = pls.get(pid)
            if p and len(lo) < 4:
                lo.append(itpl.get(p["displayTitle"].lower()) or p["displayTitle"])
        row = {"n": f["title"], "y": sy if f["startDate"][0] != "-" else -sy, "d": d, "e": era(-sy if f["startDate"][0] == "-" else sy)}
        if dur(f["duration"]): row["u"] = dur(f["duration"])
        if r: row["r"] = r
        if pe: row["p"] = pe
        if lo: row["l"] = lo
        out.append(row)
    fonte = ("Eventi, date e collegamenti: Theographic Bible Metadata (github.com/robertrouse/theographic-bible-metadata), "
             "licenza CC BY-SA 4.0. Questo file ne e' un adattamento e resta sotto la stessa licenza. Date secondo la cronologia di "
             "F. N. Jones e, per gli Atti, di T. Atwood. Titoli in inglese come nel dataset.")
    (ROOT / "storia/data/events.json").write_text(json.dumps({"fonte": fonte, "events": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "eventi")


if __name__ == "__main__":
    main()
