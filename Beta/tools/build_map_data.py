#!/usr/bin/env python3
"""
Genera i dati della mappa biblica (Bibbia/mappa/data/*.json).

Sorgente: OpenBible.info Bible Geocoding Data (CC BY 4.0)
          https://github.com/openbibleinfo/Bible-Geocoding-Data

Uso:
    git clone --depth 1 https://github.com/openbibleinfo/Bible-Geocoding-Data /percorso/geo
    python3 tools/build_map_data.py --geo /percorso/geo

Produce:
    places.json    luoghi: nome italiano/inglese, tipo, coordinate, certezza,
                   ipotesi alternative, versetti
    geo.json       geometrie semplificate (fiumi, regioni, mari, monti)
    journeys.json  itinerari (Paolo, Abramo, Esodo, ...) con tappe risolte
                   sui luoghi del dataset

I nomi italiani vengono ricavati dal testo Riveduta 2020 gia' presente
nell'app (data/it/*.json) allineando i versetti di ciascun luogo; dove
l'allineamento non e' affidabile resta il nome inglese. Le correzioni
manuali stanno in tools/names_it.py.
"""
import argparse
import difflib
import json
import math
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from names_it import ALIASES, OVERRIDES, PREFIX_RULES  # noqa: E402
from journeys import JOURNEYS  # noqa: E402

# ---------------------------------------------------------------- tipi

TYPES_IT = {
    "settlement": "Insediamento", "region": "Regione", "mountain": "Monte",
    "campsite": "Accampamento", "valley": "Valle", "river": "Fiume",
    "gate": "Porta", "hill": "Colle", "island": "Isola", "spring": "Sorgente",
    "structure": "Edificio", "natural area": "Area naturale",
    "body of water": "Mare o lago", "tree": "Albero", "pool": "Vasca",
    "people group": "Popolo", "road": "Strada", "well": "Pozzo",
    "district in settlement": "Quartiere", "mountain range": "Catena montuosa",
    "wadi": "Uadi", "field": "Campo", "garden": "Giardino", "altar": "Altare",
    "hall": "Sala", "cliff": "Rupe", "rock": "Roccia",
    "stone heap": "Cumulo di pietre", "promontory": "Promontorio",
    "canal": "Canale", "mountain pass": "Valico", "mountain ridge": "Crinale",
    "forest": "Foresta", "room": "Stanza", "fortification": "Fortificazione",
    # tipi presenti nel dataset ma non nella tabella originale
    "ford": "Guado", "mine": "Miniera",
    "settlement and spring": "Insediamento e sorgente", "special": "Luogo non localizzabile",
}
# categoria usata da filtri e simboli: s=insediamenti r=regioni m=rilievi w=acque o=altro
CATEGORY = {
    "settlement": "s", "district in settlement": "s", "structure": "s",
    "gate": "s", "hall": "s", "room": "s", "fortification": "s", "altar": "s",
    "settlement and spring": "s",
    "region": "r", "people group": "r", "natural area": "r",
    "mountain": "m", "hill": "m", "mountain range": "m", "mountain ridge": "m",
    "mountain pass": "m", "cliff": "m", "rock": "m", "promontory": "m",
    "valley": "m",
    "river": "w", "body of water": "w", "spring": "w", "pool": "w", "well": "w",
    "wadi": "w", "canal": "w", "ford": "w",
}

# ---------------------------------------------------------------- utilita'


def deacc(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def sort_to_triplet(sort):
    return int(sort[:2]), int(sort[2:5]), int(sort[5:8])


def rd(x, n=3):
    return round(float(x), n)


# ---------------------------------------------------------------- testo italiano


def load_italian(it_dir, meta_path):
    """Ritorna {numero_libro(1..66): [[versetti capitolo 1], [capitolo 2], ...]}."""
    meta = json.loads(Path(meta_path).read_text(encoding="utf-8"))
    out = {}
    for i, b in enumerate(meta["books"], start=1):
        p = Path(it_dir) / (b["id"] + ".json")
        if p.exists():
            out[i] = json.loads(p.read_text(encoding="utf-8"))["c"]
    return out, meta["books"]


def verse_text(it, sort):
    b, c, v = sort_to_triplet(sort)
    try:
        return it[b][c - 1][v - 1]
    except (KeyError, IndexError):
        return ""


# ---------------------------------------------------------------- allineamento dei nomi

TOKEN_RE = re.compile(r"(?<![\w])([A-ZÀ-ÖØ-Þ][\w’'\-]*)")
PHON = [("ph", "f"), ("th", "t"), ("sh", "s"), ("ch", "c"), ("kh", "c"), ("ck", "c"),
        ("ae", "e"), ("oe", "e"), ("k", "c"), ("y", "i"), ("j", "g"), ("w", "v"), ("q", "c")]


def norm(s):
    """Forma fonetica approssimata, per confrontare nomi inglesi e italiani."""
    s = deacc(s).lower()
    s = re.sub(r"[^a-z]", "", s)
    for a, b in PHON:
        s = s.replace(a, b)
    s = s.replace("h", "")
    s = re.sub(r"(.)\1+", r"\1", s)
    return s


def sim(a, b):
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b).ratio()


class Aligner:
    """Trova, per ogni luogo, la parola italiana (Riveduta 2020) che lo nomina."""

    def __init__(self, it):
        self.it = it
        self.common = Counter()      # forma minuscola in mezzo alla frase
        self.cap_mid = Counter()     # forma maiuscola in mezzo alla frase
        self.tok_verses = defaultdict(set)   # norm token -> {sort}
        self.disp = defaultdict(Counter)     # norm token -> forme grafiche
        self._build()

    def _build(self):
        word_re = re.compile(r"[\w’'\-]+")
        for b, chs in self.it.items():
            for c, vs in enumerate(chs, start=1):
                for v, t in enumerate(vs, start=1):
                    sort = b * 1000000 + c * 1000 + v
                    for m in word_re.finditer(t):
                        w = m.group(0).strip("’'-")
                        if not w:
                            continue
                        mid = m.start() > 0 and t[:m.start()].rstrip()[-1:] not in ".;:!?«»—"
                        if w[0].islower():
                            self.common[deacc(w).lower()] += 1
                        elif mid:
                            self.cap_mid[deacc(w).lower()] += 1
                    for m in TOKEN_RE.finditer(t):
                        w = m.group(1).strip("’'-")
                        if len(w) < 3:
                            continue
                        k = deacc(w).lower()
                        self.tok_verses[k].add(sort)
                        self.disp[k][w] += 1

    def is_function_word(self, k):
        return self.common[k] > 3 * (self.cap_mid[k] + 1) and self.common[k] > 15

    def candidates(self, sorts, windows=False):
        """{token_key: n verses del luogo che lo contengono}."""
        S = set(sorts)
        if windows:
            S = set(s + d for s in sorts for d in (-1, 0, 1))
        cnt = Counter()
        for k, vs in self.tok_verses.items():
            if self.is_function_word(k):
                continue
            n = len(vs & S) if len(vs) < len(S) * 3 else len(S & vs)
            if n:
                cnt[k] = n
        return cnt

    def align(self, words, sorts):
        """words: parole inglesi del nome. Ritorna (stringa italiana, affidabilita') o (None, 0)."""
        if not sorts:
            return None, 0.0
        eng_full = norm("".join(words))
        eng_words = [norm(w) for w in words if len(w) > 1]
        best = (0.0, None)
        for windows in (False, True):
            cnt = self.candidates(sorts, windows)
            n = len(sorts)
            for k, hit in cnt.items():
                nk = norm(k)
                s = max([sim(nk, eng_full)] + [sim(nk, w) for w in eng_words])
                if s < 0.6:
                    continue
                cov = hit / n
                prec = hit / max(1, len(self.tok_verses[k]))
                score = s * (0.35 + 0.65 * min(1.0, cov)) * (0.3 + 0.7 * min(1.0, prec * 3))
                if cov >= 0.3 and score > best[0]:
                    best = (score, k)
            if best[1] and best[0] >= 0.45:
                break
        self.last = best[0]
        if best[1] and best[0] >= 0.42:
            form = self.disp[best[1]].most_common(1)[0][0]
            return form, best[0]
        return None, 0.0


def english_words(friendly):
    base = re.sub(r"\s+\d+$", "", friendly)
    return [w for w in re.split(r"[\s\-]+", base) if w and w.lower() not in ("of", "the", "in", "on", "by")]


def has_rule(base):
    return any(re.match(rx, base) for rx, _, _ in PREFIX_RULES)


def italian_name(friendly, sorts, aligner, known):
    """Ritorna (nome italiano, origine) con origine in {override, aligned, english}.
    known: {nome inglese: nome italiano} dei luoghi gia' tradotti (serve per i nomi composti)."""
    base = re.sub(r"\s+\d+$", "", friendly)
    if friendly in OVERRIDES:
        return OVERRIDES[friendly], "override"
    if base in OVERRIDES:
        return OVERRIDES[base], "override"
    for rx, tpl, english_ok in PREFIX_RULES:
        m = re.match(rx, base)
        if not m:
            continue
        core = m.group(1)
        it = known.get(core)
        if it is None:
            it, _ = aligner.align(english_words(core), sorts)
        if it is None and english_ok:
            it = core
        if it is not None:
            return tpl.format(it), "aligned"
        break
    it, _ = aligner.align(english_words(base), sorts)
    if it:
        return it, "aligned"
    return base, "english"


# ---------------------------------------------------------------- geometrie


def dp(points, tol):
    """Douglas-Peucker iterativo."""
    n = len(points)
    if n < 3:
        return points
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        d2 = dx * dx + dy * dy
        md, mi = -1.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            if d2 == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / d2))
                d = math.hypot(px - (ax + t * dx), py - (ay + t * dy))
            if d > md:
                md, mi = d, i
        if md > tol:
            keep[mi] = True
            stack.append((a, mi))
            stack.append((mi, b))
    return [p for p, k in zip(points, keep) if k]


# Terra Santa: qui coste, laghi e fiumi si semplificano molto meno (la mappa ci va vicinissima)
FINE_BOX = (33.8, 29.3, 36.7, 34.0)
FINE_TOL = 0.0006
# contorni di OpenBible per i due laghi: (file, id). Il Mar Morto e' quello antico, col bacino sud
WATER = {"galilea": ("a562fcc.geojson", "gdea47d.geometry"),
         "morto": ("abed304.geojson", "g2e7540.geometry")}


def water_ring(geo_dir, key):
    gf, fid = WATER[key]
    gj = json.loads((Path(geo_dir) / "geometry" / gf).read_text(encoding="utf-8"))
    for f in gj["features"]:
        if fid in (f.get("id"), (f.get("properties") or {}).get("id")):
            return [(p[0], p[1]) for p in f["geometry"]["coordinates"][0]]
    raise SystemExit(f"geometria {fid} non trovata in {gf}")


def dp_fine(points, tol):
    """Douglas-Peucker con tolleranza piu' stretta dentro FINE_BOX."""
    x0, y0, x1, y1 = FINE_BOX
    fine = [x0 <= p[0] <= x1 and y0 <= p[1] <= y1 for p in points]
    out, a = [], 0
    for i in range(1, len(points) + 1):
        if i == len(points) or fine[i] != fine[a]:
            run = dp(points[a:i + 1], min(tol, FINE_TOL) if fine[a] else tol)
            out += run if i == len(points) else run[:-1]
            a = i
    return out


def outside_ring(line, ring):
    """Spezza la linea togliendo i tratti che passano dentro il lago."""
    # prima si infittisce: OSM attraversa il lago con un solo segmento, senza vertici in acqua
    dense = [line[0]]
    for a, b in zip(line, line[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 0.001))
        dense += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    parts, cur, last = [], [], None
    for p in dense:
        if inside(p, ring):
            if cur:
                parts.append(cur + [p])     # il primo punto in acqua chiude il fiume sulla riva
            cur, last = [], p
        else:
            if not cur and parts:
                cur = [last]
            cur.append(p)
    parts.append(cur)
    return [c for c in parts if len(c) > 2]


def simp_line(coords, tol):
    out = dp_fine([(x, y) for x, y in coords], tol)
    return [[rd(x), rd(y)] for x, y in out]


def simp_ring(ring, tol):
    pts = dp([(x, y) for x, y in ring[:-1]], tol)
    if len(pts) < 3:
        return None
    pts.append(pts[0])
    return [[rd(x), rd(y)] for x, y in pts]


def ring_area(r):
    a = 0.0
    for i in range(len(r) - 1):
        a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
    return a / 2


def ring_centroid(r):
    a = ring_area(r)
    if abs(a) < 1e-12:
        return None
    cx = cy = 0.0
    for i in range(len(r) - 1):
        f = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
        cx += (r[i][0] + r[i + 1][0]) * f
        cy += (r[i][1] + r[i + 1][1]) * f
    return cx / (6 * a), cy / (6 * a)


def inside(pt, ring):
    x, y = pt
    c = False
    for i in range(len(ring) - 1):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


LINE_TYPES = {"river", "wadi", "canal", "road"}
AREA_TYPES = {"region", "natural area", "people group", "mountain range", "valley",
              "mountain ridge", "forest"}


def load_geometry(geo_dir, place, res, kind):
    """Cerca nel GeoJSON del luogo la geometria della risoluzione scelta."""
    gf = place.get("geojson_file")
    roles = res.get("geojson_roles") or {}
    if not gf:
        return None
    order = ["simplified_precise", "precise", "simplified_geometry", "geometry"]
    if kind == "line":       # i fiumi a piena risoluzione: la versione "simplified" ha circa 100 punti
        order = ["precise", "geometry", "simplified_precise", "simplified_geometry"]
    fid = None
    for r in order:
        if r in roles:
            fid = roles[r]["id"]
            break
    if not fid:
        return None
    try:
        gj = json.loads((Path(geo_dir) / "geometry" / gf).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    for f in gj["features"]:
        if f.get("id") == fid or (f.get("properties") or {}).get("id") == fid:
            g = f["geometry"]
            if kind == "line" and g["type"] in ("LineString", "MultiLineString"):
                return g
            if kind == "area" and g["type"] in ("Polygon", "MultiPolygon"):
                return g
    return None


def pack_geometry(g, kind, lake=None):
    if kind == "line":
        lines = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        if lake:
            lines = [s for l in lines for s in outside_ring([(x, y) for x, y in l], lake)]
        out = [simp_line(l, 0.004) for l in lines if len(l) > 1]
        out = [l for l in out if len(l) > 1]
        return {"t": "L", "c": out} if out else None
    polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    out = []
    for p in polys:
        outer = simp_ring(p[0], 0.012)
        if outer and abs(ring_area(outer)) > 1e-4:
            out.append(outer)
    return {"t": "P", "c": out} if out else None


# ---------------------------------------------------------------- costruzione


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s or "")


def certainty(score):
    if score >= 500:
        return 3
    if score >= 200:
        return 2
    return 1


def build(args):
    geo = Path(args.geo)
    it, books = load_italian(args.it, args.meta)
    print(f"Testi italiani: {len(it)} libri")
    aligner = Aligner(it)
    anc = [json.loads(l) for l in open(geo / "data" / "ancient.jsonl", encoding="utf-8")]
    print(f"Luoghi nel dataset: {len(anc)}")

    places, geoms = [], {}
    known = {}
    # prima i luoghi senza prefisso (Giordano), poi "Valle del Giordano"; i piu' citati per primi
    anc.sort(key=lambda a: (has_rule(re.sub(r"\s+\d+$", "", a["friendly_id"])), -len(a.get("verses", []))))
    origin = Counter()
    skipped = Counter()
    by_friendly = {}

    for a in anc:
        specials = set()
        for i in a["identifications"]:
            for r in i["resolutions"]:
                if r.get("special"):
                    specials.add(r["special"])
        ma = a.get("modern_associations") or {}
        if not ma and specials & {"not_a_place", "not_a_proper_name", "recursive"} and not (specials & {"unknown_place", "nonspecific_place", "multiple_locations"}):
            skipped["non luogo"] += 1
            continue

        sorts = sorted({int(v["sort"]) for v in a.get("verses", [])})
        if not sorts:
            skipped["senza versetti"] += 1
            continue
        friendly = a["friendly_id"]
        aligner.last = 0.0
        name_it, org = italian_name(friendly, sorts, aligner, known)
        origin[org] += 1
        if org != "english":
            known.setdefault(re.sub(r"\s+\d+$", "", friendly), name_it)

        rec = {"id": a["id"], "n": name_it, "e": friendly}
        res_by_modern = {}
        for i in a["identifications"]:
            for r in i["resolutions"]:
                mb = r.get("modern_basis_id")
                if mb and r.get("lonlat") and mb not in res_by_modern:
                    res_by_modern[mb] = r
        best_res, kind = None, None
        if ma:
            ranked = sorted(ma.items(), key=lambda kv: -kv[1]["score"])
            bid, bm = ranked[0]
            best_res = res_by_modern.get(bid)
        if best_res:
            ptype = best_res.get("type") or (a["types"][0] if a["types"] else "settlement")
            lon, lat = map(float, best_res["lonlat"].split(","))
            rec.update(t=ptype, c=CATEGORY.get(ptype, "o"), ll=[rd(lon), rd(lat)],
                       k=certainty(bm["score"]), m=bm["name"])
            lt = best_res.get("lonlat_type")
            if lt in ("center", "settlement"):
                rec["lt"] = lt[0]          # c=area approssimata, s=dentro un insediamento
            rad = None
            for i in a["identifications"]:
                if i.get("geometry_radius_meters"):
                    rad = i["geometry_radius_meters"]
                    break
            if rad and ma and certainty(bm["score"]) < 3:
                rec["rad"] = int(rad)
            alts = []
            for mid, m in ranked[1:6]:
                r = res_by_modern.get(mid)
                if not r or m["score"] <= 0:
                    continue
                x, y = map(float, r["lonlat"].split(","))
                alts.append({"m": m["name"], "ll": [rd(x), rd(y)], "s": certainty(m["score"])})
            if alts:
                rec["alt"] = alts
            # geometria
            kind = "line" if ptype in LINE_TYPES else ("area" if ptype in AREA_TYPES else None)
            if kind:
                g = load_geometry(geo, a, best_res, kind)
                pg = pack_geometry(g, kind, water_ring(geo, "galilea")) if g else None
                if pg:
                    geoms[a["id"]] = pg
                    rec["g"] = 1
                    if kind == "area":
                        ring = max(pg["c"], key=lambda r: abs(ring_area(r)))
                        c = ring_centroid(ring)
                        if c and inside(c, ring):
                            rec["ll"] = [rd(c[0]), rd(c[1])]
        else:
            ptype = a["types"][0] if a["types"] else "special"
            rec.update(t=ptype, c=CATEGORY.get(ptype, "o"), ll=None, k=0)
            if specials:
                rec["sp"] = sorted(specials)[0]
        if friendly in ALIASES:
            rec["al"] = ALIASES[friendly]
        rec["v"] = sorts
        if args.report:
            rec["_s"] = round(aligner.last, 2) if org == "aligned" else ""
        places.append(rec)
        by_friendly[friendly] = rec

    # ordine: piu' citati per primi (utile per le etichette)
    places.sort(key=lambda p: (-len(p["v"]), p["e"]))

    # itinerari
    journeys, missing = [], []
    for j in JOURNEYS:
        stops = []
        for st in j["stops"]:
            fid, ref = st[0], st[1]
            opts = st[2] if len(st) > 2 else {}
            p = by_friendly.get(fid)
            if not p or not p.get("ll"):
                missing.append((j["id"], fid))
                continue
            s = {"p": p["id"], "r": ref}
            if opts.get("sea"):
                s["sea"] = 1
            if opts.get("via"):
                s["via"] = opts["via"]
            if opts.get("note"):
                s["note"] = opts["note"]
            stops.append(s)
        journeys.append({"id": j["id"], "t": j["t"], "s": j.get("s", ""), "ref": j.get("ref", ""),
                         "c": j["c"], "stops": stops})

    return places, geoms, journeys, origin, skipped, missing, books


def dump(path, obj):
    Path(path).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  {Path(path).name}: {Path(path).stat().st_size / 1024:.0f} KB")


def main():
    root = HERE.parent
    ap = argparse.ArgumentParser()
    ap.add_argument("--geo", required=True, help="cartella con il clone di Bible-Geocoding-Data")
    ap.add_argument("--it", default=str(root / "Bibbia" / "data" / "it"))
    ap.add_argument("--meta", default=str(root / "Bibbia" / "data" / "meta.json"))
    ap.add_argument("--out", default=str(root / "Bibbia" / "mappa" / "data"))
    ap.add_argument("--report", help="scrive un CSV con i nomi per la revisione manuale")
    args = ap.parse_args()
    Path(args.out).mkdir(parents=True, exist_ok=True)

    places, geoms, journeys, origin, skipped, missing, books = build(args)
    print("Nomi:", dict(origin), "| scartati:", dict(skipped))
    if missing:
        print("TAPPE NON RISOLTE:", missing)
    dump(Path(args.out) / "places.json", {
        "types": TYPES_IT,
        "books": [{"id": b["id"], "n": b["n"], "ab": b["ab"]} for b in books],
        "places": [{k: v for k, v in p.items() if k != "_s"} for p in places],
    })
    dump(Path(args.out) / "geo.json", geoms)
    dump(Path(args.out) / "journeys.json", journeys)
    if args.report:
        with open(args.report, "w", encoding="utf-8") as f:
            for p in places:
                f.write(f"{len(p['v'])}\t{p['e']}\t{p['n']}\t{p['t']}\t{p.get('_s', '')}\n")
    print(f"Luoghi: {len(places)} (con coordinate: {sum(1 for p in places if p.get('ll'))}), geometrie: {len(geoms)}")


if __name__ == "__main__":
    main()
