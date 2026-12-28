#!/usr/bin/env python3
"""
Genera le coste antiche (Bibbia/mappa/data/coasts.json): ritocchi alla cartografia che la mappa
disegna solo quando e' scelta un'epoca (il lago di Hula anche senza epoca).

Fonti
  - golfo di Mileto, porto di Efeso, lago di Hula: Ancient World Mapping Center (dal Barrington Atlas
    of the Greek and Roman World), licenza ODbL - git clone --depth 1 https://github.com/AWMC/geodata
    Lo strato "arcaico" (ca. 750-550 a.C.) e' il piu' antico disponibile e vale anche per le epoche
    precedenti, quando i golfi erano semmai ancora piu' ampi.
  - Tiro come isola (fino al 332 a.C.): RICOSTRUZIONE DI QUESTO PROGETTO. La costa dell'isola e' quella
    GSHHG di oggi; il canale e la riva di terraferma sono disegnati a mano (vertici in TYRE_*), coerenti con
    un terrapieno di circa 1 km (Marriner e altri, PNAS 2007). E' indicativa, non rilevata.

Uso (richiede shapely e pyshp):
    python3 tools/build_coasts.py --awmc /percorso/geodata --osm-land /percorso/gshhg.geo.json
"""
import argparse
import json
import sys
from pathlib import Path

import shapefile
from shapely import make_valid
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import linemerge, unary_union

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_basemap import pack  # noqa: E402

# indici delle epoche di periods.json (0 = nessuna epoca scelta)
LAYERS = [("archaic_open_water/archaic_2", [2, 3, 4, 5, 6, 7]),
          ("classical_open_water/classical_open_water2", [8]),
          ("roman_open_water/roman_open_water", [9, 10])]
SITES = {"Efeso": box(27.20, 37.89, 27.45, 38.03), "Mileto": box(27.10, 37.44, 27.60, 37.76)}

TYRE_WATER = [(35.1980, 33.2820), (35.2017, 33.2725), (35.2020, 33.2663), (35.1990, 33.2600),
              (35.2090, 33.2574), (35.2082, 33.2640), (35.2088, 33.2720), (35.2125, 33.2797),
              (35.2120, 33.2840)]
TYRE_SHORES = [[(35.2017, 33.2725), (35.2020, 33.2663)],
               [(35.2125, 33.2797), (35.2088, 33.2720), (35.2082, 33.2640), (35.2090, 33.2574)]]
HULA_ERAS = list(range(11))


def polygons(g):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and not p.is_empty]


def read_shp(path):
    return unary_union([make_valid(shape(s.__geo_interface__)) for s in shapefile.Reader(str(path)).shapes() if s.points])


def ring(pts):
    return pack([(x, y) for x, y in pts])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--awmc", required=True)
    ap.add_argument("--osm-land", required=True)
    args = ap.parse_args()
    phys = Path(args.awmc) / "Physical Data"
    water = phys / "open_water_awmc_work"

    windows = unary_union(list(SITES.values()))
    land = []
    for g in json.loads(Path(args.osm_land).read_text(encoding="utf-8"))["geometries"]:
        for poly in shape(g).geoms:
            if poly.intersects(windows):
                land.append(make_valid(Polygon(poly.exterior)).intersection(windows))
    sea = windows.difference(unary_union(land))
    base = read_shp(water / "openwater_base" / "open_water_base.shp").intersection(windows)

    out = []
    for name, eras in LAYERS:
        ancient = unary_union([base, read_shp(water / (name + ".shp"))])
        fills, shores = [], []
        for site, win in SITES.items():
            # acqua antica che oggi e' terra; l'apertura toglie le schegge dovute alle due coste diverse
            new = ancient.intersection(win).difference(sea).buffer(-0.0015).buffer(0.0015)
            keep = [p for p in polygons(new) if p.area > 2e-4]
            if not keep:
                raise SystemExit(f"{site}: nessuna acqua antica in {name}")
            for p in keep:
                fill = p.union(p.buffer(0.0015).intersection(sea.buffer(0.0006))).simplify(0.0002)   # copre la riva di oggi
                fill = max(polygons(fill), key=lambda q: q.area)
                fills.append(ring(fill.exterior.coords[:-1]))
                shore = p.exterior.difference(sea.buffer(0.002))
                if shore.geom_type == "MultiLineString":
                    shore = linemerge(shore)
                for ln in getattr(shore, "geoms", [shore]):
                    if not ln.is_empty and ln.length > 0.003:
                        shores.append(ring(ln.simplify(0.0004).coords))
        out.append({"eras": eras, "t": "sea", "w": fills, "l": shores})

    out.append({"eras": list(range(1, 9)), "t": "sea", "w": [ring(TYRE_WATER)], "l": [ring(s) for s in TYRE_SHORES]})

    inland = json.loads((phys / "inland_water" / "inland-water-OSM.geojson").read_text(encoding="utf-8"))["features"]
    hula = [f for f in inland if (f["properties"].get("TITLE") or "") == "Semachonitis L."]
    if len(hula) != 1:
        raise SystemExit("lago di Hula non trovato")
    rings = [ring(p.exterior.coords[:-1]) for p in polygons(make_valid(shape(hula[0]["geometry"])))]
    out.append({"eras": HULA_ERAS, "t": "lake", "w": rings, "l": []})

    path = HERE.parent / "Bibbia" / "mappa" / "data" / "coasts.json"
    path.write_text(json.dumps({"q": 1000, "coasts": out}, separators=(",", ":")), encoding="utf-8")
    print(f"coasts.json: {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
