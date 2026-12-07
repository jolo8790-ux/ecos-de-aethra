import json,glob,re
keys=json.load(open('tools/i18n/keys.json'))
en={}
for f in sorted(glob.glob('tools/i18n/en_*.txt')):
    for line in open(f,encoding='utf8'):
        line=line.rstrip('\n')
        if not line.strip(): continue
        i,t=line.split('\t',1); en[int(i)]=t
extra={}
try:
    for line in open('tools/i18n/extra.txt',encoding='utf8'):
        line=line.rstrip('\n')
        if '\t' in line: a,b=line.split('\t',1); extra[a]=b
except FileNotFoundError: pass
pairs=[(es,en.get(i)) for i,(es,_) in enumerate(keys)]+list(extra.items())
exact={}; tpl=[]
lead=re.compile(r'^[^\wÁÉÍÓÚÑáéíóúñ¿¡{(«]+')
def add(es,t):
    if not t or t=='=' : return
    if es.count('{x}')!=t.count('{x}'): return
    if '{x}' in es:
        if es.replace('{x}','').strip(' .·,:;-')=='' : return
        tpl.append([es,t])
    else: exact.setdefault(es,t)
for es,t in pairs:
    if not t or t=='=': continue
    add(es,t)
    m=lead.match(es)
    if m and len(m.group(0).strip())>0:  # variante sin el emoji del principio (los emojis se cambian por imágenes)
        es2=es[m.end():].strip(); t2=lead.sub('',t).strip()
        if es2 and t2: add(es2,t2)
exact['Kart Destruction']='Kart Destruction'
# solo lo que sigue apareciendo en el juego (live.json = textos actuales; ver README)
import os
if os.path.exists('tools/i18n/live.json'):
    live=set(k for k,_ in json.load(open('tools/i18n/live.json')))
    lead2=re.compile(r'^[^\wÁÉÍÓÚÑáéíóúñ¿¡{(«]+')
    live|=set(lead2.sub('',k).strip() for k in live)
    live|=set(extra.keys())
    exact={k:v for k,v in exact.items() if k in live or len(k)<=12}
    tpl=[p for p in tpl if p[0] in live]
exact={k:v for k,v in exact.items() if k!=v or k=='Kart Destruction'}
seen=set(); tpl2=[]
for a,b in tpl:
    if a in seen or a==b: continue
    seen.add(a); tpl2.append([a,b])
tpl2.sort(key=lambda p:-len(p[0].replace('{x}','')))
open('js/i18n_en.js','w').write('// Traducción al inglés de Kart Destruction (generado: textos del juego → inglés)\nexport const EXACT = '+json.dumps(exact,ensure_ascii=False,indent=0)+';\nexport const TPL = '+json.dumps(tpl2,ensure_ascii=False,indent=0)+';\n')
print(len(exact),len(tpl2))
