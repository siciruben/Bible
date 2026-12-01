"""Correzioni manuali ai nomi italiani dei luoghi (vedi build_map_data.py).

Le forme seguono la Riveduta 2020 dell'app. Chiave: friendly_id del dataset
OpenBible, con o senza il numero finale ("Bethel 1" e "Bethel" valgono entrambi).
"""

OVERRIDES = {
    # acque
    "Nile": "Nilo", "Great Sea": "Mar Mediterraneo", "Red Sea": "Mar Rosso",
    "Salt Sea": "Mar Morto (Mar Salato)", "Sea of Galilee": "Mare di Galilea",
    "Sea of Egypt": "Mare d'Egitto", "Way of the Red Sea": "Via del Mar Rosso",
    "Brook of Egypt": "Torrente d'Egitto", "Brook of the Willows": "Torrente dei Salici",
    "Beyond the River": "Oltre il Fiume",
    # valli e monti
    "Mount of Olives": "Monte degli Ulivi", "Valley of Salt": "Valle del Sale",
    "Jordan Valley": "Valle del Giordano", "Valley of Jehoshaphat": "Valle di Giosafat",
    "King’s Valley": "Valle del Re", "Valley of Decision": "Valle della Decisione",
    "Valley of Beracah": "Valle di Beraca", "Valley of Lebanon": "Valle del Libano",
    "Valley of Elah": "Valle di Ela", "Mount Esau": "Monte di Esaù",
    "Mount Ephraim": "Monte di Efraim", "Mount Seir": "Monte Seir",
    "Mount Gilead": "Monte Galaad", "Mount Carmel": "Monte Carmelo",
    "Gate of the Foundation": "Porta del Fondamento", "Gate of the Guard": "Porta della Guardia", "Mount Bashan": "Monte Basan",
    "Mount Lebanon": "Monte Libano", "Mount Hor": "Monte Hor",
    # regioni e popoli
    "Chaldea": "Caldea", "Babylonia": "Regione di Babilonia", "Babel": "Babele",
    "Ethiopia": "Etiopia", "Cush": "Cus", "Negeb": "Neghev", "Arabah": "Araba",
    "Shephelah": "Sefela", "East": "Oriente", "North": "Nord", "South": "Sud",
    "Philistia": "Filistia", "Syria": "Siria", "Greece": "Grecia", "Cyprus": "Cipro",
    "Crete": "Creta", "Ur": "Ur dei Caldei",
    # citta'
    "Bethlehem": "Betlemme", "Fair Havens": "Buoni Porti", "Forum of Appius": "Foro di Appio", "Three Taverns": "Tre Taverne",
    "Antioch 1": "Antiochia di Siria", "Antioch 2": "Antiochia di Pisidia", "Bethany 2": "Betania oltre il Giordano", "Kadesh-barnea": "Cades-Barnea", "Joppa": "Ioppe", "Cyrene": "Cirene",
    "Babylon 2": "Babilonia (Roma)", "Babylon 3": "Babilonia (Roma)",
    "City of David": "Città di Davide", "Lebo-hamath": "Lebo-Camat", "Hamath 2": "Camat",
    "Caesarea Philippi": "Cesarea di Filippo", "Rabbah 2": "Rabba", "Gath 2": "Gat",
    "Gath 3": "Gat", "Beth-shemesh 3": "Bet-Semes", "Mizpeh 1": "Mispe",
    "Kedesh 2": "Chedes", "Kedesh 4": "Chedes", "Kanah 2": "Cana", "Tamar 1": "Tamar",
    "Gamad": "Gammad", "Gog": "Gog",
    "Rhodes": "Rodi",
    # Gerusalemme: luoghi e porte
    "Holy Place": "Luogo santo", "Most Holy Place": "Luogo santissimo",
    "House of the Forest of Lebanon": "Casa della Foresta del Libano",
    "Fish Gate": "Porta dei Pesci", "Sheep Gate": "Porta delle Pecore",
    "Water Gate": "Porta delle Acque", "Dung Gate": "Porta del Letame",
    "East Gate": "Porta Orientale", "Horse Gate": "Porta dei Cavalli",
    "Valley Gate": "Porta della Valle", "Fountain Gate": "Porta della Fonte",
    "Corner Gate": "Porta dell'Angolo", "Benjamin Gate": "Porta di Beniamino",
    "Ephraim Gate": "Porta di Efraim", "New Gate": "Porta Nuova",
    "Beautiful Gate": "Porta Bella", "Gate of Yeshanah": "Porta Vecchia",
    "Angle": "L'Angolo", "Broad Wall": "Muro Largo", "Second Quarter": "Secondo Quartiere",
    "Solomon’s Portico": "Portico di Salomone", "Tower of the Ovens": "Torre dei Forni",
    "Tower of the Hundred": "Torre dei Cento", "Tower of Shechem": "Torre di Sichem",
    "Upper Pool": "Vasca superiore", "Washer’s Field": "Campo del Lavandaio",
    "King’s Highway": "Via Regia", "Lower Gulloth": "Gullot inferiori",
    "Upper Gulloth": "Gullot superiori",
}

# (regex sul nome inglese, modello italiano, accetta il nome se l'allineamento fallisce)
# Il nome centrale viene cercato prima fra i luoghi gia' tradotti ("Jordan" -> "Giordano").
PREFIX_RULES = [
    (r"^Mount (.+)$", "Monte {}", True),
    (r"^Valley of (?:the )?(.+)$", "Valle di {}", True),
    (r"^(.+) Valley$", "Valle di {}", True),
    (r"^Brook (.+)$", "Torrente {}", True),
    (r"^(.+) River$", "Fiume {}", True),
    (r"^Sea of (.+)$", "Mare di {}", True),
    (r"^Wilderness of (.+)$", "Deserto di {}", True),
    (r"^Plain of (.+)$", "Pianura di {}", True),
    (r"^Pool of (.+)$", "Vasca di {}", True),
    (r"^Well of (.+)$", "Pozzo di {}", True),
    (r"^Spring of (.+)$", "Sorgente di {}", True),
    (r"^Gate of (.+)$", "Porta di {}", False),
    (r"^(.+) Gate$", "Porta di {}", False),
]

# sinonimi italiani cercabili (non cambiano il nome mostrato)
ALIASES = {
    "Capernaum": ["Cafarnao"], "Joppa": ["Giaffa", "Jaffa"], "Sea of Galilee": ["Lago di Tiberiade", "Lago di Genesaret", "Mare di Tiberiade"],
    "Gennesaret": ["Genesaret"], "Golgotha": ["Calvario"], "Salt Sea": ["Mar Salato", "Mar Morto"], "Great Sea": ["Gran Mare", "Mediterraneo"],
    "Mount Sinai": ["Sinai", "Monte Sinai"], "Mount Horeb": ["Orebbe"], "Kadesh-barnea": ["Kades Barnea"], "Jerusalem": ["Sion", "Gerusalemme"],
    "Bethany 1": ["Betania"], "Mount of Olives": ["Uliveto", "Oliveto"], "Zion": ["Sion"], "Antioch 1": ["Antiochia di Siria"], "Antioch 2": ["Antiochia di Pisidia"],
    "Egypt": ["Mizraim"], "Nazareth": ["Nazaret"], "Damascus": ["Damasco"], "Tarsus": ["Tarso"], "Corinth": ["Corinto"], "Ephesus": ["Efeso"],
}
