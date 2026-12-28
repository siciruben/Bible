#!/usr/bin/env python3
"""
Converte le coste GSHHG a piena risoluzione nel formato letto da build_basemap.py e build_coasts.py
(--osm-land). Il nome dell'opzione e' storico.

Sorgente: GSHHG (Wessel e Smith, 1996), licenza GNU LGPL, preso dal pacchetto basemap-data-hires:
    pip download --no-deps basemap-data-hires && unzip basemap_data_hires-*.whl -d hires

Uso (richiede shapely):
    python3 tools/gshhg_land.py --dir hires/mpl_toolkits/basemap_data --out gshhg.geo.json
"""
import argparse
import json
import struct
from pathlib import Path

from shapely import STRtree, make_valid
from shapely.geometry import Polygon, box

WINDOW = box(-14.0, 4.0, 72.0, 52.0)
# toglie la scalettatura di circa 100 m del dato a piena risoluzione
SMOOTH = 0.0004


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    d = Path(args.dir)
    levels = {1: [], 2: []}       # 1 = terra, 2 = laghi
    with open(d / "gshhs_f.dat", "rb") as f:
        for line in (d / "gshhsmeta_f.dat").read_text().splitlines():
            a = line.split()
            if len(a) < 7 or int(a[0]) not in levels:
                continue
            f.seek(int(a[5]))
            raw = f.read(int(a[6]))
            pts = list(struct.iter_unpack("<ff", raw))
            if len(pts) < 4:
                continue
            p = Polygon(pts)
            if not p.envelope.intersects(WINDOW):
                continue
            s = p.simplify(SMOOTH)
            if s.is_empty or len(s.exterior.coords) < 4:
                s = p
            levels[int(a[0])].append(s)
    lakes = levels[2]
    tree = STRtree(lakes) if lakes else None
    geoms = []
    for land in levels[1]:
        land = make_valid(land)
        holes = []
        if tree is not None:
            holes = [list(lakes[i].exterior.coords) for i in tree.query(land, predicate="contains")]
        for q in getattr(land, "geoms", [land]):
            if q.geom_type == "Polygon":
                geoms.append({"type": "MultiPolygon", "coordinates": [[list(q.exterior.coords), *holes]]})
                holes = []
    Path(args.out).write_text(json.dumps({"type": "GeometryCollection", "geometries": geoms}), encoding="utf-8")
    print(len(geoms), "poligoni di terra,", len(lakes), "laghi")


if __name__ == "__main__":
    main()
