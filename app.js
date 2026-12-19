async function source(){
 if(parent===window||location.search!=='?preview=1')return fetch('/api/catalog').then(r=>r.json())
 return new Promise(resolve=>window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||!e.data?.preview)return
 const c=e.data.preview
 for(const k of ['products','music','pages','sections','posts'])c[k]=c[k].filter(x=>!x.hidden)
 resolve(c)
 }))
}
async function start(){const site=await source(); const $=s=>document.querySelector(s), main=$('main'), nav=$('nav')
const routes={home:'Home',store:'Store',music:'Music',free:'Free Downloads',about:'About',content:'Content',contact:'Contact'}
const policies={faq:'FAQ',privacy:'Privacy Policy',terms:'Terms of Service',refund:'Refund Policy',license:'Sample Licensing'}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const links=obj=>Object.entries(obj||{}).filter(([k,v])=>/^https:\/\//.test(v)).map(([k,v])=>'<a href="'+esc(v)+'">'+esc(k)+' ↗</a>').join(' ')
const menuLinks=obj=>Object.entries(obj).map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join('')
brand.textContent=site.artist
const block=x=>'<article class="story"><h2>'+esc(x.title)+'</h2>'+(x.image?'<img src="'+esc(x.image)+'" alt="">':'')+'<p>'+esc(x.body)+'</p>'+(x.url?links({[x.label||'Open']:x.url}):'')+'</article>'
for(let x of site.pages)routes['page-'+x.id]=x.title
for(let m of site.menu)if(Object.hasOwn(routes,m.key))routes[m.key]=m.title
nav.innerHTML=site.menu.filter(m=>!m.hidden).map(m=>'<a href="#'+esc(m.key)+'">'+esc(m.title)+'</a>').join('')+site.pages.map(x=>'<a href="#page-'+esc(x.id)+'">'+esc(x.title)+'</a>').join('')+'<a href="/account">Account</a>'
$('footer').innerHTML='<b>© '+esc(site.artist)+'</b>'+menuLinks({contact:'Contact',...policies})+links(site.social)
menu.onclick=()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open'))
const all=[...site.products,...site.music],paid=site.products.filter(x=>!x.free)
const play=x=>x?.audio?'<button class="play" aria-label="Play '+esc(x.title)+'" data-play="'+all.indexOf(x)+'">▶</button>':''
const cover=x=>'<img loading="lazy" src="'+esc(x.cover||'0.png')+'" alt="">'
const card=x=>'<article><div class="cover"><a href="#product/'+esc(x.id)+'" aria-label="View '+esc(x.title)+'">'+cover(x)+(x.demo?'<b>'+esc(x.title)+'</b><small>GreatC　 /　 CONCEPT</small>':'')+'</a>'+play(x)+'</div><h3><a href="#product/'+esc(x.id)+'">'+esc(x.title)+'</a><span>'+esc(x.demo?'Demo':x.free?'Free':x.price)+'</span></h3>'+esc(x.category)+'</article>'
const grid=xs=>'<div class="grid">'+(xs.map(card).join('')||'Nothing published yet.')+'</div>'
function stream(x){
 let href=x.links?.SoundCloud
 if(!/^https:\/\/soundcloud\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+/.test(href))return ''
 return '<button data-sc="'+esc(href)+'">Load SoundCloud player</button>'
}
const songs=xs=>xs.map(x=>'<div class="song">'+cover(x)+play(x)+'<strong>'+esc(x.title)+'</strong> '+esc(x.demo?'Test audio':x.date)+'<div class="streams">'+links(x.links)+stream(x)+'</div>'+'</div>').join('')||'No releases yet.'
const heading=(s,path,label)=>'<div class="heading"><h2>'+esc(s)+'</h2>'+(path?'<a href="#'+path+'">'+label+' ↗</a>':'')+'</div>'
const draft=site.draft?'<small class="draft">Design preview　/　Sample content only</small>':''
function detail(x){
 let specs={Contents:x.files,Compatibility:x.compatibility,Format:x.format,Size:x.size,License:x.license}
 return '<a href="#'+(x.free?'free':'store')+'">← Back to collection</a><div class="detail">'+cover(x)+'<div><small>'+esc(x.category)+'</small><h1>'+esc(x.title)+'</h1>'+(x.audio?play(x)+' Audio demo':'')+'<p>'+esc(x.demo?'Concept artwork and test loop only. No product is available.':x.description)+'</p>'+Object.entries(specs).filter(([k,v])=>v).map(([k,v])=>'<p>'+k+' — '+esc(v)+'</p>').join('')+(!x.demo&&x.license&&(x.free||x.price)&&/^https:\/\//.test(x.checkout)?'<a class="btn" href="'+esc(x.checkout)+'">'+(x.free?'Download':'Buy · '+esc(x.price))+' ↗</a>':'')+'</div></div>'+heading('More sounds')+grid(paid.filter(y=>y!==x).slice(0,3))
}
function render(){
 let [page,id]=location.hash.slice(1).split('/'),x=site.products.find(y=>y.id===id),html=''
 if(!Object.hasOwn({...routes,...policies},page)&&!(page==='product'&&x))page='home'
 let title=page==='product'?x.title:routes[page]||policies[page]
 document.title=site.artist+' — '+title
 nav.classList.remove('open');menu.setAttribute('aria-expanded','false')
 nav.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(page==='product'?'store':page)))
 if(page==='home'){
 let m=site.music[0]
 html='<div class="hero"><div><small><i></i>'+esc(site.genre)+' music　 /　 Producer & DJ</small><h1>'+esc(site.artist)+'</h1><div class="actions"><a class="btn" href="#store">Explore store　↗</a><a href="#music">Music　→</a></div></div><div class="bottom">'+draft+(m?'<div class="mini">'+play(m)+'<div><small>'+(m.demo?'Test preview':'Latest release')+'</small><b>'+esc(m.title)+'</b></div></div>':'')+'</div></div><section>'+site.sections.map(block).join('')+heading('Featured sounds','store','View store')+grid(paid.slice(0,3))+heading('Music','music','All music')+songs(site.music.slice(0,1))+heading('Free downloads','free','View all')+grid(site.products.filter(x=>x.free).slice(0,3))+heading(site.artist,'about','About the artist')+'</section>'
 }else{
 if(page==='store'){
 let cats=['All Products',...new Set([...site.categories,...paid.map(x=>x.category)])]
 html='<div class="filters">'+cats.map((c,i)=>'<button aria-pressed="'+(!i)+'">'+c+'</button>').join('')+'</div><div id="items">'+grid(paid)+'</div>'
 }else if(page==='free')html=grid(site.products.filter(x=>x.free))
 else if(page==='music')html=songs(site.music)
 else if(page==='product')html=detail(x)
 else if(page==='about')html=(site.photo?'<img class="portrait" src="'+esc(site.photo)+'" alt="Artist">':'')+'<p>'+esc(site.bio||site.artist+' · EDM producer & DJ')+'</p>'
 else if(page==='contact')html='<p>Bookings, collaborations, remixes & business inquiries</p>'+(site.email?'<a href="mailto:'+esc(site.email)+'">'+esc(site.email)+'</a>':'Contact details coming soon.')+links(site.social)
 else if(page.startsWith('page-'))html=block(site.pages.find(x=>'page-'+x.id===page))
 else if(page==='content')html=site.posts.map(block).join('')+links(site.content)||'Studio videos and tutorials coming soon.'
 else html='<p>'+esc(site.policies[page]||'Pending artist review. No terms published yet.')+'</p>'
 html='<section>'+draft+(page==='product'?'':'<h1>'+esc(title)+'</h1>')+html+'</section>'
 }
 main.innerHTML=html
 main.querySelectorAll('.filters button').forEach((b,i)=>b.onclick=()=>{
 main.querySelectorAll('.filters button').forEach(v=>v.setAttribute('aria-pressed',v===b))
 $('#items').innerHTML=grid(paid.filter(x=>!i||x.category===b.textContent));sync()
 })
 if(page==='home'&&/^https:\/\//.test(site.banner)){let bg=document.createElement('img');bg.className='banner';bg.src=site.banner;bg.alt='';document.querySelector('.hero').prepend(bg)}
 sync();window.scrollTo(0,0)
}
const audio=new Audio(),bar=$('aside'),canvas=$('canvas'),ctx=canvas.getContext('2d')
let current=-1,peaks=[]
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
function sync(){
 for(let b of document.querySelectorAll('[data-play],#toggle')){
 let i=b===toggle?current:+b.dataset.play,on=current===i&&!audio.paused
 b.textContent=on?'Ⅱ':'▶';b.setAttribute('aria-label',(on?'Pause ':'Play ')+(all[i]?.title||''))
 }
}
function draw(){
 let d=audio.duration||0,t=audio.currentTime
 seek.value=d?t/d*1000:0;time.textContent=clock(t)+' / '+clock(d)
 ctx.clearRect(0,0,900,70)
 for(let j=0;j<150;j++){ctx.fillStyle=j<seek.value*.15?'white':'#777';let h=4+(peaks[j]||0)*64;ctx.fillRect(j*6,35-h/2,4,h)}
}
async function waveform(i){
 if(location.protocol==='file:'){peaks=window.previewPeaks?.[i]||[];draw();return}
 try{
 let data=await (await fetch(all[i].audio)).arrayBuffer()
 let samples=(await new OfflineAudioContext(1,1,22050).decodeAudioData(data)).getChannelData(0)
 if(i!==current)return
 peaks=Array.from({length:150},(_,j)=>{let v=0;for(let n=Math.floor(j*samples.length/150);n<(j+1)*samples.length/150;n+=3)v=Math.max(v,Math.abs(samples[n]));return v})
 draw()
 }catch{}
}
function listen(i){main.querySelectorAll('iframe').forEach(f=>f.remove());
 if(i<0)return
 if(i!==current){audio.pause();current=i;audio.src=all[i].audio;peaks=[];waveform(i)}
 else if(!audio.paused){audio.pause();return}
 track.textContent=all[i].title;bar.hidden=false
 audio.play().catch(e=>{if(e.name!=='AbortError')track.textContent='Audio unavailable'})
}
main.onclick=e=>{if(e.target.dataset.sc){audio.pause();let f=document.createElement('iframe');f.src='https://w.soundcloud.com/player/?auto_play=false&url='+encodeURIComponent(e.target.dataset.sc);f.title='SoundCloud';e.target.replaceWith(f);return}let b=e.target.closest('[data-play]');if(b)listen(+b.dataset.play)}
toggle.onclick=()=>listen(current)
audio.onpause=audio.onplay=audio.onended=sync
audio.ontimeupdate=audio.onloadedmetadata=draw
seek.oninput=()=>{if(audio.duration)audio.currentTime=seek.value*audio.duration/1000}
vol.oninput=()=>audio.volume=Number(vol.value);vol.oninput()
closePlayer.onclick=()=>{audio.pause();bar.hidden=true;current=-1}
window.onhashchange=render;render()

}
start().catch(()=>document.querySelector('main').textContent='Unable to load catalog. Please refresh.')