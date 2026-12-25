#!/usr/bin/env python3
"""Crea il repository bible-commentaries-data dai file HelloAO scaricati. Non modifica i testi.
Uso:  python3 prepara_commentari.py --controlla      (solo verifica, non scrive niente)
      python3 prepara_commentari.py                  (crea la cartella del repository)"""
import argparse,hashlib,json,pathlib,sys,zipfile
IDS={'matthew-henry':'Matthew Henry','john-gill':'John Gill','john-calvin':'Calvino','jamieson-fausset-brown':'Jamieson-Fausset-Brown'}
BOOKS=('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO '
 'OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split()
a=argparse.ArgumentParser()
a.add_argument('--origine',default='~/HelloAO/commentari')
a.add_argument('--uscita',default='~/HelloAO/bible-commentaries-data')
a.add_argument('--versione',default='v1.0.0')
a.add_argument('--controlla',action='store_true')
o=a.parse_args()
src,out=(pathlib.Path(p).expanduser() for p in (o.origine,o.uscita))
errors,found=[],{}
for cid in IDS:
    for f in sorted((src/cid).glob('*.json')):
        try:
            d=json.loads(f.read_bytes())
            assert isinstance(d,dict) and d and all(k.isdigit() for k in d),'le chiavi non sono numeri di capitolo'
            for k,ch in d.items():
                c=(ch.get('chapter') or ch).get('content',ch.get('content'))
                assert isinstance(c,list),'capitolo %s senza elenco "content"'%k
            assert f.stem in BOOKS,'sigla del libro sconosciuta all’app'
            found.setdefault(cid,{})[f.stem]=(f,len(d))
        except Exception as e: errors.append(f'{cid}/{f.name}: {e}')
    b=found.get(cid,{})
    print(f'{cid}: {len(b)} libri, {sum(v[1] for v in b.values())} capitoli, {sum(v[0].stat().st_size for v in b.values())/1e6:.1f} MB')
    if not b: errors.append(f'{cid}: nessun libro valido')
    print('  mancanti:',', '.join(x for x in BOOKS if x not in b) or 'nessuno')
try: elenco=json.loads((src/'elenco.json').read_bytes())
except Exception as e: elenco=None; errors.append(f'elenco.json: {e}')
if errors: sys.exit('\nPROBLEMI (non ho creato niente):\n'+'\n'.join(errors))
if o.controlla: sys.exit(0)
def entries(x):
    if isinstance(x,dict):
        if x.get('id') in IDS: yield x
        for v in x.values(): yield from entries(v)
    elif isinstance(x,list):
        for v in x: yield from entries(v)
meta={e['id']:e for e in entries(elenco)}
if set(meta)!=set(IDS): sys.exit('In elenco.json mancano: '+', '.join(set(IDS)-set(meta)))
def save(name,data):
    p=out/name;p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf-8')
packs=out/'packs'/o.versione
if packs.exists() and any(packs.iterdir()): sys.exit(f'La versione {o.versione} esiste già: usa --versione con un numero nuovo.')
packs.mkdir(parents=True,exist_ok=True)
files=[]
for cid,books in found.items():
    for bid in sorted(books,key=BOOKS.index):
        f,n=books[bid];raw=f.read_bytes();z=packs/f'{cid}_{bid}.zip'
        info=zipfile.ZipInfo(f'{bid}.json',(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
        with zipfile.ZipFile(z,'w') as zf: zf.writestr(info,raw,compresslevel=9)
        with zipfile.ZipFile(z) as zf: assert zf.read(info.filename)==raw
        data=z.read_bytes()
        assert len(data)<100e6,f'{z.name}: supera il limite di GitHub'
        files.append({'commentary':cid,'book':bid,'chapters':n,'file':z.name,'url':f'packs/{o.versione}/{z.name}',
            'size':len(data),'unpackedSize':len(raw),'sha256':hashlib.sha256(data).hexdigest(),'version':o.versione})
save('manifest.json',{'version':o.versione,'packages':files})
save('catalog.json',{'version':o.versione,'commentaries':[{'id':c,'name':n,'books':[x for x in BOOKS if x in found[c]]} for c,n in IDS.items()]})
save('metadata/commentaries.json',[meta[c] for c in IDS])
save('metadata/books.json',BOOKS)
save('metadata/licenses.json',{c:{k:v for k,v in meta[c].items() if 'license' in k.lower()} for c in IDS})
(out/'.nojekyll').write_text('')
(out/'README.md').write_text('# bible-commentaries-data\n\nCommentari scaricati da https://bible.helloao.org/api/, testi non modificati.\nUn file ZIP per libro in `packs/`. Licenze in `metadata/licenses.json`.\n',encoding='utf-8')
print(f'\nFatto: {len(files)} pacchetti, {sum(x["size"] for x in files)/1e6:.1f} MB in {out}')
