# BibleBeta

## Storia: personaggi

`Bibbia/storia/data/people.json` si rigenera con `tools/build_people.py` (vedi l'intestazione dello script per l'uso).
L'elenco dei 142 personaggi, con nomi italiani, epoche, ruoli, riassunti e date, è scritto a mano in `tools/people_curated.py`.

**Licenza dei dati.** Parentele, numero di versetti e prima menzione vengono da
[Theographic Bible Metadata](https://github.com/robertrouse/theographic-bible-metadata), licenza
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `people.json` ne è un adattamento e resta sotto la stessa licenza
(il file porta la dicitura nel campo `fonte`, e il piede della pagina Storia cita la fonte). Theographic a sua volta cita fonti proprie:
vedi la sua [bibliografia](https://github.com/robertrouse/theographic-bible-metadata/blob/master/docs/data-source-bibliography.md).

Le date di nascita e morte di Theographic **non** sono usate: seguono la cronologia di Ussher e di F. N. Jones, diversa dalle ipotesi a confronto mostrate per gli eventi.

## Home

`Bibbia/home-g.js` (tutte le larghezze): linea delle epoche, testo del capitolo e una colonna scorrevole con mappa, «Prima e dopo», parola originale, personaggi, luoghi, contesto storico, libro, viaggi, passi paralleli e note personali. Per aggiungere una scheda: funzione `schede()`. Sul telefono le schede stanno una sotto l'altra. Per tornare alla home precedente, togliere lo script `home-g.js` da `index.html` (e dall'elenco in `sw.js`).

La mappa della home mostra subito la sagoma, poi aggiunge rilievo e colori (quote Terrarium e ombreggiatura Esri). Le tessere restano nella cache `bibbia-tiles-v1`, al massimo 360.

I titoli italiani degli eventi sono in `Bibbia/storia/data/events_it.json`, con la stessa licenza di `events.json`. Se si rigenera `events.json`, vanno aggiornati anche questi. Le note sulle parole sono scritte a mano in `NOTE`, dentro `home-g.js`.

## Storia: cronologia completa, libri e dizionario

- `Bibbia/storia/data/events.json` (501 eventi): `python3 tools/build_events.py --src /percorso/theographic/json`. Date secondo Ussher e F. N. Jones, diverse da quelle degli «Eventi chiave». Titoli in inglese.
- `Bibbia/storia/data/dict/` (3.962 voci): `python3 tools/build_dict.py --src /percorso/theographic/json`. *Easton's Bible Dictionary* (1897, pubblico dominio) nella versione di Theographic; testo in inglese.
- `Bibbia/storia/data/books.json`: `python3 tools/build_books.py`. Autori e datazioni dei 66 libri, scritti a mano nello script.

Per i primi due: `git clone --depth 1 https://github.com/robertrouse/theographic-bible-metadata /percorso/theographic`.
Eventi e dizionario sono adattamenti di Theographic e restano sotto **CC BY-SA 4.0** (la dicitura è nel campo `fonte` e nel piede della pagina Storia).
Non si usa `definitions.json` di Theographic: i suoi testi sono marcati come bozze generate automaticamente.

## Nota: niente Wikipedia
Immagini e collegamenti a Wikipedia, Wikimedia Commons e Wikidata sono stati rimossi (Storia, Mappa, lettore, service worker). I dati non contengono più il campo `wd`.

## Mappa: cartografia

Ordine di rigenerazione: `build_map_data.py` (luoghi e `geo.json`), poi `build_basemap.py` (coste, laghi, fiumi), poi `territories.py` (confini storici). Le istruzioni sono in testa a ogni script.

`build_coasts.py` genera `coasts.json`: coste antiche per epoca (golfo di Mileto, porto di Efeso, lago di Hula dall'Ancient World Mapping Center, ODbL; Tiro isola ricostruita a mano). Si vedono scegliendo un'epoca.

Le coste vengono da **GSHHG** (Wessel e Smith, licenza [LGPL](https://www.gnu.org/licenses/lgpl-3.0.html)), convertite con `gshhg_land.py`: la dicitura «GSHHG» va mantenuta nella mappa. Lago di Galilea, Mar Morto e fiumi biblici vengono da **OpenStreetMap**, licenza [ODbL](https://opendatacommons.org/licenses/odbl/): l'attribuzione «© OpenStreetMap» va mantenuta nella mappa. Sono coste e rive di oggi (salvo il Mar Morto, con l'estensione antica).

`Bibbia/mappa/stile.js` contiene le regole grafiche della mappa da vicino (soglie di zoom, colori, onde, sabbia, grana). Sono effetti illustrativi, non dati. Se lo modifichi, alza il numero in `stile.js?v=` (in `mappa/index.html` e `sw.js`) e la versione della cache in `sw.js`.

`Bibbia/mappa/3d.html`: vista 3D di tutta la mappa. Si apre dal pannello dei livelli.
- **Regole del disegno:** nessuna foto, quindi niente città, strade o campi di oggi. I colori nascono da quota, pendenza, valli/creste e da un clima approssimato (latitudine e longitudine); solchi, macchie e vegetazione sono inventati. Colori e luce in `stile.js` (voce `tre`), regole nello shader di `3d.html`.
- **Comandi:** il punto toccato resta sotto le dita (`sotto`, `inchioda`); due dita affiancate che salgono o scendono inclinano. Limiti di zoom e di spostamento: `VICINO`, `LONTANO`, `area0`.
- **Oltre i dati:** fuori dal riquadro di `base.json` terra e mare si ricavano dalle quote (`tre-lavoro.js`).
- **Fluidità:** `tre-lavoro.js` prepara i riquadri in un Worker (se cambia, alzare `?v=` in `3d.html` e `sw.js`); mentre si muove la mappa la risoluzione si abbassa.
- **Caricamento:** il colore di ogni riquadro si calcola una volta sola; una base di tutta la mappa (livello 5) resta in memoria; le quote scaricate restano sul telefono (archivio `bibbia-tre-v1`, al massimo 700); si carica prima il centro e, da fermi, i dintorni. La scritta «prova» in alto è provvisoria (`#stat`, funzione `conta`).
- Quote: Terrain Tiles (Terrarium). Per toglierla: rimuovere i due file, il collegamento in `mappa/index.html` e le righe in `sw.js`.