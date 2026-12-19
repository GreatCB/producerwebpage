const project='greatcmusic-2100d'
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self' https://www.gstatic.com https://apis.google.com; connect-src 'self' https://*.googleapis.com; img-src 'self' https: blob:; style-src 'self' 'unsafe-inline'; media-src 'self' https:; frame-src 'self' https://greatcmusic-2100d.firebaseapp.com https://w.soundcloud.com https://open.spotify.com https://www.youtube-nocookie.com; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"}
const reply=(data,status=200)=>Response.json(data,{status,headers})
function check(v){if(!v)throw Error('invalid')}
function validate(s){
 const array=v=>Array.isArray(v)&&v.length<=500
 const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const str=v=>typeof v==='string'&&v.length<30000&&!/[<>\x00]/.test(v)
 const url=v=>!v||(/^https:\/\/[a-z0-9.-]+[/?#]/i.test(v+'/')&&!/[\s"\\]/.test(v)&&!new URL(v).username)
 function walk(o){
 if(array(o))return o.forEach(walk)
 if(obj(o))return Object.entries(o).forEach(([k,v])=>{check(str(k)&&!['__proto__','prototype','constructor'].includes(k));walk(v)})
 check(str(o)||typeof o==='boolean')
 }
 walk(s)
 check(obj(s)&&str(s.artist)&&s.artist.trim()&&array(s.categories)&&s.categories.every(str)&&array(s.products)&&array(s.music)&&array(s.pages)&&array(s.posts)&&array(s.sections))
 for(const x of [s.social,s.content,...s.music.map(m=>m.links)])check(obj(x)&&Object.values(x).every(v=>str(v)&&url(v)))
 check(obj(s.policies)&&typeof s.draft==='boolean'&&array(s.menu))
 check(s.menu.every(m=>obj(m)&&['home','store','free','music','about','contact','content'].includes(m.key)&&str(m.title)&&m.title.trim()))
 check(new Set(s.menu.map(m=>m.key)).size===s.menu.length)
 for(const key of ['email','bio','photo','banner','genre'])if(s[key])check(str(s[key]))
 if(s.banner)check(url(s.banner))
 if(s.photo)check(url(s.photo)||/^[\w-]+\.(png|jpg|jpeg|webp)$/i.test(s.photo))
 if(!s.draft)check(![...s.products,...s.music].some(x=>x.demo&&!x.hidden))
 for(const x of [...s.products,...s.music,...s.pages,...s.posts,...s.sections]){
 check(obj(x)&&str(x.title)&&x.title.trim())
 for(const k of ['audio','cover','image'])if(x[k])check(str(x[k])&&(url(x[k])||/^[\w-]+\.(png|jpg|jpeg|webp|mp3|wav)$/i.test(x[k])))
 if(x.url)check(url(x.url))
 if(x.checkout)check(url(x.checkout)&&/^https:\/\/([a-z0-9-]+\.)?gumroad\.com\/l\/[\w-]+(?:[/?#].*)?$/i.test(x.checkout))
 }
 for(const a of [s.products,s.pages,s.posts]){
 check(new Set(a.map(x=>x.id)).size===a.length)
 a.forEach(x=>check(/^[a-z0-9-]{1,80}$/.test(x.id)&&str(x.id)))
 }
 s.products.forEach(x=>check(str(x.category)&&x.category.trim()))
 return s
}
function visible(s){
 let c=structuredClone(s)
 for(const k of ['products','music','pages','posts','sections'])c[k]=c[k].filter(x=>!x.hidden)
 return c
}
async function owner(req,env){
 const auth=req.headers.get('Authorization')||''
 if(!env.OWNER_UID||!env.FIREBASE_WEB_KEY||!/^Bearer [\w.-]{20,6000}$/.test(auth))return false
 const token=auth.slice(7)
 const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_WEB_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})})
 if(!r.ok)return false
 const u=(await r.json()).users?.[0]
 if(!u||u.disabled||u.localId!==env.OWNER_UID||!u.emailVerified)return false
 const p=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))
 return p.aud===project&&p.iss==='https://securetoken.google.com/'+project&&p.sub===u.localId&&p.exp>Date.now()/1000&&p.auth_time>=Number(u.validSince||0)&&p.auth_time>Date.now()/1000-3600&&p.firebase?.sign_in_provider==='google.com'
}
async function handle(req,env){
 let u=new URL(req.url),p=u.pathname,db=env.DB
 if(['/test.mjs','/schema.sql','/_worker.js'].includes(p))return reply({},404)
 const asset=async path=>env.ASSETS.fetch(new Request(new URL(path,u)))
 if(p==='/api/config')return reply({projectId:project,authDomain:project+'.firebaseapp.com',apiKey:env.FIREBASE_WEB_KEY||''})
 if(p==='/api/catalog'||p==='/catalog.json'){
 let row=db&&await db.prepare("SELECT body FROM revisions WHERE kind='publish' ORDER BY id DESC LIMIT 1").first()
 return reply(row?visible(validate(JSON.parse(row.body))):await (await asset('/catalog.json')).json())
 }
 if(!p.startsWith('/api/')){
 if(['/editor','/editor.html'].includes(p))return Response.redirect(u.origin+'/studio',302)
 const res=await env.ASSETS.fetch(req)
 const result=new Response(res.body,res)
 for(let [k,v] of Object.entries(headers))if(k!=='Cache-Control'||p.startsWith('/studio'))result.headers.set(k,v)
 return result
 }
 if(!['/api/studio','/api/draft','/api/publish'].includes(p))return reply({},404)
 if(!await owner(req,env))return reply({},403)
 if(!db)return reply({},503)
 if(p==='/api/studio'&&req.method==='GET'){
 let history=(await db.prepare('SELECT id,kind,created FROM revisions ORDER BY id DESC LIMIT 60').all()).results
 let id=Number(u.searchParams.get('id')||history[0]?.id||0)
 let row=id?await db.prepare('SELECT body FROM revisions WHERE id=?').bind(id).first():null
 return reply({history,version:history[0]?.id||0,site:row?JSON.parse(row.body):await (await asset('/catalog.json')).json()})
 }
 if(req.method!=='POST'||p==='/api/studio'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return reply({},403)
 if(Number(req.headers.get('Content-Length')||Infinity)>450000)return reply({},413)
 let data
 try{data=await req.json();validate(data.site);check(Number.isSafeInteger(data.version))}catch{return reply({},400)}
 const result=await db.prepare('INSERT INTO revisions(kind,body,actor) SELECT ?,?,? WHERE COALESCE((SELECT max(id) FROM revisions),0)=?').bind(p.slice(5),JSON.stringify(data.site),env.OWNER_UID,data.version).run()
 return result.meta.changes?reply({version:result.meta.last_row_id}):reply({},409)
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return reply({},503)}}}
