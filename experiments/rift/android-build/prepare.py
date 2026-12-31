from pathlib import Path
import shutil,re
dist=Path('../dist')
assets=Path('assets')
for pattern in ('*.mjs','*.css','index.html','classic.html'):
 for file in dist.glob(pattern):
  shutil.copyfile(file,assets/file.name)
for folder in ('art','license'):
 shutil.copytree(dist/folder,assets/folder,dirs_exist_ok=True)
if (dist/'fx').is_dir():
 shutil.copytree(dist/'fx',assets/'fx',dirs_exist_ok=True)
if Path('extra').is_dir():
 shutil.copytree('extra',assets,dirs_exist_ok=True)
for resource in ('art/cover.webp','art/river.webp','fx/comet.mp3','fx/iva1.mp3','fx/iva2.mp3','fx/iva3.mp3'):
 assert (assets/resource).is_file(),resource
def patch(name,*pairs,tail=''):
 path=assets/name
 text=path.read_text()
 for a,b in pairs:
  assert a in text,a
  text=text.replace(a,b)
 path.write_text(text.rstrip()+'\n'+tail+'\n')
patch('soundscape.mjs',
 ("'rupture','ascent','iva','iva1'","'rupture','iva1'"),
 ("const src=['ascent','iva'].includes(name)?'score/'+name+'.mp3':'fx/'+name+'.mp3'","const src='fx/'+name+'.mp3'"))
patch('bridge.mjs',
 ("let music=get('deltaMusic')!=='0'","let music=false"),
 (" button(g,music?'Музыка включена':'Музыка выключена',()=>{music=!music;store('deltaMusic',music?'1':'0');pause()})",""),
 ("void landscape();",""),
 ("$('stormLink').href='./'","$('stormLink').href='index.html'"),
 ("$('ivaLink').href='./'","$('ivaLink').href='index.html'"),
 ("link.href='./'","link.href='index.html'"),
 tail="""
window.gamePause=()=>{if(s&&!opened)pause();hush()}
window.gameBack=()=>{
 if(!s&&!opened){
  if(flight){location.replace('index.html');return true}
  return false
 }
 if(opened==='lost'||opened==='won'){location.replace('index.html');return true}
 if(!s){opened='';$('shade').hidden=true;$('hud').inert=false;return true}
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))
 return true
}
""")
patch('main.mjs',("if(!document.fullscreenEnabled)$('full').hidden=true","$('full').hidden=true"),
 ("if(document.fullscreenEnabled&&!document.fullscreenElement)await $('stage').requestFullscreen()","return"),
 tail="""
window.gamePause=()=>{hide();engine(0);rainSound(0);toolsFX(0,0)}
window.gameBack=()=>{
 if(!s&&!overlay){location.replace('index.html');return true}
 if(overlay&&!['tree','pause','help','log','difficulty','fresh','reset','credits'].includes(overlay)){menu();return true}
 escape();return true
}
""")
patch('classic.html',('href="./"','href="index.html"'))
for page in ('index.html','classic.html'):
 path=assets/page
 text=path.read_text()
 start='<script type="module" src="'
 assert start in text
 text=text.replace(start,'''<script>
   window.addEventListener('error',function(e){
    if(!e.target || e.target.tagName!=='SCRIPT')return
    const box=document.createElement('div')
    box.style.cssText='position:fixed;inset:0;background:#06141e;color:#dbf8fc;display:grid;place-content:center;z-index:300;padding:28px;text-align:center'
    box.textContent='Не удалось запустить игру. Обновите Android System WebView и откройте приложение снова.'
    document.body.append(box)
   },true)
 </script>
 '''+start)
 path.write_text(text)
for p in assets.rglob('*'):
 if not p.is_file():continue
 if p.suffix in ('.mjs','.html','.css'):
  for dep in re.findall(r"""[('"](\./[a-zA-Z0-9-]+\.mjs|art/[a-zA-Z0-9_.-]+\.(?:webp|woff))['")]+""",p.read_text()):
   assert (assets/dep).exists(),(dep,p)
print('Game assets ready',sum(p.is_file() for p in assets.rglob('*')))
