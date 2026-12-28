#!/usr/bin/env python3
"""
Genera la cartografia di base della mappa biblica (Bibbia/mappa/data/base.json):
coste, laghi, fiumi, confini e nomi degli stati moderni, ritagliati sull'area biblica
e semplificati a tre livelli di dettaglio.

Sorgente: Natural Earth (pubblico dominio) - https://www.naturalearthdata.com
          clone consigliato:
    git clone --depth 1 --filter=blob:none --sparse https://github.com/nvkelso/natural-earth-vector ne
    (cd ne && git sparse-checkout set geojson)

Laghi e fiumi biblici, e le coste, NON vengono da Natural Earth (troppo grossolano: Cafarnao finiva
nel lago) ma da:
  - coste: GSHHG a piena risoluzione (LGPL), convertito con tools/gshhg_land.py
  - lago di Galilea, Mar Morto e fiumi (OpenStreetMap, ODbL): Bible-Geocoding-Data di OpenBible
    (vedi build_map_data.py)

Uso (richiede shapely):
    python3 tools/build_basemap.py --ne /percorso/ne/geojson \\
        --osm-land /percorso/gshhg.geo.json --geo /percorso/Bible-Geocoding-Data
"""
import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_map_data import FINE_BOX, dp, dp_fine, outside_ring, water_ring  # noqa: E402

# fiumi presi da OpenBible/OSM: (id del luogo, file, nome, scalerank)
BIBLE_RIVERS = [("ae686c9", "Giordano", 4), ("a012705", "Nilo", 2), ("a62dec4", "Eufrate", 2), ("a38ebfd", "Tigri", 3),
                ("aca7bd9", "Iabboc", 6), ("a4cc324", "Arnon", 6), ("a5a6458", "Chison", 6)]

# area biblica: dalla Spagna (Tarsis) alla Persia, dall'Etiopia al Mar Nero
BBOX = (-14.0, 4.0, 72.0, 52.0)
LODS = [0.045, 0.012, 0.0015]    # tolleranza in gradi dei tre livelli (0 = lontano, 2 = dettaglio)
Q = 1000                        # quantizzazione: millesimi di grado


def clip_ring(ring, box):
    """Sutherland-Hodgman contro un rettangolo."""
    x0, y0, x1, y1 = box
    edges = [
        (lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0)),
        (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1)),
    ]
    pts = [tuple(p[:2]) for p in ring]
    if pts and pts[0] == pts[-1]:
        pts = pts[:-1]
    for inside, cut in edges:
        if not pts:
            break
        out = []
        prev = pts[-1]
        for cur in pts:
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
            prev = cur
        pts = out
    return pts


def bbox_of(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def intersects(b, box):
    return not (b[2] < box[0] or b[0] > box[2] or b[3] < box[1] or b[1] > box[3])


def pack(pts):
    """[x0, y0, dx, dy, ...] in millesimi di grado."""
    out = []
    px = py = 0
    for i, (x, y) in enumerate(pts):
        qx, qy = round(x * Q), round(y * Q)
        if i == 0:
            out += [qx, qy]
        else:
            out += [qx - px, qy - py]
        px, py = qx, qy
    return out


def simplify_ring(pts, tol):
    if len(pts) < 4:
        return None
    r = dp_fine(pts + [pts[0]], tol)
    if len(r) < 4:
        return None
    return r[:-1]


def ring_area(pts):
    q = [(round(x * Q), round(y * Q)) for x, y in pts]
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])))


def polys(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    if geom["type"] == "MultiPolygon":
        return geom["coordinates"]
    return []


def lines(geom):
    if geom["type"] == "LineString":
        return [geom["coordinates"]]
    if geom["type"] == "MultiLineString":
        return geom["coordinates"]
    return []


def polygon_layer(features, min_area=0.0, drop_small=0.0):
    """Ritorna una lista (uno per LOD) di anelli impacchettati."""
    rings = []
    for f in features:
        for poly in polys(f["geometry"]):
            for ring in poly:
                bb = bbox_of(ring)
                if not intersects(bb, BBOX):
                    continue
                inside_all = bb[0] >= BBOX[0] and bb[1] >= BBOX[1] and bb[2] <= BBOX[2] and bb[3] <= BBOX[3]
                pts = [tuple(p[:2]) for p in ring[:-1]] if inside_all else clip_ring(ring, BBOX)
                if len(pts) >= 3:
                    rings.append(pts)
    out = []
    for lod, tol in enumerate(LODS):
        lvl = []
        for pts in rings:
            b = bbox_of(pts)
            # scarta gli isolotti piu' piccoli della tolleranza (nei livelli lontani)
            fine = intersects(b, FINE_BOX) and lod == 2
            if max(b[2] - b[0], b[3] - b[1]) < (0.002 if fine else 0.004 if lod == 2 and not drop_small else max(tol * 2.2, drop_small)):
                continue
            r = simplify_ring(pts, tol)
            # scarta gli anelli che, arrotondati ai millesimi di grado, si riducono a una linea
            if r and ring_area(r) > 2:
                lvl.append(pack(r))
        out.append(lvl)
    return out


def line_layer(features, tol, keep=None):
    out = []
    for f in features:
        if keep and not keep(f["properties"]):
            continue
        for ln in lines(f["geometry"]):
            run = []
            for p in ln:
                x, y = p[0], p[1]
                if BBOX[0] <= x <= BBOX[2] and BBOX[1] <= y <= BBOX[3]:
                    run.append((x, y))
                else:
                    if len(run) > 1:
                        out.append((f["properties"], run))
                    run = []
            if len(run) > 1:
                out.append((f["properties"], run))
    return out


def osm_land(path):
    """Solo i contorni esterni (la linea di costa): i buchi sono acque interne, usate per i laghi."""
    from shapely import make_valid
    from shapely.geometry import Polygon, box, shape
    window = box(*BBOX)
    coast, holes = [], []
    for g in json.loads(Path(path).read_text(encoding="utf-8"))["geometries"]:
        for poly in shape(g).geoms:
            if not poly.intersects(window):
                continue
            holes += [h for h in map(Polygon, poly.interiors) if h.area > 0.0015 and h.intersects(window)]
            c = make_valid(Polygon(poly.exterior)).intersection(window)
            for q in getattr(c, "geoms", [c]):
                if q.geom_type == "Polygon":
                    coast.append({"geometry": {"type": "Polygon", "coordinates": [list(q.exterior.coords)]}})
    return coast, holes


def lake_features(ne_lakes, holes, geo):
    """Laghi veri (senza i bacini artificiali moderni), col contorno OSM quando c'e'."""
    from shapely import make_valid
    from shapely.geometry import shape
    out = [{"geometry": {"type": "Polygon", "coordinates": [water_ring(geo, k)]}} for k in ("galilea", "morto")]
    for f in ne_lakes:
        p = f["properties"]
        if (p.get("scalerank") or 9) > 5 or p.get("featurecla") == "Reservoir" or p.get("name") in ("Sea of Galilee", "Dead Sea"):
            continue
        old = make_valid(shape(f["geometry"]))
        new = [h for h in map(make_valid, holes) if h.intersects(old) and h.intersection(old).area > 0.4 * h.area]
        if new and 0.6 < sum(h.area for h in new) / old.area < 1.6:
            for h in new:
                for q in getattr(h, "geoms", [h]):
                    out.append({"geometry": {"type": "Polygon", "coordinates": [list(q.exterior.coords)]}})
        else:
            out.append(f)
    return out


def bible_rivers(geo):
    lake = water_ring(geo, "galilea")
    out = []
    for pid, name, rank in BIBLE_RIVERS:
        gj = json.loads((Path(geo) / "geometry" / (pid + ".geojson")).read_text(encoding="utf-8"))
        for f in gj["features"]:
            fid = f.get("id") or f["properties"].get("id") or ""
            if not fid.endswith(".geometry"):
                continue
            for ln in lines(f["geometry"]):
                for part in outside_ring([(p[0], p[1]) for p in ln], lake):
                    out.append((name, rank, part))
    return out


def not_duplicated(run, rivers, near=0.08):
    """Toglie dai fiumi Natural Earth i tratti gia' coperti dal tracciato preciso."""
    cells = {(round(x / near), round(y / near)) for _, _, part in rivers for x, y in part}
    parts, cur = [], []
    for x, y in run:
        cx, cy = round(x / near), round(y / near)
        if any((cx + i, cy + j) in cells for i in (-1, 0, 1) for j in (-1, 0, 1)):
            parts.append(cur)
            cur = []
        else:
            cur.append((x, y))
    parts.append(cur)
    return [p for p in parts if len(p) > 1]


# etichette di mari e oceani non presenti fra i luoghi biblici: (nome, lon, lat, angolo, dimensione)
SEAS = [
    ("Mar Mediterraneo", 19.0, 34.3, 0, 3),
    ("Mar Egeo", 25.2, 38.9, -12, 2),
    ("Mar Ionio", 18.6, 38.2, 35, 1),
    ("Mar Adriatico", 15.3, 42.9, 35, 1),
    ("Mar Tirreno", 12.3, 39.8, 0, 1),
    ("Mar Nero", 34.0, 43.2, 0, 2),
    ("Mar Caspio", 50.6, 41.3, 70, 2),
    ("Golfo Persico", 51.8, 27.6, -35, 2),
    ("Mar Arabico", 62.0, 17.0, 0, 2),
    ("Golfo di Aden", 47.5, 12.5, -12, 1),
    ("Oceano Atlantico", -9.5, 36.2, 0, 2),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ne", required=True, help="cartella geojson di natural-earth-vector")
    ap.add_argument("--osm-land", required=True, help="coste prodotte da gshhg_land.py")
    ap.add_argument("--geo", required=True, help="cartella con il clone di Bible-Geocoding-Data")
    ap.add_argument("--out", default=str(HERE.parent / "Bibbia" / "mappa" / "data" / "base.json"))
    args = ap.parse_args()
    ne = Path(args.ne)

    def load(name):
        return json.loads((ne / name).read_text(encoding="utf-8"))["features"]

    print("land...")
    coast, holes = osm_land(args.osm_land)
    land = polygon_layer(coast)
    print("  anelli per livello:", [len(l) for l in land], " punti:", [sum(len(r) // 2 for r in l) for l in land])
    print("lakes...")
    lakes_f = lake_features(load("ne_10m_lakes.geojson"), holes, args.geo)
    lakes = polygon_layer(lakes_f, drop_small=0.05)
    print("  anelli per livello:", [len(l) for l in lakes])
    print("rivers...")
    riv = line_layer(load("ne_10m_rivers_lake_centerlines.geojson"), 0.004,
                     keep=lambda p: (p.get("scalerank") or 9) <= 8)
    precise = bible_rivers(args.geo)
    rivers = []
    for props, run in riv:
        for part in not_duplicated(run, precise):
            r = dp(part, 0.004)
            if len(r) > 1:
                rivers.append({"s": int(props.get("scalerank") or 8), "n": props.get("name_it") or props.get("name") or "", "p": pack(r)})
    for name, rank, part in precise:
        r = dp_fine(part, 0.004)
        if len(r) > 1:
            rivers.append({"s": rank, "n": name, "p": pack(r)})
    print("  fiumi:", len(rivers))
    print("borders...")
    bl = line_layer(load("ne_10m_admin_0_boundary_lines_land.geojson"), 0.004)
    borders = [pack(dp(run, 0.004)) for _, run in bl]
    print("  tratti:", len(borders))
    print("countries...")
    countries = []
    for f in load("ne_10m_admin_0_countries.geojson"):
        p = f["properties"]
        x, y = p.get("LABEL_X"), p.get("LABEL_Y")
        if x is None or not (BBOX[0] < x < BBOX[2] and BBOX[1] < y < BBOX[3]):
            continue
        name = p.get("NAME_IT") or p.get("NAME")
        countries.append([name, round(x, 2), round(y, 2), int(p.get("LABELRANK") or 5)])
    countries.sort(key=lambda c: c[3])
    print("  stati:", len(countries))
    base = {
        "bbox": BBOX, "q": Q,
        "land": land, "lakes": lakes, "rivers": rivers, "borders": borders,
        "countries": countries,
        "seas": [list(s) for s in SEAS],
        "credit": "© OpenStreetMap (ODbL), Natural Earth",
    }
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(base, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"base.json: {Path(args.out).stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
