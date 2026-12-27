#!/usr/bin/env python3
"""Prepara le SOLE note di MacArthur per la scheda Commenti (uno ZIP per libro), leggendole dal PDF dell'ESV Study Bible.
Testo biblico, introduzioni, tabelle, mappe e appendici restano fuori.
Uso:  pip install pymupdf  &&  python3 tools/prepara_macarthur.py /percorso/del.pdf
Attenzione: note protette da copyright (Crossway), solo per uso personale: non pubblicarle."""
import hashlib,json,pathlib,re,sys,zipfile,pymupdf
BOOKS=('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO '
 'OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split()
UN_CAPITOLO={'OBA','PHM','2JN','3JN','JUD'}
# 1) le note: intestazione «LIBRO—NOTE ON», poi i paragrafi in corpo 14.4 (tabelle e didascalie hanno altri corpi)
note=[];cur=None;prima=None;libri=[];versetti={}
for i,pagina in enumerate(pymupdf.open(sys.argv[1])):
    for blocco in pagina.get_text('dict')['blocks']:
        for riga in blocco.get('lines',[]):
            sp=riga['spans'];x0,_,x1,_=map(round,riga['bbox']);qui=(i,blocco['number'])
            if 'NOTE ON' in sp[0]['text']:
                nome=sp[0]['text'].split('—')[0].strip()
                if nome not in libri: libri.append(nome)
                j=1
                while not sp[j]['text'].strip(): j+=1
                cur={'libro':libri.index(nome),'rif':sp[j]['text'].strip(),'par':[''.join(s['text'] for s in sp[j+1:]).strip()]}
                note.append(cur);prima=(qui,x0,x1);continue
            if cur is None: continue
            stesso=qui==prima[0]
            if not stesso and all(round(s['size'],1)!=14.4 for s in sp): cur=None;continue
            t=''.join(s['text'] for s in sp).strip()
            if stesso or (i!=prima[0][0] and x0==prima[1] and prima[2]>470):
                a=cur['par'][-1];cur['par'][-1]=a+('' if not a or a.endswith(('-','–','—')) else ' ')+t
            else: cur['par'].append(t)
            prima=(qui,x0,x1)
assert len(libri)==66 and len(note)>17000,(len(libri),len(note))
# 2) per ogni nota: capitoli e versetti che copre
FINE=999
per_libro=[{} for _ in BOOKS]
def metti(b,c,a,z,t):
    e={'verse_start':a,'verse_end':z,'content':t};l=per_libro[b].setdefault(c,[])
    if e not in l: l.append(e)
for n in note:
    b=n['libro'];bid=BOOKS[b];rif=n['rif'];t='\n'.join(p for p in n['par'] if p)
    if rif.endswith(':Title'): metti(b,int(rif.split(':')[0]),1,1,'Title. '+t);continue
    x=re.fullmatch(r'(\d+):(\d+)–(\d) Kings (\d+):(\d+)',rif)   # sezioni da 1 Re a 2 Re
    if x:
        c,a,_,c2,z=map(int,x.groups())
        for k in range(c,23): metti(b,k,a if k==c else 1,FINE,t)
        for k in range(1,c2+1): metti(b+1,k,1,z if k==c2 else FINE,t)
        continue
    cap=1 if bid in UN_CAPITOLO else None
    for pezzo in rif.split(','):
        x=re.fullmatch(r'\s*(?:(\d+):)?(\d+)[abc]?(?:–(?:(\d+):)?(\d+)[abc]?)?\s*',pezzo);assert x,(bid,rif)
        c1,a,c2,z=x.groups();cap=int(c1) if c1 else cap;a=int(a);fine=int(c2 or cap);z=int(z or a)
        for k in range(cap,fine+1): metti(b,k,a if k==cap else 1,z if k==fine else FINE,t)
# 3) un file per libro
out=pathlib.Path(__file__).resolve().parent.parent/'contenuti/commentari/macarthur';(out/'packs').mkdir(parents=True,exist_ok=True)
pacchetti=[]
for b,bid in enumerate(BOOKS):
    caps=per_libro[b]
    # «fino alla fine del capitolo»: si ferma all'ultimo versetto commentato
    for l in caps.values():
        ultimo=max([e['verse_end'] for e in l if e['verse_end']<FINE]+[e['verse_start'] for e in l])
        for e in l:
            if e['verse_end']==FINE: e['verse_end']=ultimo
    raw=json.dumps({str(k):{'content':caps[k]} for k in sorted(caps)},ensure_ascii=False).encode()
    z=out/'packs'/f'macarthur_{bid}.zip';info=zipfile.ZipInfo(f'{bid}.json',(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
    with zipfile.ZipFile(z,'w') as zf: zf.writestr(info,raw,compresslevel=9)
    d=z.read_bytes()
    pacchetti.append({'commentary':'macarthur','book':bid,'file':z.name,'url':'packs/'+z.name,'size':len(d),'sha256':hashlib.sha256(d).hexdigest()})
(out/'manifest.json').write_text(json.dumps({'packages':pacchetti},indent=1))
print(len(note),'note,',len(pacchetti),'libri,',sum(len(c) for c in per_libro),'capitoli,',round(sum(p['size'] for p in pacchetti)/1e6,1),'MB')
