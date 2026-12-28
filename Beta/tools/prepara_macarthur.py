#!/usr/bin/env python3
"""Prepara le SOLE note di MacArthur per la scheda Commenti (uno ZIP per libro), leggendole dal PDF dell'ESV Study Bible.
Tabelle e mappe sono agganciate alla nota vicina (immagini in img/). Testo biblico, introduzioni e appendici restano fuori.
Uso:  pip install pymupdf pillow  &&  python3 tools/prepara_macarthur.py /percorso/del.pdf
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
# 1b) tabelle e mappe: titolo in corpo 16.6, poi testo in 10.8, riquadri disegnati e immagini
import io
from PIL import Image
doc=pymupdf.open(sys.argv[1])
blocchi=[];blk=None;n_note=0;intro=False
for i,pagina in enumerate(doc):
    for b in pagina.get_text('dict')['blocks']:
        if b['type']==1:
            if blk: blk['el'].append((i,'I',b['bbox'],b['image']))
            continue
        for riga in b['lines']:
            sp=riga['spans'];s=round(sp[0]['size'],1);t=''.join(x['text'] for x in sp);y=riga['bbox']
            def chiudi(fine=None):
                global blk
                if blk: blk['fine']=fine
                blk=None
            if 'NOTE ON' in t: chiudi((i,y[1]));n_note+=1;intro=False;continue
            if s>17:
                chiudi((i,y[1]))
                if 'Introduction to' in t: intro=True
                continue
            if s==16.6 and t.strip():
                if blk and not blk['el'] and blk['pag']==i and y[1]-blk['y']<30: blk['titolo']+=' '+t.strip();blk['y']=y[3];continue
                chiudi((i,y[1]));blk={'titolo':t.strip(),'pag':i,'y':y[3],'el':[],'nota':n_note,'intro':intro,'fine':None};blocchi.append(blk);continue
            if blk:
                if s==14.4: chiudi((i,y[1]))
                elif t.strip(): blk['el'].append((i,'T',y,t.strip()))
norm=lambda t:' '.join(t.replace('’',"'").split()).lower()
def vera(x): return any(e[1]=='I' for e in x['el']) or sum(e[1]=='T' for e in x['el'])>=4
# l'indice di tabelle e mappe in fondo al volume ripete tutto: serve da elenco di controllo
ultima=max(i for i,p in enumerate(doc) if 'NOTE ON' in p.get_text())
indice={norm(x['titolo']) for x in blocchi if x['pag']>ultima and vera(x)}
scelti=[x for x in blocchi if x['pag']<=ultima and vera(x) and norm(x['titolo']) in indice]

BLU=(0.447,0.635,0.839)
def celle_pagina(i,y0,y1):
    orizz=[];vert=[];blu=[]
    for d in doc[i].get_drawings():
        r=d['rect']
        if d['type'] not in ('f','fs') or r.y0<y0-2 or r.y1>y1+2: continue
        if r.height<=1.3 and r.width>3: orizz.append(r)
        elif r.width<=1.3 and r.height>3: vert.append(r)
        elif d.get('fill') and all(abs(a-b)<.02 for a,b in zip(d['fill'],BLU)): blu.append(r)
    celle=set()
    for v in vert:
        su=[o for o in orizz if abs(o.x0-v.x0)<=1.6 and abs(o.y0-v.y0)<=1.6]
        if su: celle.add((round(v.x0),round(v.y0),round(max(o.x1 for o in su)),round(v.y1)))
    dentro=lambda a,b: a!=b and a[0]<(b[0]+b[2])/2<a[2] and a[1]<(b[1]+b[3])/2<a[3] and (a[2]-a[0])*(a[3]-a[1])>(b[2]-b[0])*(b[3]-b[1])
    celle=[c for c in celle if not any(dentro(c,o) for o in celle)]
    testa={c for c in celle if any(c[0]<(r.x0+r.x1)/2<c[2] and c[1]<(r.y0+r.y1)/2<c[3] for r in blu)}
    return celle,testa

NUOVA=re.compile(r'(\d{1,2}\.\s|[•●▪]|[a-z]\.\s)')
def unisci(righe):
    out=''
    for r in righe:
        if not out: out=r
        elif NUOVA.match(r): out+='\n'+r
        else: out+=('' if out.endswith(('-','–','—','/')) else ' ')+r
    return out

def testo_cella(parole,c):
    righe={}
    for w in parole:
        if c[0]<(w[0]+w[2])/2<c[2] and c[1]<(w[1]+w[3])/2<c[3]: righe.setdefault((w[5],w[6]),[]).append(w)
    ordinate=sorted(righe.values(),key=lambda l:(round(l[0][1]/3),l[0][0]))
    return unisci([' '.join(w[4] for w in sorted(l,key=lambda w:w[0])) for l in ordinate])

def griglia(celle,testa,parole):
    def bordi(v):
        o=[]
        for x in sorted(v):
            if not o or x-o[-1]>4: o.append(x)
        return o
    xs=bordi([c[0] for c in celle]+[c[2] for c in celle]);ys=bordi([c[1] for c in celle]+[c[3] for c in celle])
    pos=lambda l,x:min(range(len(l)),key=lambda k:abs(l[k]-x))
    righe={}
    for c in sorted(celle,key=lambda c:(c[1],c[0])):
        d={'v':testo_cella(parole,c)}
        cs=pos(xs,c[2])-pos(xs,c[0]);rs=pos(ys,c[3])-pos(ys,c[1])
        if cs>1: d['cs']=cs
        if rs>1: d['rs']=rs
        if c in testa: d['h']=1
        righe.setdefault(pos(ys,c[1]),[]).append(d)
    return [righe[k] for k in sorted(righe) if any(d['v'] for d in righe[k])]

img_dir=pathlib.Path(__file__).resolve().parent.parent/'contenuti/commentari/macarthur/img';img_dir.mkdir(parents=True,exist_ok=True)
def salva(dati):
    im=Image.open(io.BytesIO(dati)).convert('RGB');im.thumbnail((1500,1800))
    o=io.BytesIO();im.save(o,'WEBP',quality=82,method=6);d=o.getvalue()
    nome=hashlib.sha256(d).hexdigest()[:16]+'.webp';(img_dir/nome).write_bytes(d)
    return {'i':nome,'w':im.width,'h':im.height}

def parti(x):
    out=[];pagine=sorted({x['pag']}|{e[0] for e in x['el']})
    for i in pagine:
        y0=x['y'] if i==x['pag'] else 0
        y1=x['fine'][1] if x['fine'] and x['fine'][0]==i else doc[i].rect.height
        el=[e for e in x['el'] if e[0]==i]
        celle,testa=celle_pagina(i,y0,y1);parole=doc[i].get_text('words')
        # tabelle separate: gruppi di celle che si toccano in altezza
        gruppi=[]
        for c in sorted(celle,key=lambda c:c[1]):
            if gruppi and c[1]<=gruppi[-1][1]+9: gruppi[-1][0].append(c);gruppi[-1][1]=max(gruppi[-1][1],c[3])
            else: gruppi.append([[c],c[3]])
        in_cella=lambda b:any(c[0]<b[0]+2<c[2] and c[1]<(b[1]+b[3])/2<c[3] for c in celle)
        pezzi=[]
        for g,_ in gruppi:
            r=griglia(g,testa,parole)
            if r and len(r[0])==1 and norm(r[0][0]['v'])==norm(x['titolo']): r=r[1:]
            if r: pezzi.append((min(c[1] for c in g),{'t':r}))
        par=[]
        def chiudi_par():
            if par: pezzi.append((par[0][0],{'p':unisci([t for _,t in par])}));par.clear()
        prima=None;corta=False
        destra=max([e[2][2] for e in el if e[1]=='T'],default=0)
        for e in el:
            if e[1]=='I': chiudi_par();pezzi.append((e[2][1],salva(e[3])));prima=None
            elif not in_cella(e[2]):
                # a capo anche dopo una riga corta che chiude la frase
                if prima is not None and (e[2][1]-prima>6 or corta): chiudi_par()
                par.append((e[2][1],e[3]));prima=e[2][3];corta=e[2][2]<destra-45 and e[3].endswith(('.',').','?','”'))
        chiudi_par()
        out+=[p for _,p in sorted(pezzi,key=lambda p:p[0])]
    # via la riga dei diritti dell'editore dentro le tavole e il titolo ripetuto
    credito=lambda t:'Thomas Nelson' in t and len(t)<80
    for q in out:
        if 't' in q: q['t']=[r for r in q['t'] if not all(credito(d['v']) or not d['v'] for d in r)]
    return [q for q in out if q.get('t') or 'i' in q or ('p' in q and not credito(q['p']) and norm(q['p'])!=norm(x['titolo']))]

schede={}
for x in scelti:
    p=parti(x)
    if not p: continue
    tipo='Mappa' if any('i' in q for q in p) and not any('t' in q for q in p) else 'Tabella'
    # nelle introduzioni la tavola va alla prima nota del libro, altrove alla nota che la precede
    k=x['nota'] if x['intro'] else max(x['nota']-1,0)
    schede.setdefault(k,[]).append({'t':x['titolo'],'k':tipo,'p':p})
SOLO_INDICE={'a brief overview of christ\'s life':(39,'1:'),'a brief overview of christ\'s ministry':(39,'4:'),
 'the passovers of christ\'s ministry':(42,'2:'),'christ\'s passion week':(39,'21:')}
for x in blocchi:
    if x['pag']>ultima and norm(x['titolo']) in SOLO_INDICE:
        libro,cap=SOLO_INDICE[norm(x['titolo'])]
        k=next(k for k,n in enumerate(note) if n['libro']==libro and n['rif'].startswith(cap))
        schede.setdefault(k,[]).append({'t':x['titolo'],'k':'Tabella','p':parti(x)})
for k,v in schede.items(): note[k]['extra']=v
usate={q['i'] for v in schede.values() for s in v for q in s['p'] if 'i' in q}
for f in img_dir.glob('*.webp'):
    if f.name not in usate: f.unlink()
mancanti=indice-{norm(x['titolo']) for x in scelti}-set(SOLO_INDICE)
print('tavole:',sum(map(len,schede.values())),'immagini:',len(usate),'nell’indice:',len(indice),'mancanti:',sorted(mancanti))

# 2) per ogni nota: capitoli e versetti che copre
FINE=999
per_libro=[{} for _ in BOOKS]
def metti(b,c,a,z,t,x=None):
    e={'verse_start':a,'verse_end':z,'content':t,**({'extra':x} if x else {})};l=per_libro[b].setdefault(c,[])
    if e not in l: l.append(e)
for n in note:
    b=n['libro'];bid=BOOKS[b];rif=n['rif'];x_=n.get('extra');t='\n'.join(p for p in n['par'] if p)
    if rif.endswith(':Title'): metti(b,int(rif.split(':')[0]),1,1,'Title. '+t,x_);continue
    x=re.fullmatch(r'(\d+):(\d+)–(\d) Kings (\d+):(\d+)',rif)   # sezioni da 1 Re a 2 Re
    if x:
        c,a,_,c2,z=map(int,x.groups())
        for k in range(c,23): metti(b,k,a if k==c else 1,FINE,t,x_ if k==c else None)
        for k in range(1,c2+1): metti(b+1,k,1,z if k==c2 else FINE,t)
        continue
    cap=1 if bid in UN_CAPITOLO else None
    for pezzo in rif.split(','):
        x=re.fullmatch(r'\s*(?:(\d+):)?(\d+)[abc]?(?:–(?:(\d+):)?(\d+)[abc]?)?\s*',pezzo);assert x,(bid,rif)
        c1,a,c2,z=x.groups();cap=int(c1) if c1 else cap;a=int(a);fine=int(c2 or cap);z=int(z or a)
        for k in range(cap,fine+1): metti(b,k,a if k==cap else 1,z if k==fine else FINE,t,x_ if k==cap else None)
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
