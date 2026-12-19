import worker from './_worker.js'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('schema.sql','utf8'))
const env={DB:{prepare(sql){return{bind(...v){this.args=v;return this},first(){return db.prepare(sql).get(...this.args||[])},all(){return {results:db.prepare(sql).all()}},run(){const r=db.prepare(sql).run(...this.args);return {meta:{changes:r.changes,last_row_id:r.lastInsertRowid}}}}}},OWNER_UID:'owner',FIREBASE_WEB_KEY:'unit-test',ASSETS:{fetch:()=>new Response(fs.readFileSync('catalog.json'))}}
let now=Date.now()/1000,origin='https://preview.example.org'
function token(uid,exp=now+300){return 'test.'+Buffer.from(JSON.stringify({sub:uid,exp,auth_time:now,iss:'https://securetoken.google.com/greatcmusic-2100d',aud:'greatcmusic-2100d',firebase:{sign_in_provider:'google.com'}})).toString('base64url')+'.fixture'}
const owner=token('owner'),member=token('visitor'),expired=token('owner',now-2)
global.fetch=async(_,o)=>{let t=JSON.parse(o.body).idToken;return [owner,member,expired].includes(t)?Response.json({users:[{emailVerified:true,localId:t===member?'visitor':'owner'}]}):new Response(null,{status:401})}
async function call(path,status,t,body,from=origin){
 let data=JSON.stringify(body),headers={Origin:from,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(data||''))}
 if(t)headers.Authorization='Bearer '+t
 let r=await worker.fetch(new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers,body:body?data:undefined}),env)
 assert.equal(r.status,status,path+' status '+r.status)
 return r.json()
}
let site=await call('catalog',200)
for(const t of [null,member,expired,'invalid'.repeat(10)])for(const path of ['studio','draft','publish'])await call(path,403,t,path==='studio'?null:{site,version:0})
for(const path of ['role','orders','upload','webhook','download','users'])await call(path,404,member,{})
await call('publish',403,owner,{site,version:0},'https://other.example')
for(const title of ['<script>','<img onerror=alert(1)>'])await call('publish',400,owner,{site:{...site,sections:[{title}]},version:0})
site.posts=[{id:'a',title:'draft',hidden:true},{id:'b',title:'visible'}]
await call('draft',200,owner,{site,version:0})
assert.equal((await call('catalog',200)).posts.length,0)
await call('publish',409,owner,{site,version:0})
await call('publish',200,owner,{site,version:1})
const original=await call('catalog',200)
assert.deepEqual(original.posts,[site.posts[1]])
await call('publish',200,owner,{site:{...site,artist:'changed'},version:2})
let backup=await call('studio?id=2',200,owner)
await call('publish',200,owner,{site:backup.site,version:3})
assert.deepEqual(await call('catalog',200),original)
console.log('OK local SQLite, mocked identity provider, access, visibility, concurrency, restoration')

