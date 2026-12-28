#!/usr/bin/env python3
"""
Genera i territori storici schematici della mappa (Bibbia/mappa/data/territories.json).

Per ogni epoca biblica con confini significativi c'e' uno o piu' "fotogrammi": un
insieme di poligoni (regni, imperi, province) con il loro stato ad una data approssimata.

PROVENIENZA E LICENZA
    I poligoni sono disegnati a mano per questo progetto (vertici lon/lat scritti qui sotto)
    e NON derivano da dataset o atlanti di terzi: nessuna licenza esterna da rispettare.
    Sono volutamente schematici: i confini antichi erano fluidi e spesso discussi, e
    l'interfaccia lo dichiara. I poligoni sono ritagliati sulla terraferma al momento del
    disegno, quindi sul lato mare possono sconfinare liberamente.

CONTROLLI
    CHECKS elenca luoghi (coordinate prese da places.json, OpenBible CC BY 4.0) che devono
    cadere dentro un dato territorio, o fuori da esso, in un dato fotogramma. Lo script
    si ferma se un controllo fallisce: serve a scoprire errori di disegno.

Uso:
    python3 tools/territories.py
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_map_data import dp  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "Bibbia" / "mappa" / "data"

# indici di colore (tavolozza REGION_HUES dell'app): 0 terracotta, 1 verde, 2 blu, 3 viola,
# 4 ocra, 5 cremisi, 6 verde acqua, 7 bruno
H_ISRAELE, H_GIUDA, H_FILISTIA, H_FENICIA, H_ARAM, H_AMMON, H_MOAB, H_EDOM, H_EGITTO = 0, 4, 2, 6, 3, 7, 1, 5, 7
H_ASSIRIA, H_BABILONIA, H_PERSIA, H_MEDIA, H_LIDIA, H_ELAM = 5, 3, 2, 1, 4, 6


def T(n, h, c, l=None, p=1):
    """territorio: nome, colore, vertici, posizione etichetta, precisione (1 approssimato, 2 discreto)"""
    return {"n": n, "h": h, "c": c, "l": l, "p": p}


# ----------------------------------------------------------------------------- forme condivise
# Regola di disegno: due territori confinanti usano ESATTAMENTE gli stessi vertici sul confine comune
# (cosi' non restano ne' sovrapposizioni ne' fessure). L'audit in fondo al file lo verifica.
EGITTO = [(25.0, 31.7), (33.9, 31.2), (34.1, 30.4), (35.0, 29.55), (35.0, 28.0), (34.0, 24.0), (25.0, 24.0)]

FILISTIA = [(34.15, 31.30), (34.40, 31.28), (34.70, 31.45), (34.78, 31.57), (34.95, 31.72),
            (34.92, 31.90), (34.55, 31.98), (34.10, 31.60)]

FENICIA = [(34.90, 33.05), (35.10, 33.08), (35.55, 33.42), (35.75, 33.80), (35.95, 34.30),
           (36.10, 34.50), (36.05, 34.85), (35.50, 35.00), (34.90, 34.50)]

EDOM = [(35.25, 30.90), (35.50, 31.10), (35.60, 30.92), (36.45, 30.90), (36.45, 30.30),
        (35.90, 29.60), (35.0, 29.55), (35.0, 29.95), (35.25, 30.45)]

# ----------------------------------------------------------------------------- regno unito (ca. 960 a.C.)
ISRAELE_A = [(35.10, 33.08), (35.55, 33.42), (36.10, 33.28), (36.45, 32.85), (36.40, 32.40),
             (36.10, 32.20), (35.85, 32.10), (35.85, 31.52), (35.58, 31.52), (35.50, 31.10),
             (35.25, 30.90), (34.60, 30.80), (34.25, 30.95), (34.30, 31.29), (34.40, 31.28),
             (34.70, 31.45), (34.78, 31.57), (34.95, 31.72), (34.92, 31.90), (34.55, 31.98),
             (34.50, 33.00)]
ARAM_A = [(35.55, 33.42), (35.75, 33.80), (35.95, 34.30), (36.10, 34.50), (37.00, 34.60),
          (37.40, 33.80), (37.10, 32.90), (36.45, 32.85), (36.10, 33.28)]
AMMON_A = [(35.85, 32.10), (36.10, 32.20), (36.40, 32.40), (36.80, 32.10), (36.45, 31.60),
           (36.10, 31.45), (35.85, 31.52)]
MOAB_A = [(35.58, 31.52), (35.85, 31.52), (36.10, 31.45), (36.45, 31.60), (36.45, 30.90),
          (35.60, 30.92), (35.50, 31.10)]

# ----------------------------------------------------------------------------- regni divisi (ca. 850 a.C.)
ISRAELE_B = [(35.10, 33.08), (35.55, 33.42), (36.00, 33.25), (36.30, 32.85), (36.40, 32.40),
             (36.10, 32.20), (35.85, 32.10), (35.85, 31.82), (35.55, 31.82), (35.05, 31.82),
             (34.92, 31.90), (34.55, 31.98), (34.50, 33.00)]
GIUDA_B = [(34.92, 31.90), (35.05, 31.82), (35.55, 31.82), (35.55, 31.52), (35.50, 31.10),
           (35.25, 30.90), (34.60, 30.80), (34.25, 30.95), (34.30, 31.29), (34.40, 31.28),
           (34.70, 31.45), (34.78, 31.57), (34.95, 31.72)]
ARAM_B = [(35.55, 33.42), (35.75, 33.80), (35.95, 34.30), (36.10, 34.50), (37.00, 34.60),
          (37.40, 33.80), (37.10, 32.90), (36.30, 32.85), (36.00, 33.25)]
AMMON_B = [(35.85, 32.10), (36.10, 32.20), (36.40, 32.40), (36.80, 32.10), (36.45, 31.60),
           (36.10, 31.45), (35.85, 31.82)]
MOAB_B = [(35.55, 31.82), (35.85, 31.82), (36.10, 31.45), (36.45, 31.60), (36.45, 30.90),
          (35.60, 30.92), (35.50, 31.10), (35.55, 31.52)]
ASSIRIA_850 = [(39.0, 37.2), (41.0, 37.6), (43.5, 37.4), (44.8, 36.8), (45.0, 35.0), (44.0, 34.0),
               (42.5, 34.2), (41.0, 35.0), (39.5, 35.8)]

# ----------------------------------------------------------------------------- Assiria (ca. 700 a.C.)
ASSIRIA_700 = [(34.92, 31.90), (35.05, 31.82), (35.55, 31.82), (35.85, 31.82), (35.85, 32.10),
               (36.10, 32.20), (36.40, 32.40), (36.80, 32.10), (38.5, 32.4), (40.5, 32.0),
               (43.0, 31.2), (44.5, 30.3), (47.0, 29.9), (48.3, 30.2), (48.0, 31.5), (47.2, 32.6),
               (46.6, 34.0), (46.0, 35.5), (45.2, 36.8), (44.5, 37.3), (42.5, 37.4), (40.5, 37.4),
               (38.0, 37.2), (36.3, 36.9), (36.0, 36.0), (35.5, 35.0), (34.50, 33.00), (34.55, 31.98)]
ELAM = [(46.6, 34.0), (47.2, 32.6), (48.0, 31.5), (48.3, 30.2), (50.5, 29.5), (52.5, 29.0),
        (53.5, 30.5), (51.0, 32.0), (49.5, 33.5), (47.8, 34.2)]

# ----------------------------------------------------------------------------- Babilonia (ca. 590 a.C.)
BABILONIA_590 = [(33.9, 31.2), (34.1, 30.4), (35.0, 29.55), (36.3, 29.8), (37.5, 30.6), (39.5, 31.5),
                 (41.0, 31.6), (43.0, 31.2), (44.5, 30.3), (47.0, 29.9), (48.3, 30.2), (48.0, 31.5),
                 (47.2, 32.6), (46.6, 34.0), (46.0, 35.5), (45.2, 36.8), (44.5, 37.3), (42.5, 37.4),
                 (40.5, 37.4), (38.0, 37.2), (36.3, 36.9), (36.0, 36.0), (35.5, 35.0), (34.5, 33.0),
                 (34.0, 31.5)]
MEDIA_590 = [(35.0, 41.8), (41.0, 41.5), (45.0, 41.5), (48.5, 41.0), (50.0, 38.5), (53.5, 37.0),
             (56.0, 36.5), (57.5, 34.0), (55.0, 31.5), (52.5, 29.5), (51.5, 28.0), (49.5, 29.8),
             (48.3, 30.2), (48.0, 31.5), (47.2, 32.6), (46.6, 34.0), (46.0, 35.5), (45.2, 36.8),
             (44.5, 37.3), (42.5, 37.4), (40.5, 37.4), (38.0, 37.2), (36.3, 36.9), (35.0, 37.5)]
LIDIA_590 = [(25.8, 40.3), (29.0, 41.2), (33.0, 41.6), (35.0, 41.8), (35.0, 37.5), (34.0, 36.4),
             (30.0, 36.0), (26.5, 36.3)]

# ----------------------------------------------------------------------------- periodo persiano (ca. 500 a.C.)
PERSIA_500 = [(25.0, 24.0), (34.0, 24.0), (35.0, 28.0), (35.0, 29.55), (37.0, 30.5), (39.5, 31.0),
              (43.0, 30.5), (47.0, 29.9), (48.5, 29.5), (50.5, 27.6), (53.5, 26.8), (56.5, 26.2),
              (57.5, 25.0), (60.0, 24.8), (63.0, 24.9), (66.5, 24.8), (68.5, 24.0), (72.0, 24.5),
              (72.0, 34.5), (70.0, 36.5), (68.5, 38.0), (69.5, 40.5), (67.0, 42.0), (64.0, 43.5),
              (60.5, 43.5), (58.0, 42.5), (55.0, 41.5), (53.5, 40.0), (53.5, 37.5), (50.5, 37.0),
              (49.0, 38.5), (48.5, 41.5), (45.0, 41.5), (41.5, 41.7), (38.0, 41.2), (34.0, 42.0),
              (31.0, 41.3), (28.5, 41.3), (26.0, 40.3), (26.0, 38.5), (27.5, 36.5), (30.0, 36.2),
              (31.5, 35.5), (31.5, 34.0), (33.0, 32.5), (33.9, 31.3),
              (30.0, 31.5), (25.0, 31.8), (21.0, 33.0), (21.0, 28.0)]
TRANSEUFRATENE = [(34.0, 31.25), (35.0, 29.55), (37.0, 30.5), (38.5, 32.0), (40.5, 34.0), (40.8, 36.5),
                  (38.5, 37.0), (36.3, 37.0), (35.0, 37.0), (33.0, 36.4), (31.5, 35.5), (31.5, 34.0),
                  (33.0, 32.5)]
YEHUD = [(35.00, 31.95), (35.50, 31.95), (35.50, 31.45), (35.05, 31.40), (34.95, 31.70)]
SAMARIA_P = [(34.95, 32.60), (35.55, 32.60), (35.50, 31.95), (35.00, 31.95), (34.85, 32.20)]

# ----------------------------------------------------------------------------- epoca di Gesu' (ca. 30 d.C.)
GIUDEA_30 = [(34.50, 32.60), (34.95, 32.60), (35.25, 32.55), (35.57, 32.45), (35.52, 31.85),
             (35.60, 31.50), (35.45, 31.10), (35.25, 30.95), (34.60, 30.95), (34.30, 31.30)]
GALILEA_30 = [(35.10, 33.05), (35.62, 33.18), (35.66, 32.80), (35.57, 32.45), (35.25, 32.55),
              (34.95, 32.60), (34.80, 32.95)]
PEREA_30 = [(35.57, 32.45), (36.02, 32.40), (35.98, 31.60), (35.60, 31.50), (35.52, 31.85)]
FILIPPO_30 = [(35.62, 33.30), (36.10, 33.30), (36.45, 32.90), (36.50, 32.45), (36.02, 32.40),
              (35.57, 32.45), (35.66, 32.80), (35.62, 33.18)]
SIRIA_30 = [(34.95, 33.00), (35.10, 33.05), (35.62, 33.18), (35.62, 33.30), (36.10, 33.30),
            (36.45, 32.90), (38.5, 32.8), (40.5, 34.3), (40.5, 36.8), (37.5, 37.2), (36.2, 36.9),
            (35.3, 36.5), (34.8, 36.5), (34.5, 34.0)]
NABATEA_30 = [(35.60, 31.50), (35.98, 31.60), (37.2, 31.2), (38.0, 29.8), (36.5, 28.5), (35.0, 28.8),
              (35.0, 29.55), (35.0, 29.95), (35.25, 30.45), (35.25, 30.95), (35.45, 31.10)]

# ----------------------------------------------------------------------------- Chiesa apostolica (ca. 60 d.C.)
GIUDEA_60 = [(34.50, 32.60), (34.80, 32.95), (35.10, 33.05), (35.62, 33.18), (35.66, 32.80),
             (35.57, 32.45), (36.02, 32.40), (35.98, 31.60), (35.60, 31.50), (35.45, 31.10),
             (35.25, 30.95), (34.60, 30.95), (34.30, 31.30)]
ASIA_60 = [(26.0, 40.2), (28.5, 40.3), (30.2, 40.0), (30.2, 37.6), (29.2, 36.9), (27.5, 36.3), (26.0, 37.0)]
BITINIA_60 = [(27.5, 41.1), (31.0, 41.3), (35.5, 42.0), (39.5, 41.0), (39.0, 40.4), (38.5, 40.0),
              (35.2, 40.0), (33.0, 39.9), (30.2, 40.0), (28.5, 40.3)]
GALAZIA_60 = [(30.2, 40.0), (33.0, 39.9), (35.2, 40.0), (35.2, 37.3), (33.5, 36.4), (32.6, 37.2),
              (31.0, 37.6), (30.2, 37.6)]
PANFILIA_60 = [(29.2, 36.9), (30.2, 37.6), (31.0, 37.6), (32.6, 37.2), (33.5, 36.4), (33.5, 35.8), (29.0, 35.8)]
CAPPADOCIA_60 = [(35.2, 40.0), (38.5, 40.0), (39.8, 38.5), (38.0, 37.3), (35.2, 37.3)]
CIPRO_60 = [(32.2, 34.5), (34.7, 34.5), (34.7, 35.8), (32.2, 35.8)]
MACEDONIA_60 = [(19.4, 39.7), (20.6, 41.8), (22.5, 42.0), (24.7, 41.8), (24.7, 40.6), (24.2, 39.7),
                (22.5, 39.7), (21.0, 39.7)]
ACAIA_60 = [(19.0, 39.7), (21.0, 39.7), (22.5, 39.7), (24.2, 39.7), (24.6, 38.0), (24.0, 36.3),
            (22.0, 35.8), (19.0, 36.5)]
CRETA_60 = [(23.4, 34.8), (26.4, 34.8), (26.4, 35.7), (23.4, 35.7)]
SIRIA_60 = [(34.95, 33.00), (35.10, 33.05), (35.62, 33.18), (35.62, 33.30), (36.10, 33.30), (36.45, 32.90),
            (38.5, 32.8), (40.5, 34.3), (40.5, 36.8), (39.8, 38.5), (38.0, 37.3), (35.2, 37.3),
            (33.5, 36.4), (33.5, 35.8), (35.1, 35.8), (35.1, 34.0)]


FRAMES = [
    dict(id="unito-960", era="regno-unito", t="Regno unito", y="ca. 960 a.C.",
         z=[T("Israele", H_ISRAELE, ISRAELE_A, (35.75, 32.55), 2), T("Filistia", H_FILISTIA, FILISTIA, (34.55, 31.62)),
            T("Fenicia", H_FENICIA, FENICIA, (35.55, 33.95)), T("Aram", H_ARAM, ARAM_A, (36.6, 33.9)),
            T("Ammon", H_AMMON, AMMON_A, (36.35, 31.95)), T("Moab", H_MOAB, MOAB_A, (35.95, 31.1)),
            T("Edom", H_EDOM, EDOM, (35.75, 30.1)), T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5))]),
    dict(id="divisi-850", era="regni-divisi", t="Israele e Giuda", y="ca. 850 a.C.",
         z=[T("Israele", H_ISRAELE, ISRAELE_B, (35.65, 32.6), 2), T("Giuda", H_GIUDA, GIUDA_B, (35.0, 31.2), 2),
            T("Filistia", H_FILISTIA, FILISTIA, (34.55, 31.62)), T("Fenicia", H_FENICIA, FENICIA, (35.55, 33.95)),
            T("Aram", H_ARAM, ARAM_B, (36.6, 33.9)), T("Ammon", H_AMMON, AMMON_B, (36.35, 31.95)),
            T("Moab", H_MOAB, MOAB_B, (35.95, 31.1)), T("Edom", H_EDOM, EDOM, (35.75, 30.1)),
            T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5)), T("Assiria", H_ASSIRIA, ASSIRIA_850, (42.0, 36.1))]),
    dict(id="assiria-700", era="assiria-babilonia", t="L'impero assiro", y="ca. 700 a.C.",
         z=[T("Assiria", H_ASSIRIA, ASSIRIA_700, (41.5, 34.6)), T("Giuda", H_GIUDA, GIUDA_B, (35.1, 31.2), 2),
            T("Filistia", H_FILISTIA, FILISTIA, (34.55, 31.62)), T("Ammon", H_AMMON, AMMON_B, (36.35, 31.95)),
            T("Moab", H_MOAB, MOAB_B, (35.95, 31.1)), T("Edom", H_EDOM, EDOM, (35.75, 30.1)),
            T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5)), T("Elam", H_ELAM, ELAM, (50.5, 31.2))]),
    dict(id="babilonia-590", era="assiria-babilonia", t="L'impero babilonese", y="ca. 590 a.C.",
         z=[T("Babilonia", H_BABILONIA, BABILONIA_590, (41.5, 34.4)), T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5)),
            T("Media", H_MEDIA, MEDIA_590, (49.5, 36.5)), T("Lidia", H_LIDIA, LIDIA_590, (30.5, 39.2))]),
    dict(id="persia-500", era="persiano", t="L'impero persiano", y="ca. 500 a.C.",
         z=[T("Persia", H_PERSIA, PERSIA_500, (55.0, 34.0)),
            T("Transeufratene", H_BABILONIA, TRANSEUFRATENE, (37.4, 33.4)),
            T("Samaria", H_ISRAELE, SAMARIA_P, (35.2, 32.35), 2), T("Yehud", H_GIUDA, YEHUD, (35.25, 31.6), 2)]),
    dict(id="roma-30", era="gesu", t="La Palestina romana", y="ca. 30 d.C.",
         z=[T("Giudea", H_ISRAELE, GIUDEA_30, (35.0, 31.5), 2), T("Galilea", H_GIUDA, GALILEA_30, (35.35, 32.85), 2),
            T("Perea", H_FENICIA, PEREA_30, (35.8, 32.0), 2), T("Iturea", H_MOAB, FILIPPO_30, (36.05, 32.95), 2),
            T("Siria", H_ARAM, SIRIA_30, (38.0, 35.0)), T("Nabatea", H_EDOM, NABATEA_30, (36.5, 30.2)),
            T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5))]),
    dict(id="roma-60", era="chiesa", t="Le province romane", y="ca. 60 d.C.",
         z=[T("Giudea", H_ISRAELE, GIUDEA_60, (35.0, 31.4), 2), T("Iturea", H_MOAB, FILIPPO_30, (36.05, 32.95), 2),
            T("Siria", H_ARAM, SIRIA_60, (38.0, 35.2)),
            T("Cipro", H_MOAB, CIPRO_60, (33.3, 35.0), 2), T("Asia", H_LIDIA, ASIA_60, (28.2, 38.8)),
            T("Bitinia e Ponto", H_PERSIA, BITINIA_60, (34.0, 41.0)), T("Galazia", H_ASSIRIA, GALAZIA_60, (33.2, 38.6)),
            T("Panfilia e Licia", H_FENICIA, PANFILIA_60, (30.6, 36.6), 2),
            T("Cappadocia", H_BABILONIA, CAPPADOCIA_60, (37.0, 38.8)),
            T("Macedonia", H_ISRAELE, MACEDONIA_60, (22.4, 41.0), 2), T("Acaia", H_PERSIA, ACAIA_60, (22.0, 38.4), 2),
            T("Creta", H_EGITTO, CRETA_60, (24.9, 35.2), 2), T("Egitto", H_EGITTO, EGITTO, (30.5, 27.5)),
            T("Nabatea", H_EDOM, NABATEA_30, (36.5, 30.2))]),
]

# (fotogramma, territorio, luogo, deve_essere_dentro)
CHECKS = [
    ("unito-960", "Israele", "Gerusalemme", True), ("unito-960", "Israele", "Dan", True),
    ("unito-960", "Israele", "Beer-Sceba", True), ("unito-960", "Filistia", "Gaza", True),
    ("unito-960", "Filistia", "Asdod", True), ("unito-960", "Filistia", "Gat", True),
    ("unito-960", "Filistia", "Ioppe", False), ("unito-960", "Fenicia", "Tiro", True),
    ("unito-960", "Fenicia", "Sidone", True), ("unito-960", "Aram", "Damasco", True),
    ("unito-960", "Ammon", "Rabba", True), ("unito-960", "Moab", "Dibon", True),
    ("unito-960", "Edom", "Bosra", True),
    ("divisi-850", "Giuda", "Gerusalemme", True), ("divisi-850", "Giuda", "Ebron", True),
    ("divisi-850", "Giuda", "Lachis", True), ("divisi-850", "Giuda", "Betel", False),
    ("divisi-850", "Israele", "Betel", True), ("divisi-850", "Israele", "Samaria", True),
    ("divisi-850", "Israele", "Gerico", True), ("divisi-850", "Israele", "Dan", True),
    ("divisi-850", "Filistia", "Gaza", True), ("divisi-850", "Aram", "Damasco", True),
    ("divisi-850", "Moab", "Dibon", True), ("divisi-850", "Moab", "Chesbon", True),
    ("divisi-850", "Ammon", "Rabba", True),
    ("assiria-700", "Assiria", "Ninive", True), ("assiria-700", "Assiria", "Samaria", True),
    ("assiria-700", "Assiria", "Damasco", True), ("assiria-700", "Assiria", "Babilonia", True),
    ("assiria-700", "Assiria", "Carchemis", True), ("assiria-700", "Assiria", "Gerusalemme", False),
    ("assiria-700", "Giuda", "Gerusalemme", True), ("assiria-700", "Elam", "Susa", True),
    ("assiria-700", "Assiria", "Susa", False),
    ("babilonia-590", "Babilonia", "Gerusalemme", True), ("babilonia-590", "Babilonia", "Babilonia", True),
    ("babilonia-590", "Babilonia", "Ninive", True), ("babilonia-590", "Babilonia", "Gaza", True),
    ("babilonia-590", "Egitto", "Gerusalemme", False), ("babilonia-590", "Lidia", "Sardi", True),
    ("babilonia-590", "Media", "Ecbatana", True),
    ("persia-500", "Persia", "Susa", True), ("persia-500", "Persia", "Babilonia", True),
    ("persia-500", "Persia", "Efeso", True), ("persia-500", "Persia", "Atene", False),
    ("persia-500", "Persia", "Tessalonica", False), ("persia-500", "Transeufratene", "Gerusalemme", True),
    ("persia-500", "Transeufratene", "Damasco", True), ("persia-500", "Transeufratene", "Babilonia", False),
    ("persia-500", "Yehud", "Gerusalemme", True), ("persia-500", "Yehud", "Betlemme", True),
    ("persia-500", "Samaria", "Samaria", True),
    ("roma-30", "Giudea", "Gerusalemme", True), ("roma-30", "Giudea", "Betlemme", True),
    ("roma-30", "Galilea", "Nazaret", True), ("roma-30", "Galilea", "Cana", True),
    ("roma-30", "Iturea", "Cesarea di Filippo", True), ("roma-30", "Perea", "Betania oltre il Giordano", True),
    ("roma-30", "Giudea", "Nazaret", False),
    ("roma-60", "Asia", "Efeso", True), ("roma-60", "Galazia", "Iconio", True),
    ("roma-60", "Galazia", "Listra", True), ("roma-60", "Galazia", "Antiochia di Pisidia", True),
    ("roma-60", "Macedonia", "Tessalonica", True), ("roma-60", "Macedonia", "Filippi", True),
    ("roma-60", "Acaia", "Corinto", True), ("roma-60", "Acaia", "Atene", True),
    ("roma-60", "Siria", "Antiochia di Siria", True), ("roma-60", "Siria", "Tarso", True),
    ("roma-60", "Giudea", "Gerusalemme", True), ("roma-60", "Giudea", "Cesarea", True),
    ("roma-60", "Cipro", "Salamina", True), ("roma-60", "Asia", "Sardi", True),
]


def inside(pt, poly):
    x, y = pt
    ins = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            ins = not ins
    return ins


# ----------------------------------------------------------------------------- pulizia topologica
SNAP = 0.06      # gradi (~6 km): vertici piu' vicini di cosi' diventano lo stesso punto


def _seg(v, a, b):
    """distanza di v dal segmento ab e posizione relativa lungo ab (0..1)"""
    ax, ay, bx, by = a[0], a[1], b[0], b[1]
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0.0 if L == 0 else max(0.0, min(1.0, ((v[0] - ax) * dx + (v[1] - ay) * dy) / L))
    px, py = ax + t * dx, ay + t * dy
    return ((v[0] - px) ** 2 + (v[1] - py) ** 2) ** 0.5, t


def snap_frame(z):
    """Unifica i vertici quasi coincidenti dei territori di un fotogramma e inserisce, nei lati vicini,
    i vertici dei confinanti (giunzioni a T): cosi' i confini comuni coincidono davvero."""
    pts = [(ti, vi) for ti, t in enumerate(z) for vi in range(len(t["c"]))]
    co = [tuple(z[ti]["c"][vi]) for ti, vi in pts]
    parent = list(range(len(pts)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for i in range(len(pts)):
        for j in range(i + 1, len(pts)):
            if (co[i][0] - co[j][0]) ** 2 + (co[i][1] - co[j][1]) ** 2 < SNAP * SNAP:
                parent[find(i)] = find(j)
    groups = {}
    for i in range(len(pts)):
        groups.setdefault(find(i), []).append(i)
    canon = {}
    for g in groups.values():
        cx = round(sum(co[i][0] for i in g) / len(g), 3)
        cy = round(sum(co[i][1] for i in g) / len(g), 3)
        for i in g:
            canon[i] = (cx, cy)
    for t in z:
        t["c"] = []
    for i, (ti, vi) in enumerate(pts):
        if not z[ti]["c"] or z[ti]["c"][-1] != canon[i]:
            z[ti]["c"].append(canon[i])
    for t in z:
        if len(t["c"]) > 1 and t["c"][0] == t["c"][-1]:
            t["c"].pop()
    allv = set(canon.values())
    for t in z:
        c, out = t["c"], []
        own = set(c)
        for k in range(len(c)):
            a, b = c[k], c[(k + 1) % len(c)]
            out.append(a)
            ins = []
            for v in allv:
                if v in own:
                    continue
                d, tp = _seg(v, a, b)
                if d < SNAP and 0.02 < tp < 0.98:
                    ins.append((tp, v))
            out.extend(v for _, v in sorted(ins))
        t["c"] = out


# ----------------------------------------------------------------------------- confini lungo il Giordano
RIVER_SNAP = 0.09      # gradi: un lato con entrambi i capi cosi' vicini al Giordano ne segue il corso


def jordan_axis():
    """Giordano da nord a sud (dal tracciato di geo.json), attraverso il lago e la linea mediana del Mar Morto."""
    parts = json.loads((DATA / "geo.json").read_text(encoding="utf-8"))["ae686c9"]["c"]
    parts = [p if p[0][1] > p[-1][1] else p[::-1] for p in parts]
    parts.sort(key=lambda p: -p[0][1])
    line = [tuple(q) for p in parts for q in p]
    line += [(35.52, 31.60), (35.49, 31.40), (35.47, 31.20), (35.42, 31.05)]
    return dp(line, 0.0025)


def follow_jordan(z, axis):
    def nearest(v):
        best = None
        for i in range(len(axis) - 1):
            d, t = _seg(v, axis[i], axis[i + 1])
            if best is None or d < best[0]:
                best = (d, i + t)
        return best

    def at(s):
        i = min(int(s), len(axis) - 2)
        t = s - i
        return tuple(round(axis[i][k] + (axis[i + 1][k] - axis[i][k]) * t, 3) for k in (0, 1))

    for terr in z:
        c, out = terr["c"], []
        near = [nearest(v) for v in c]
        for k in range(len(c)):
            j = (k + 1) % len(c)
            on = near[k][0] < RIVER_SNAP
            out.append(at(near[k][1]) if on else c[k])
            if on and near[j][0] < RIVER_SNAP:
                a, b = near[k][1], near[j][1]
                mid = [axis[i] for i in range(int(min(a, b)) + 1, int(max(a, b)) + 1)]
                out.extend(tuple(round(x, 3) for x in q) for q in (mid if a < b else mid[::-1]))
        terr["c"] = [q for n, q in enumerate(out) if q != out[n - 1]]


# ----------------------------------------------------------------------------- audit su terraferma
# coppie (interno, esterno): l'interno sta dentro l'esterno per costruzione, non e' una sovrapposizione
NESTED = {"persia-500": {("Transeufratene", "Persia"), ("Samaria", "Transeufratene"), ("Yehud", "Transeufratene"),
                         ("Samaria", "Persia"), ("Yehud", "Persia")}}
OVERLAP_MAX = 25      # km2: sovrapposizione tollerata tra due territori non annidati
LEAK_MAX = 60         # km2: parte di un territorio annidato che esce dal contenitore
GAP_MAX = 120         # km2: fessura tra confinanti tollerata
GAP_CLOSE = 0.08      # gradi: fessure piu' strette di 2x questo valore sono considerate difetti


def audit(frame):
    """Rasterizza i territori sulla sola terraferma (base.json) e misura sovrapposizioni, sconfinamenti e
    fessure. Richiede numpy, scipy e Pillow; se mancano ritorna None."""
    try:
        import numpy as np
        from PIL import Image, ImageDraw
        from scipy import ndimage
    except ImportError:
        return None
    base = json.loads((DATA / "base.json").read_text(encoding="utf-8"))
    q = base["q"]
    z = frame["z"]
    xs = [p[0] for t in z for p in t["c"]]
    ys = [p[1] for t in z for p in t["c"]]
    bb = (min(xs) - .3, min(ys) - .3, max(xs) + .3, max(ys) + .3)
    res = max(.02, max(bb[2] - bb[0], bb[3] - bb[1]) / 1400)
    W, H = int((bb[2] - bb[0]) / res) + 1, int((bb[3] - bb[1]) / res) + 1

    def fill(coords):
        im = Image.new("1", (W, H), 0)
        ImageDraw.Draw(im).polygon([((x - bb[0]) / res, (y - bb[1]) / res) for x, y in coords], fill=1)
        return np.array(im, bool)

    land = np.zeros((H, W), bool)
    for poly in base["land"]:
        for r in poly:                       # anelli con regola pari/dispari, come nel disegno dell'app
            x = y = 0
            ring = []
            for i in range(0, len(r), 2):
                x, y = (r[0], r[1]) if i == 0 else (x + r[i], y + r[i + 1])
                ring.append((x / q, y / q))
            if max(p[0] for p in ring) < bb[0] or min(p[0] for p in ring) > bb[2] or \
               max(p[1] for p in ring) < bb[1] or min(p[1] for p in ring) > bb[3]:
                continue
            land ^= fill(ring)
    lat = bb[1] + np.arange(H) * res
    cell = ((res * 111.0) ** 2 * np.cos(np.radians(lat)))[:, None] * np.ones((1, W))
    M = {t["n"]: fill(t["c"]) & land for t in z}
    # i pixel di bordo contano per entrambi i confinanti: per le sovrapposizioni si erode di un pixel
    E = {n: ndimage.binary_erosion(m) for n, m in M.items()}
    nest = NESTED.get(frame["id"], set())
    names = list(M)
    over, leak = [], []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if (a, b) in nest or (b, a) in nest:
                continue
            ov = E[a] & E[b]
            if ov.any():
                over.append((float(cell[ov].sum()), a, b))
    for inner, outer in nest:
        if inner in M and outer in M:
            lk = E[inner] & ~M[outer]
            if lk.any():
                leak.append((float(cell[lk].sum()), inner, outer))
    covered = np.zeros((H, W), bool)
    for m in M.values():
        covered |= m
    r = max(1, int(round(GAP_CLOSE / res)))
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]
    disk = (xx * xx + yy * yy) <= r * r
    closed = ndimage.binary_closing(np.pad(covered, r), structure=disk)[r:-r, r:-r]
    sliver = closed & ~covered & land
    lab, n = ndimage.label(sliver)
    gaps = []
    for k in range(1, n + 1):
        mk = lab == k
        area = float(cell[mk].sum())
        if area < 30:
            continue
        yi, xi = np.nonzero(mk)
        gaps.append((area, round(float(bb[0] + xi.mean() * res), 2), round(float(bb[1] + yi.mean() * res), 2)))
    return sorted(over, reverse=True), sorted(leak, reverse=True), sorted(gaps, reverse=True)


def main():
    import sys
    places = json.loads((DATA / "places.json").read_text(encoding="utf-8"))["places"]
    coord = {}
    for p in places:
        if p.get("ll"):
            coord.setdefault(p["n"], p["ll"])

    axis = jordan_axis()
    for f in FRAMES:
        snap_frame(f["z"])
        follow_jordan(f["z"], axis)

    bad = 0
    by = {f["id"]: {t["n"]: t for t in f["z"]} for f in FRAMES}
    for fid, terr, place, want in CHECKS:
        poly = by[fid][terr]["c"]
        if place not in coord:
            print(f"?? luogo non trovato: {place}")
            bad += 1
            continue
        got = inside(tuple(coord[place]), poly)
        if got != want:
            bad += 1
            print(f"ERRORE {fid}: {place} {'dovrebbe stare dentro' if want else 'dovrebbe stare fuori da'} {terr}")
    if bad:
        raise SystemExit(f"{bad} controlli falliti")

    problems = 0
    if "--no-audit" not in sys.argv:
        for f in FRAMES:
            res = audit(f)
            if res is None:
                print("audit saltato: servono numpy, scipy e Pillow (pip install numpy scipy pillow)")
                break
            over, leak, gaps = res
            for a, x, y in over:
                if a > OVERLAP_MAX:
                    problems += 1
                    print(f"SOVRAPPOSIZIONE {f['id']}: {x} / {y} per {a:.0f} km2")
            for a, x, y in leak:
                if a > LEAK_MAX:
                    problems += 1
                    print(f"SCONFINAMENTO {f['id']}: {x} esce da {y} per {a:.0f} km2")
            for a, lo, la in gaps:
                if a > GAP_MAX:
                    problems += 1
                    print(f"FESSURA {f['id']}: {a:.0f} km2 vicino a lon {lo}, lat {la}")
    if problems:
        raise SystemExit(f"{problems} difetti di confine")

    out = {"v": 1, "frames": []}
    for f in FRAMES:
        out["frames"].append({
            "id": f["id"], "era": f["era"], "t": f["t"], "y": f["y"],
            "z": [{"n": t["n"], "h": t["h"], "p": t["p"], "l": list(t["l"]) if t["l"] else None,
                   "c": [[round(x, 3), round(y, 3)] for x, y in t["c"]]} for t in f["z"]],
        })
    (DATA / "territories.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(FRAMES)} fotogrammi, {sum(len(f['z']) for f in FRAMES)} territori, {len(CHECKS)} controlli superati")


if __name__ == "__main__":
    main()
