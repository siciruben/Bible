#!/usr/bin/env python3
"""Genera Bibbia/storia/data/dict/ (indice + una pagina per lettera) dall'Easton's Bible Dictionary.

Uso (dopo aver clonato Theographic come per build_events.py):
    python3 tools/build_dict.py --src /percorso/theographic/json

Easton's Bible Dictionary (M. G. Easton, 1897) e' di pubblico dominio; la versione con i rimandi ai versetti e' quella di
Theographic Bible Metadata (CC BY-SA 4.0), e questo adattamento resta sotto la stessa licenza. Testo in inglese.
I rimandi ai versetti diventano link al lettore dell'app.
"""
import argparse, html, json, re, sys, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from build_people import OSIS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent / "Bibbia"
fold = lambda s: unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()


def conv(t):
    """Testo Easton -> HTML: i rimandi [Rev. 1:8](/rev#Rev.1.8) diventano link al lettore, gli altri link restano testo."""
    out, pos = [], 0
    for m in re.finditer(r"\[([^\]]+)\]\(([^)]+)\)", t):
        out.append(html.escape(t[pos:m.start()], quote=False))
        g = re.search(r"#([0-9A-Za-z]+)\.(\d+)\.(\d+)", m.group(2))
        txt = html.escape(m.group(1), quote=False)
        if g and g.group(1) in OSIS:
            out.append(f'<a href="../index.html#{OSIS[g.group(1)].lower()}-{g.group(2)}-{g.group(3)}">{txt}</a>')
        else:
            out.append(txt)
        pos = m.end()
    out.append(html.escape(t[pos:], quote=False))
    return "".join(out).strip()


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--src", required=True); a = ap.parse_args()
    rows = sorted((e["fields"] for e in json.load(open(Path(a.src) / "easton.json", encoding="utf-8"))), key=lambda f: f.get("index", 0))
    terms = {}
    for f in rows:
        if f.get("dictText") and f.get("termLabel"):
            terms.setdefault(f["termLabel"].strip(), []).append(conv(f["dictText"][:1].upper() + f["dictText"][1:]))
    pages, idx = {}, []
    for lab in sorted(terms, key=fold):
        L = fold(lab[:1]).upper()
        L = L if "A" <= L <= "Z" else "#"
        pages.setdefault(L, []).append([lab, "<p>" + "</p><p>".join(terms[lab]) + "</p>"])
    d = ROOT / "storia/data/dict"; d.mkdir(parents=True, exist_ok=True)
    for L, items in pages.items():
        (d / f"{L if L != '#' else '_'}.json").write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        idx += [[it[0], L, i] for i, it in enumerate(items)]
    fonte = ("Easton's Bible Dictionary (1897), pubblico dominio, nella versione con rimandi di Theographic Bible Metadata "
             "(github.com/robertrouse/theographic-bible-metadata), CC BY-SA 4.0. Adattamento sotto la stessa licenza. Testo in inglese.")
    (d / "index.json").write_text(json.dumps({"fonte": fonte, "t": idx}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(idx), "voci,", len(pages), "pagine")


if __name__ == "__main__":
    main()
