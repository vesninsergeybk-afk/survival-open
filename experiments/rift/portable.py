"""Reproduce the portable web edition using only the Python standard library."""
from pathlib import Path
import base64, json, re
base=Path(__file__).resolve().parent
dist=base/'dist'
def dump(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
def module(path):
    s=path.read_text()
    s=re.sub(r'''(['"])\./([\w-]+\.mjs)\1''',r"\1delta/\2\1",s)
    s=s.replace('classic.html?legacy=1','?archive=1&legacy=1').replace('classic.html','?archive=1').replace('index.html','?home=1').replace(".href='./'",".href='?home=1'")
    s=s.replace('fetch(', 'window.gameData(')
    s=s.replace("sheet.src='art/weather.webp'", "sheet.src=window.gameFile('art/weather.webp')")
    s=s.replace("image.src=attempt?url+'?decode='+attempt:url","image.src=window.gameFile(url)")
    return s
def page(archive):
    body=(dist/('classic.html' if archive else 'index.html')).read_text().split('<body>')[1].split('<script type="module"')[0]
    return body.replace('href="./"', 'href="?home=1"').replace('classic.html?legacy=1','?archive=1&legacy=1').replace('classic.html','?archive=1')
def assets():
    for path in sorted(dist.rglob('*')):
        types={'.mp3':'audio/mpeg','.woff':'font/woff','.webp':'image/webp'}
        if path.suffix not in types: continue
        yield path.relative_to(dist).as_posix(),[types[path.suffix],base64.b64encode(path.read_bytes()).decode('ascii')]
def assemble():
    licenses='\n\n'.join(p.name+'\n'+p.read_text() for p in sorted(dist.rglob('*.txt')))
    html='''<!doctype html><html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#06141e"><title>Выживший · Пролив · 0.14.0</title>
<style>body{margin:0;color:#ceeaff;background:#06141e;font:16px sans-serif}</style>
</head><body><aside id="loading" style="padding:6vh">Выживший · Подготовка вылета…</aside>
<script>
const assets=@@assets@@,modules=@@modules@@,pages=@@pages@@,styles=@@styles@@;
const archive=new URLSearchParams(location.search).has('archive')||location.hash==='#river';
const loaded=Object.create(null);
const url=(parts,type)=>URL.createObjectURL(new Blob(parts,{type}));
window.gameFile=function(path){
 const name=path.split('?')[0];
 if(loaded[name])return loaded[name];
 if(!assets[name])throw new Error('В сборке отсутствует '+name);
 const [type,str]=assets[name],data=atob(str),a=new Uint8Array(data.length);
 for(let i=0;i<data.length;i++)a[i]=data.charCodeAt(i);
 delete assets[name];
 return loaded[name]=url([a],type);
};
window.gameData=path=>fetch(window.gameFile(path));
const style=document.createElement('style');
style.textContent=styles[+archive].replace(/url\\(art\\/([\\w.-]+)\\)/g,(_,p)=>'url('+window.gameFile('art/'+p)+')');
document.head.append(style);
document.body.innerHTML=pages[+archive];
const imports={};
for(const [id,body] of Object.entries(modules)) imports['delta/'+id]=url([body],'text/javascript');
const registry=document.createElement('script');
registry.type='importmap';registry.textContent=JSON.stringify({imports});
document.head.append(registry);
const entry=document.createElement('script');entry.type='module';
entry.textContent="import('delta/"+(archive?'main':'bridge')+".mjs').catch(e=>{console.error(e);let b=document.createElement('aside');b.style='position:fixed;inset:0;padding:16vw 8vw;background:#091621;z-index:9999';b.textContent='Не удалось загрузить игру. Откройте скачанный HTML в новой версии Chrome или Edge. '+e.message;document.body.append(b)})";
document.body.append(entry);
</script>
<script type="application/json" id="credits">@@credits@@</script>
</body></html>'''
    files={'assets':dict(assets()),'modules':{p.name:module(p) for p in sorted(dist.glob('*.mjs'))},'styles':[(dist/p).read_text() for p in ['delta.css','flight.css']],'pages':[page(False),page(True)],'credits':licenses}
    out=base/'Survivor-0.14.0.html'
    out.write_text(re.sub(r'@@(\w+)@@',lambda m:dump(files[m.group(1)]),html))
    print(out.name,out.stat().st_size)
if __name__=='__main__':assemble()
