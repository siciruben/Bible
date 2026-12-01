#!/usr/bin/env python3
"""
Assegna un'epoca biblica ai luoghi e agli itinerari della mappa
(genera Bibbia/mappa/data/periods.json).

Nessun dato esterno: l'epoca di un luogo e' dedotta dai versetti in cui
compare (campo "v" di places.json, formato LLCCCVVV: libro, capitolo, versetto)
usando la tabella RULES qui sotto, che assegna ogni libro o intervallo di
capitoli all'epoca in cui e' ambientato il racconto. Le regole e le date sono
una classificazione originale di questo progetto, indicativa e discutibile:
dove gli studiosi non concordano (per esempio la data dell'Esodo) il dato e'
dichiarato come discusso.

I versetti dei libri non databili (Salmi, Giobbe, Proverbi, Ecclesiaste,
Cantico, Gioele, Abdia, genealogie di 1 Cronache 1-9) non assegnano nessuna
epoca: i luoghi citati solo li' compaiono quando il filtro e' su "Tutte".
Non assegnano epoca nemmeno i capitoli che ripercorrono il passato (RETROSPECTIVE).

Limite noto: un luogo e' associato a un'epoca se compare in un testo ambientato
in quell'epoca, quindi i richiami retrospettivi non elencati in RETROSPECTIVE
(per esempio Eden in Ezechiele 28) possono aggiungere epoche in piu'.

Nota: il periodo tra Malachia e i Vangeli (ellenistico e maccabaico) non ha
libri nel canone protestante, quindi non ha un'epoca propria.

Dati in ingresso (gia' nel progetto, OpenBible.info CC BY 4.0):
    Bibbia/mappa/data/places.json, journeys.json

Uso:
    python3 tools/periods.py
"""
import json
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "Bibbia" / "mappa" / "data"

# id, nome, date, descrizione breve (testi originali)
PERIODS = [
    ("origini", "Origini", "tempo non databile",
     "I racconti delle origini: creazione, diluvio e dispersione dei popoli. Il testo non offre date "
     "e molti luoghi (Eden, Babele) hanno una localizzazione incerta."),
    ("patriarchi", "Patriarchi", "II millennio a.C. (datazione discussa)",
     "Abramo, Isacco, Giacobbe e Giuseppe si muovono tra Mesopotamia, Canaan ed Egitto."),
    ("esodo", "Esodo e deserto", "XV o XIII sec. a.C. (datazione discussa)",
     "L'uscita dall'Egitto, il Sinai e i quarant'anni nel deserto fino alle pianure di Moab. "
     "L'itinerario esatto è molto discusso."),
    ("giudici", "Conquista e giudici", "fino a ca. 1050 a.C.",
     "L'ingresso in Canaan sotto Giosuè e l'epoca dei giudici, fino a Samuele: le tribù vivono nel paese "
     "senza un potere centrale. L'inizio dipende dalla data che si attribuisce all'Esodo."),
    ("regno-unito", "Regno unito", "ca. 1050–930 a.C.",
     "Saul, Davide e Salomone: Gerusalemme diventa la capitale e poi la sede del tempio."),
    ("regni-divisi", "Regni divisi", "930–722 a.C.",
     "Dopo Salomone il regno si divide: Israele a nord, con Samaria come capitale, e Giuda a sud, "
     "con Gerusalemme. Il regno del nord cade sotto l'Assiria nel 722 a.C."),
    ("assiria-babilonia", "Assiria, Babilonia ed esilio", "722–539 a.C.",
     "Giuda sopravvive sotto la pressione di Assiria e poi di Babilonia, finché Gerusalemme viene distrutta "
     "nel 586 a.C. e parte della popolazione è deportata."),
    ("persiano", "Periodo persiano", "539–333 a.C.",
     "Con Ciro i giudei possono tornare; si ricostruiscono il tempio e le mura di Gerusalemme. "
     "La regione è una provincia dell'impero persiano."),
    ("gesu", "Vita di Gesù", "ca. 6 a.C. – 30/33 d.C.",
     "Nascita, ministero, morte e risurrezione di Gesù in Galilea, Giudea e dintorni, sotto il dominio romano."),
    ("chiesa", "Chiesa apostolica", "ca. 30–95 d.C.",
     "Dalla Pentecoste ai viaggi di Paolo e alle lettere: il messaggio raggiunge Asia Minore, Grecia e Roma."),
]
PIDX = {p[0]: i for i, p in enumerate(PERIODS)}

# numero del libro (1 = Genesi ... 66 = Apocalisse) -> epoca, oppure [(cap_da, cap_a, epoca), ...]
RULES = {
    1: [(1, 11, "origini"), (12, 50, "patriarchi")],
    2: "esodo", 3: "esodo", 4: "esodo", 5: "esodo",
    6: "giudici", 7: "giudici", 8: "giudici",
    9: [(1, 7, "giudici"), (8, 31, "regno-unito")],                       # 1 Samuele
    10: "regno-unito",                                                     # 2 Samuele
    11: [(1, 11, "regno-unito"), (12, 22, "regni-divisi")],                # 1 Re
    12: [(1, 17, "regni-divisi"), (18, 25, "assiria-babilonia")],          # 2 Re
    13: [(10, 29, "regno-unito")],                                         # 1 Cronache (1-9 genealogie)
    14: [(1, 9, "regno-unito"), (10, 28, "regni-divisi"), (29, 36, "assiria-babilonia")],  # 2 Cronache
    15: "persiano", 16: "persiano", 17: "persiano",                        # Esdra, Neemia, Ester
    # 18-22: Giobbe, Salmi, Proverbi, Ecclesiaste, Cantico -> non databili
    23: "assiria-babilonia", 24: "assiria-babilonia", 25: "assiria-babilonia", 26: "assiria-babilonia",
    27: [(1, 4, "assiria-babilonia"), (5, 6, "persiano"), (7, 8, "assiria-babilonia"), (9, 12, "persiano")],
    28: "regni-divisi",                                                     # Osea
    # 29 Gioele: non databile
    30: "regni-divisi",                                                    # Amos
    # 31 Abdia: non databile
    32: "regni-divisi",                                                    # Giona
    33: "assiria-babilonia", 34: "assiria-babilonia", 35: "assiria-babilonia", 36: "assiria-babilonia",
    37: "persiano", 38: "persiano", 39: "persiano",
}
for b in range(40, 44):
    RULES[b] = "gesu"            # Vangeli
for b in range(44, 67):
    RULES[b] = "chiesa"          # Atti, lettere, Apocalisse

# epoca di ciascun itinerario (controllata contro i riferimenti delle tappe)
JOURNEY_PERIOD = {
    "abramo": "patriarchi", "giacobbe": "patriarchi", "esodo": "esodo", "conquista": "giudici",
    "gesu": "gesu", "esilio": "assiria-babilonia",
    "paolo0": "chiesa", "paolo1": "chiesa", "paolo2": "chiesa", "paolo3": "chiesa", "paolo4": "chiesa",
}


# capitoli che raccontano il passato (discorsi e preghiere che ripercorrono la storia):
# i luoghi citati li' non appartengono all'epoca del libro in cui si trovano
RETROSPECTIVE = {(16, 9), (44, 7), (46, 10), (58, 11)}   # Ne 9, At 7, 1Co 10, Eb 11


def period_of(book, chapter, verse=None):
    if (book, chapter) in RETROSPECTIVE:
        return None
    # la storia di Abramo comincia con la genealogia di Terach, Gen 11:27
    if book == 1 and chapter == 11 and verse is not None and verse >= 27:
        return "patriarchi"
    r = RULES.get(book)
    if r is None:
        return None
    if isinstance(r, str):
        return r
    for a, b, p in r:
        if a <= chapter <= b:
            return p
    return None


def period_of_verse(v):
    return period_of(v // 1_000_000, (v // 1000) % 1000, v % 1000)


def main():
    places = json.loads((DATA / "places.json").read_text(encoding="utf-8"))
    journeys = json.loads((DATA / "journeys.json").read_text(encoding="utf-8"))
    book_no = {b["id"]: i + 1 for i, b in enumerate(places["books"])}

    pmask, per_count, undated = {}, Counter(), 0
    for p in places["places"]:
        mask = 0
        for v in p["v"]:
            pid = period_of_verse(v)
            if pid:
                mask |= 1 << PIDX[pid]
        if mask:
            pmask[p["id"]] = mask
            for i in range(len(PERIODS)):
                if mask >> i & 1:
                    per_count[PERIODS[i][0]] += 1
        else:
            undated += 1

    jmask = {}
    for j in journeys:
        pid = JOURNEY_PERIOD.get(j["id"])
        derived = set()
        for s in j["stops"]:
            code, rest = s["r"].split(" ", 1)
            ch, vs = (int(x) for x in rest.split(":"))
            d = period_of(book_no[code], ch, vs)
            if d:
                derived.add(d)
        if pid is None:
            raise SystemExit(f"itinerario senza epoca: {j['id']} (dedotta: {sorted(derived)})")
        if derived and derived != {pid}:
            print(f"ATTENZIONE {j['id']}: epoca manuale {pid}, dedotta dalle tappe {sorted(derived)}")
        jmask[j["id"]] = 1 << PIDX[pid]

    out = {
        "v": 1,
        "periods": [{"id": i, "n": n, "d": d, "s": s} for i, n, d, s in PERIODS],
        "places": pmask,
        "journeys": jmask,
    }
    (DATA / "periods.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print(f"luoghi con almeno un'epoca: {len(pmask)}  senza epoca: {undated}")
    for pid, *_ in PERIODS:
        print(f"  {pid:18} {per_count[pid]:4} luoghi")


if __name__ == "__main__":
    main()
