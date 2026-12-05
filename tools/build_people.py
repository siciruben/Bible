#!/usr/bin/env python3
"""Genera Bibbia/storia/data/people.json per la sezione Storia.

Uso:
    git clone --depth 1 https://github.com/robertrouse/theographic-bible-metadata /percorso/theographic
    python3 tools/build_people.py --src /percorso/theographic/json

Dati: Theographic Bible Metadata, CC BY-SA 4.0
(https://github.com/robertrouse/theographic-bible-metadata). Il file generato
e' un adattamento di quei dati e resta sotto la stessa licenza: il blocco
"fonte" dentro people.json e la nota nel piede della pagina servono a questo.

Da Theographic si prendono SOLO identificativo, parentele, numero di versetti e
prima menzione. Le date di nascita e di morte NON si usano: seguono la cronologia
di Ussher e Jones, diversa da quella del portale (vedi people_curated.py).
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from people_curated import P  # noqa: E402

# Nome OSIS (Theographic) -> id del libro nell'app (anche nomi dei file in data/)
OSIS = dict(Gen="GEN", Exod="EXO", Lev="LEV", Num="NUM", Deut="DEU", Josh="JOS", Judg="JDG", Ruth="RUT",
            **{"1Sam": "1SA", "2Sam": "2SA", "1Kgs": "1KI", "2Kgs": "2KI", "1Chr": "1CH", "2Chr": "2CH"},
            Ezra="EZR", Neh="NEH", Esth="EST", Job="JOB", Ps="PSA", Prov="PRO", Eccl="ECC", Song="SNG",
            Isa="ISA", Jer="JER", Lam="LAM", Ezek="EZK", Dan="DAN", Hos="HOS", Joel="JOL", Amos="AMO",
            Obad="OBA", Jonah="JON", Mic="MIC", Nah="NAM", Hab="HAB", Zeph="ZEP", Hag="HAG", Zech="ZEC",
            Mal="MAL", Matt="MAT", Mark="MRK", Luke="LUK", John="JHN", Acts="ACT", Rom="ROM",
            **{"1Cor": "1CO", "2Cor": "2CO"}, Gal="GAL", Eph="EPH", Phil="PHP", Col="COL",
            **{"1Thess": "1TH", "2Thess": "2TH", "1Tim": "1TI", "2Tim": "2TI"}, Titus="TIT", Phlm="PHM",
            Heb="HEB", Jas="JAS", **{"1Pet": "1PE", "2Pet": "2PE", "1John": "1JN", "2John": "2JN", "3John": "3JN"},
            Jude="JUD", Rev="REV")
ID2OSIS = {v: k for k, v in OSIS.items()}

# Nomi dei libri come li scrive gia' la pagina Storia ("Genesi 12:1", "1 Re 6:1")
NOME = dict(GEN="Genesi", EXO="Esodo", LEV="Levitico", NUM="Numeri", DEU="Deuteronomio", JOS="Giosuè",
            JDG="Giudici", RUT="Rut", **{"1SA": "1 Samuele", "2SA": "2 Samuele", "1KI": "1 Re", "2KI": "2 Re",
                                         "1CH": "1 Cronache", "2CH": "2 Cronache"},
            EZR="Esdra", NEH="Neemia", EST="Ester", JOB="Giobbe", PSA="Salmi", PRO="Proverbi", ECC="Ecclesiaste",
            SNG="Cantico", ISA="Isaia", JER="Geremia", LAM="Lamentazioni", EZK="Ezechiele", DAN="Daniele",
            HOS="Osea", JOL="Gioele", AMO="Amos", OBA="Abdia", JON="Giona", MIC="Michea", NAM="Naum",
            HAB="Abacuc", ZEP="Sofonia", HAG="Aggeo", ZEC="Zaccaria", MAL="Malachia", MAT="Matteo",
            MRK="Marco", LUK="Luca", JHN="Giovanni", ACT="Atti", ROM="Romani", **{"1CO": "1 Corinzi", "2CO": "2 Corinzi"},
            GAL="Galati", EPH="Efesini", PHP="Filippesi", COL="Colossesi",
            **{"1TH": "1 Tessalonicesi", "2TH": "2 Tessalonicesi", "1TI": "1 Timoteo", "2TI": "2 Timoteo"},
            TIT="Tito", PHM="Filemone", HEB="Ebrei", JAS="Giacomo",
            **{"1PE": "1 Pietro", "2PE": "2 Pietro", "1JN": "1 Giovanni", "2JN": "2 Giovanni", "3JN": "3 Giovanni"},
            JUD="Giuda", REV="Apocalisse")

# Relazioni del dataset che il portale non afferma (le tradizioni cristiane le leggono in modo diverso):
# Giuseppe come padre di Gesu', Giacomo come figlio di Maria e di Giuseppe e fratello di Gesu'. Gesu': niente "prima menzione"
# (in Theographic e' Genesi 49:10, una lettura messianica).
DROP = {frozenset(("jesus_905", "joseph_1715")), frozenset(("mary_1938", "james_719")),
        frozenset(("joseph_1715", "james_719")), frozenset(("jesus_905", "james_719"))}
NO_PRIMA = {"jesus_905"}

ERE = {"ori", "pat", "esodo", "reg", "div", "esi", "int", "ges", "chi"}


def ref(s):
    """'GEN 12:1' -> (id, cap, ver)"""
    b, cv = s.split()
    c, v = cv.split(":")
    return b, int(c), int(v)


def link(b, c, v):
    """[etichetta, ancora del lettore]: stessa forma di storia/index.html"""
    return [f"{NOME[b]} {c}:{v}", f"{b.lower()}-{c}-{v}"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="cartella json/ di Theographic")
    ap.add_argument("--out", default=str(Path(__file__).parent.parent / "Bibbia/storia/data/people.json"))
    a = ap.parse_args()
    src = Path(a.src)

    people = json.load(open(src / "people.json", encoding="utf-8"))
    verses = json.load(open(src / "verses.json", encoding="utf-8"))
    rec = {p["id"]: p["fields"] for p in people}
    by_slug = {p["fields"]["slug"]: p for p in people}
    vref = {v["id"]: v["fields"]["osisRef"] for v in verses}

    slugs = [x[0] for x in P]
    if len(set(slugs)) != len(slugs):
        sys.exit("slug duplicati: " + str([s for s in slugs if slugs.count(s) > 1]))
    miss = [s for s in slugs if s not in by_slug]
    if miss:
        sys.exit("slug non trovati in Theographic: " + str(miss))
    rid2slug = {by_slug[s]["id"]: s for s in slugs}

    out, warn = [], []
    for slug, nome, era, ruolo, sunto, passi, data, aka in P:
        if era not in ERE:
            sys.exit(f"{slug}: epoca sconosciuta {era}")
        f = by_slug[slug]["fields"]
        tagged = {vref[v] for v in f.get("verses", []) if v in vref}

        # prima menzione: il versetto con osisRef piu' basso in ordine canonico (verseID)
        vid = {}
        for v in f.get("verses", []):
            if v in vref:
                vid[v] = vref[v]
        vrec = {x["id"]: x["fields"]["verseID"] for x in verses if x["id"] in vid}
        prima = min(vrec, key=lambda k: vrec[k]) if vrec else None
        pm = None
        if prima:
            o, c, v = vid[prima].split(".")
            b = OSIS[o]
            pm = link(b, int(c), int(v))

        chiave = []
        for s in passi:
            b, c, v = ref(s)
            osis = f"{ID2OSIS[b]}.{c}.{v}"
            if tagged and osis not in tagged:
                warn.append(f"{nome}: {s} non e' tra i versetti di Theographic")
            chiave.append(link(b, c, v))

        def rel(key):
            val = f.get(key) or []
            if isinstance(val, str):
                val = [val]
            return [rid2slug[r] for r in val if r in rid2slug and frozenset((slug, rid2slug[r])) not in DROP]

        fam = {k: rel(k) for k in ("father", "mother", "partners", "children", "siblings")}
        fam = {k: v for k, v in fam.items() if v}
        o = {"id": slug, "n": nome, "e": era, "r": ruolo, "s": sunto, "k": chiave,
             "c": f.get("verseCount", 0)}
        if data:
            o["d"] = data
        if aka:
            o["a"] = aka
        if pm and pm not in chiave and slug not in NO_PRIMA:
            o["p"] = pm
        if fam:
            o["f"] = fam
        out.append(o)

    # le relazioni vanno in entrambe le direzioni: se A dice B come figlio, B ha A come genitore
    ids = {o["id"]: o for o in out}
    for o in out:
        for k, back in (("children", None), ("partners", "partners"), ("siblings", "siblings")):
            for t in o.get("f", {}).get(k, []):
                if back:
                    ids[t].setdefault("f", {}).setdefault(back, [])
                    if o["id"] not in ids[t]["f"][back]:
                        ids[t]["f"][back].append(o["id"])
    # figli <-> genitori (padre/madre in base al sesso non e' nel nostro elenco: si usa il campo gia' presente)
    for o in out:
        for k in ("father", "mother"):
            for t in o.get("f", {}).get(k, []):
                ids[t].setdefault("f", {}).setdefault("children", [])
                if o["id"] not in ids[t]["f"]["children"]:
                    ids[t]["f"]["children"].append(o["id"])

    # elenco completo dei versetti in cui e' citato ciascun personaggio ("v"): numeri interi
    # libro*1000000+capitolo*1000+versetto in ordine canonico; "b" e' l'ordine dei libri
    order = list(OSIS.values())
    vid_of = {v["id"]: (v["fields"]["verseID"], v["fields"]["osisRef"]) for v in verses}
    for o in out:
        lst = set()
        for v in by_slug[o["id"]]["fields"].get("verses", []):
            if v in vid_of:
                os_, c, vv = vid_of[v][1].split(".")
                if os_ in OSIS:
                    lst.add((vid_of[v][0], order.index(OSIS[os_]) * 1000000 + int(c) * 1000 + int(vv)))
        o["v"] = [x[1] for x in sorted(lst)]

    doc = {
        "fonte": "Parentele, numero di versetti e prima menzione: Theographic Bible Metadata "
                 "(github.com/robertrouse/theographic-bible-metadata), licenza CC BY-SA 4.0 "
                 "(creativecommons.org/licenses/by-sa/4.0/). Questo file ne e' un adattamento e resta "
                 "sotto la stessa licenza. Nomi, riassunti, epoche e date: Bibbia (testi propri).",
        "b": order,
        "people": out,
    }
    dest = Path(a.out)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)} personaggi -> {dest} ({dest.stat().st_size // 1024} KB)")
    for w in warn:
        print("ATTENZIONE:", w)


if __name__ == "__main__":
    main()
