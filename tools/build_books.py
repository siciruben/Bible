#!/usr/bin/env python3
"""Genera Bibbia/storia/data/books.json: autore e data di composizione dei 66 libri.

Uso:  python3 tools/build_books.py
Testi scritti per questo portale. Numero di capitoli e versetti dal file data/meta.json dell'app.
Campi: id, autore, d = data (etichetta), y = anno per l'ordine (negativo = a.C.), c = c/p/d (certo, probabile, discusso),
       alt = ipotesi a confronto (facoltativa).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "Bibbia"
D = [
("GEN", "La tradizione indica Mosè", "forma finale VI–V sec. a.C.", -500, "d", "La tradizione ebraica e cristiana lo attribuisce a Mosè (XV o XIII sec. a.C.); molti studiosi vedono invece fonti più antiche riunite in epoca esilica o postesilica."),
("EXO", "La tradizione indica Mosè", "forma finale VI–V sec. a.C.", -500, "d", "Tradizione mosaica contro redazione tardiva: stesso dibattito di Genesi."),
("LEV", "La tradizione indica Mosè", "forma finale VI–V sec. a.C.", -500, "d", "Molte norme sono più antiche della redazione finale, di ambiente sacerdotale."),
("NUM", "La tradizione indica Mosè", "forma finale VI–V sec. a.C.", -500, "d", "Tradizione mosaica contro redazione tardiva."),
("DEU", "La tradizione indica Mosè", "VII–VI sec. a.C.", -600, "d", "Per molti studiosi il nucleo risale all'epoca della riforma di Giosia (622 a.C.)."),
("JOS", "Anonimo", "VII–VI sec. a.C.", -600, "p", "Fa parte della grande opera storica che da Deuteronomio arriva a 2 Re."),
("JDG", "Anonimo", "VII–VI sec. a.C.", -600, "p", "Racconta fatti di secoli prima: usa tradizioni più antiche."),
("RUT", "Anonimo", "X–V sec. a.C.", -450, "d", "Alcuni lo datano alla monarchia, altri dopo l'esilio."),
("1SA", "Anonimo", "VII–VI sec. a.C.", -600, "p", "Fa parte dell'opera storica da Deuteronomio a 2 Re."),
("2SA", "Anonimo", "VII–VI sec. a.C.", -600, "p", "Fa parte dell'opera storica da Deuteronomio a 2 Re."),
("1KI", "Anonimo", "circa 560 a.C.", -560, "p", "L'ultima notizia di 2 Re riguarda la liberazione di Ioiachin, nel 561 a.C."),
("2KI", "Anonimo", "circa 560 a.C.", -560, "p", "Una prima edizione sarebbe anteriore all'esilio, al tempo di Giosia."),
("1CH", "Anonimo (la tradizione pensa a Esdra)", "IV sec. a.C.", -350, "p", "Riscrive la storia di Israele dal punto di vista del Tempio e della dinastia di Davide."),
("2CH", "Anonimo (la tradizione pensa a Esdra)", "IV sec. a.C.", -350, "p", "Finisce con l'editto di Ciro del 538 a.C."),
("EZR", "Anonimo (la tradizione pensa a Esdra)", "V–IV sec. a.C.", -400, "p", "Racconta il ritorno da Babilonia e la ricostruzione del Tempio."),
("NEH", "Anonimo, con memorie di Neemia", "V–IV sec. a.C.", -400, "p", "Include pagine in prima persona attribuite a Neemia (445 a.C.)."),
("EST", "Anonimo", "V–II sec. a.C.", -350, "d", "Il racconto è ambientato in epoca persiana; la data di scrittura è discussa."),
("JOB", "Anonimo", "VII–V sec. a.C.", -500, "d", "La vicenda è senza data; la lingua e i temi fanno pensare a un'epoca tarda."),
("PSA", "Davide e altri autori", "X–II sec. a.C.", -500, "d", "Raccolta cresciuta per secoli in cinque libri; i titoli attribuiscono 73 salmi a Davide."),
("PRO", "Salomone e altri sapienti", "X–V sec. a.C.", -500, "d", "Il testo attribuisce la raccolta a Salomone; la forma finale è postesilica."),
("ECC", "La tradizione indica Salomone", "III sec. a.C. circa", -250, "d", "Alcuni lo attribuiscono davvero a Salomone; la lingua fa pensare a un'epoca più tarda."),
("SNG", "La tradizione indica Salomone", "V–III sec. a.C.", -400, "d", "Datazione e autore molto discussi."),
("ISA", "Isaia e discepoli", "VIII–V sec. a.C.", -700, "p", "I capitoli 1–39 sono del profeta (VIII sec.); 40–55 vengono dall'esilio e 56–66 dopo il ritorno, secondo molti studiosi."),
("JER", "Geremia, con lo scriba Baruc", "626–580 a.C.", -580, "p", "Il profeta opera dal 626 alla caduta di Gerusalemme e oltre."),
("LAM", "La tradizione indica Geremia", "dopo il 586 a.C.", -575, "p", "Pianto per la distruzione di Gerusalemme."),
("EZK", "Ezechiele", "593–571 a.C.", -570, "p", "Profeta e sacerdote deportato a Babilonia."),
("DAN", "La tradizione indica Daniele", "VI sec. a.C. oppure circa 165 a.C.", -165, "d", "Per la tradizione è opera di Daniele all'esilio; per molti studiosi fu scritto al tempo di Antioco IV (167–164 a.C.)."),
("HOS", "Osea", "circa 750–722 a.C.", -740, "p", "Profeta del regno del nord fino alla caduta di Samaria."),
("JOL", "Gioele", "IX–IV sec. a.C.", -400, "d", "Il libro non indica il periodo: molti lo collocano dopo l'esilio."),
("AMO", "Amos", "circa 760 a.C.", -760, "p", "Pastore di Tekoa, attivo nel regno del nord."),
("OBA", "Abdia", "dopo il 586 a.C.", -580, "p", "Contro Edom, che approfittò della caduta di Gerusalemme."),
("JON", "Anonimo", "V–IV sec. a.C.", -400, "d", "Il profeta Giona visse nell'VIII sec. (2 Re 14:25); il racconto è di data discussa."),
("MIC", "Michea", "circa 735–700 a.C.", -710, "p", "Contemporaneo di Isaia."),
("NAM", "Naum", "663–612 a.C.", -620, "p", "Annuncia la caduta di Ninive (612 a.C.)."),
("HAB", "Abacuc", "circa 605 a.C.", -605, "p", "Scritto all'epoca dell'ascesa di Babilonia."),
("ZEP", "Sofonia", "circa 630 a.C.", -630, "p", "Attivo al tempo di Giosia."),
("HAG", "Aggeo", "520 a.C.", -520, "c", "Datato con precisione al secondo anno del re persiano Dario."),
("ZEC", "Zaccaria", "520–518 a.C. (capp. 9–14 più tardi)", -500, "p", "Molti studiosi attribuiscono i capitoli 9–14 a un'epoca successiva."),
("MAL", "Malachia", "circa 450 a.C.", -450, "p", "Ultimo libro profetico dell'Antico Testamento."),
("MAT", "La tradizione indica l'apostolo Matteo", "circa 80–90 d.C.", 85, "d", "La tradizione antica pensa a una data anteriore al 70; molti studiosi lo datano dopo."),
("MRK", "La tradizione indica Marco, collaboratore di Pietro", "circa 65–70 d.C.", 68, "p", "Viene in genere considerato il più antico dei Vangeli."),
("LUK", "La tradizione indica Luca, compagno di Paolo", "circa 80–90 d.C.", 85, "d", "Alcuni lo datano prima del 70, perché Atti si ferma al 62 circa."),
("JHN", "La tradizione indica l'apostolo Giovanni", "circa 90–100 d.C.", 95, "p", "Il testo parla di un «discepolo amato» come garante del racconto."),
("ACT", "La tradizione indica Luca", "circa 80–90 d.C.", 85, "d", "È il seguito del Vangelo di Luca."),
("ROM", "Paolo", "circa 57 d.C.", 57, "c", "Scritta da Corinto prima del viaggio a Gerusalemme."),
("1CO", "Paolo", "circa 54–55 d.C.", 54, "c", "Scritta da Efeso."),
("2CO", "Paolo", "circa 55–56 d.C.", 56, "p", "Alcuni studiosi la ritengono una raccolta di più lettere."),
("GAL", "Paolo", "circa 49–55 d.C.", 52, "d", "La data dipende dal viaggio di Paolo a Gerusalemme che si identifica con quello di Galati 2."),
("EPH", "Paolo, o un suo discepolo", "circa 60–62 d.C. oppure 80–90", 61, "d", "L'attribuzione a Paolo è discussa per lo stile e la teologia."),
("PHP", "Paolo", "circa 60–62 d.C.", 61, "p", "Scritta in carcere; alcuni la datano a Efeso, circa 55."),
("COL", "Paolo", "circa 60–62 d.C.", 61, "d", "L'attribuzione è contestata da una parte degli studiosi."),
("1TH", "Paolo", "circa 50–51 d.C.", 50, "c", "Probabilmente il più antico scritto del Nuovo Testamento."),
("2TH", "Paolo", "circa 51 d.C.", 51, "p", "Alcuni studiosi dubitano che sia di Paolo."),
("1TI", "Paolo, o un suo discepolo", "circa 62–65 d.C.", 63, "d", "Le lettere pastorali sono tra le più discusse quanto all'autore."),
("2TI", "Paolo, o un suo discepolo", "circa 64–67 d.C.", 65, "d", "Presentata come l'ultima lettera di Paolo."),
("TIT", "Paolo, o un suo discepolo", "circa 63–65 d.C.", 64, "d", "Fa parte delle lettere pastorali."),
("PHM", "Paolo", "circa 60–62 d.C.", 61, "p", "Biglietto personale per un padrone di schiavi."),
("HEB", "Anonimo", "prima del 70 oppure fine I sec. d.C.", 65, "d", "L'autore non si nomina; il testo parla del culto del Tempio come ancora in uso."),
("JAS", "Giacomo, in genere identificato con il «fratello del Signore»", "circa 45–62 d.C. oppure fine I sec.", 55, "d", "La data dipende dall'identificazione dell'autore."),
("1PE", "Pietro", "circa 62–64 d.C.", 63, "d", "Alcuni studiosi la attribuiscono a un discepolo di Pietro, più tardi."),
("2PE", "Pietro, o uno scritto in suo nome", "circa 65 d.C. oppure II sec.", 90, "d", "È tra i libri del Nuovo Testamento la cui attribuzione è più discussa."),
("1JN", "La tradizione indica l'apostolo Giovanni", "circa 90–100 d.C.", 95, "p", "Strettamente legata al quarto Vangelo."),
("2JN", "«L'anziano»", "circa 90–100 d.C.", 96, "p", "Il testo si presenta con questo titolo, senza nome."),
("3JN", "«L'anziano»", "circa 90–100 d.C.", 96, "p", "Lettera breve a un certo Gaio."),
("JUD", "Giuda, fratello di Giacomo", "circa 60–80 d.C.", 70, "d", "Datazione incerta."),
("REV", "Giovanni, scrive da Patmos", "circa 95 d.C. oppure 68–69", 95, "p", "La data più condivisa è sotto Domiziano; alcuni propongono il tempo di Nerone."),
]


def main():
    meta = {b["id"]: b for b in json.load(open(ROOT / "data/meta.json", encoding="utf-8"))["books"]}
    out = []
    for i, (id_, aut, d, y, c, alt) in enumerate(D):
        b = meta[id_]
        out.append({"id": id_, "n": b["n"], "t": b["t"], "o": i, "a": aut, "d": d, "y": y, "c": c, "alt": alt,
                    "cap": len(b["v"]), "ver": sum(b["v"])})
    assert len(out) == 66 and all(x["t"] in (1, 2) for x in out), set(x["t"] for x in out)
    (ROOT / "storia/data/books.json").write_text(json.dumps({"books": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "libri")


if __name__ == "__main__":
    main()
