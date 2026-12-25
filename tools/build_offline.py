#!/usr/bin/env python3
"""Porta nel progetto la concordanza Strong KJV e i caratteri, per l'uso senza rete.
Uso: build_offline.py <cartella cskit-strongs-rb> <cartella con node_modules di @fontsource>"""
import sys,re,json,shutil,pathlib
app=pathlib.Path(__file__).resolve().parent.parent/'Bibbia'
ks,npm=map(pathlib.Path,sys.argv[1:3])
html=(app/'index.html').read_text(encoding='utf-8')
block=re.search(r'const KJV_BOOK_SLUG=\{(.*?)\};',html,re.S).group(1)
out=app/'data/strongs-kjv';out.mkdir(exist_ok=True)
for a,b,slug in re.findall(r"(?:'(\w+)'|(\w+)):'(\w+)'",block):
    d={f.stem:json.loads(f.read_text(encoding='utf-8')) for f in (ks/'resources/concordance'/{'jude':'judee'}.get(slug,slug)).glob('*.json')}
    assert d,slug
    (out/f'{a or b}.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
shutil.copy(ks/'LICENSE',out/'LICENSE')
fd=app/'fonts/web';fd.mkdir(exist_ok=True);css=[]
for pkg in sorted((npm/'node_modules').glob('@fontsource*/*')):
    var=pkg.parent.name.endswith('variable')
    names=['wght.css','wght-italic.css'] if var else ['400.css','400-italic.css','600.css','700.css']
    for n in names:
        if not (pkg/n).exists(): continue
        for rule in re.findall(r'@font-face\s*\{.*?\}',(pkg/n).read_text(),re.S):
            m=re.search(r"url\(\./files/([^)]+\.woff2)\)",rule);f=m.group(1)
            if re.search(r'-(cyrillic|vietnamese|math|symbols)(-ext)?-',f): continue
            shutil.copy(pkg/'files'/f,fd/f)
            rule=rule.replace(' Variable','')
            css.append(re.sub(r'src:[^;]+;',f"src: url(web/{f}) format('woff2');",rule))
    if (pkg/'LICENSE').exists(): shutil.copy(pkg/'LICENSE',fd/f'LICENSE-{pkg.name}.txt')
(app/'fonts/web.css').write_text('\n'.join(css),encoding='utf-8')
files=['data/strongs-kjv/'+f.name for f in sorted(out.glob('*.json'))]+['fonts/web.css']+['fonts/web/'+f.name for f in sorted(fd.glob('*.woff2'))]
(app/'data/offline.json').write_text(json.dumps(files),encoding='utf-8')
print(len(files))
