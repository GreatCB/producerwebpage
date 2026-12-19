export async function openStudio(user){
const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),foot=$('footer'),say=s=>$('#status').textContent=s
const el=(p,t,s='')=>{const e=document.createElement(t);e.textContent=s;p.append(e);return e}
const btn=(p,s,fn)=>{let b=el(p,'button',s);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){say(e.message)}finally{b.disabled=false}};return b}
async function api(path='studio',body){
 let r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
 if(!r.ok)throw Error(({400:'입력값과 상품 링크, 제목을 확인하세요. 꺾쇠는 사용할 수 없습니다.',409:'다른 버전이 저장됐습니다. 사본을 내려받은 뒤 새로고침하세요.',413:'용량 한도 초과 · 텍스트를 줄이세요.',403:'권한을 확인하고 다시 로그인하세요.'})[r.status]||'연결 실패 · 변경사항이 저장되지 않았습니다.')
 return r.json()
}
let {site,version,history}=await api(),prev=[],next=[],saved=JSON.stringify(site),tab='홈'
const types={홈:'sections',페이지:'pages',상품:'products',음악:'music',블로그:'posts'}
const labels=['대시보드',...Object.keys(types),'메뉴 및 카테고리','디자인 및 SNS','미리보기','백업 및 복구','운영 도구','사용 설명서']
const dirty=()=>saved!==JSON.stringify(site)
window.onbeforeunload=e=>{if(dirty()){e.preventDefault();e.returnValue=true}}
function checkpoint(){prev.push(structuredClone(site));if(prev.length>40)prev.shift();next=[];say('저장 전')}
function change(fn){checkpoint();fn();show(tab)}
function field(p,x,k,title,type='text'){
 const l=el(p,'label',title),i=el(l,type==='area'?'textarea':'input')
 if(type!=='area')i.type=type
 if(type==='checkbox')i.checked=!!x[k];else i.value=x[k]||''
 i.onfocus=()=>{i.dataset.fresh='yes'}
 i.oninput=()=>{if(i.dataset.fresh){checkpoint();delete i.dataset.fresh}x[k]=type==='checkbox'?i.checked:i.value;say('저장 전')}
 return i
}
function link(p,name,url){let a=el(p,'a',name+' ↗');a.href=url;a.target='_blank';a.rel='noopener'}
function list(k){
 let arr=site[k],query=el(main,'input');query.placeholder='제목 검색'
 query.oninput=()=>main.querySelectorAll('details').forEach(d=>d.hidden=!d.querySelector('summary').textContent.toLowerCase().includes(query.value.toLowerCase()))
 btn(main,'＋ '+tab+' 추가',()=>{change(()=>arr.unshift({title:'Untitled',id:crypto.randomUUID(),...(k==='products'?{category:site.categories[0]||'Packs',free:false}:k==='music'?{links:{}}:{})}));main.querySelector('details').open=true})
 arr.forEach((x,i)=>{
 let d=el(main,'details'),sum=el(d,'summary',(x.hidden?'[숨김] ':'')+x.title)
 sum.draggable=true;sum.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i))
 sum.ondragover=e=>e.preventDefault();sum.ondrop=e=>{e.preventDefault();let j=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(j)&&arr[j])change(()=>arr.splice(i,0,arr.splice(j,1)[0]))}
 let bar=el(d,'section')
 for(let delta of [-1,1])if(arr[i+delta])btn(bar,delta<0?'↑ 위':'↓ 아래',()=>change(()=>arr.splice(i+delta,0,arr.splice(i,1)[0])))
 btn(bar,'복제',()=>change(()=>arr.splice(i+1,0,{...structuredClone(x),id:crypto.randomUUID(),hidden:true})))
 btn(bar,'삭제',()=>{if(confirm('목록에서 삭제할까요? 게시 전까지 기존 공개본은 유지됩니다.'))change(()=>arr.splice(i,1))})
 field(d,x,'hidden','공개 목록에서 숨김','checkbox')
 field(d,x,'title','제목').addEventListener('input',()=>sum.textContent=x.title)
 if(['products','music'].includes(k)){
 field(d,x,'demo','테스트 콘텐츠','checkbox');field(d,x,'cover','커버 URL 또는 기존 파일명');field(d,x,'audio','미리듣기 URL 또는 기존 파일명')
 }else{
 field(d,x,'body','본문','area');field(d,x,'image','이미지 URL');field(d,x,'url','버튼 HTTPS 링크');field(d,x,'label','버튼 이름')
 if(k!=='sections')field(d,x,'id','주소 이름 · 영문 소문자, 숫자, 하이픈')
 }
 if(k==='music'){field(d,x,'date','발매일','date');for(let s of ['SoundCloud','Spotify','YouTube','Apple Music'])field(d,x.links,s,s+' 링크')}
 if(k==='products'){
 field(d,x,'free','무료 배포','checkbox')
 for(let [key,label] of Object.entries({category:'카테고리',price:'가격 표시 (예 $9.99)',description:'상세 설명',files:'파일 구성',format:'형식',size:'용량',compatibility:'호환성',license:'라이선스',checkout:'Gumroad 상품 주소'}))field(d,x,key,label,['license','description'].includes(key)?'area':'text')
 el(d,'p','결제 금액은 Gumroad에서도 변경하세요. ZIP 파일은 Gumroad에만 등록하세요.')
 }
 })
}
async function show(name){
 tab=name;main.replaceChildren();el(main,'h1',name);for(let b of nav.children)b.className=b.textContent===name?'active':''
 if(types[name])return list(types[name])
 if(name==='대시보드'){el(main,'p','작업 버전 '+version+' · 임시 저장은 비공개입니다.');for(let [t,k] of Object.entries(types))btn(el(main,'article'),t+'　'+site[k].length,()=>show(t))}
 if(name==='메뉴 및 카테고리'){
 el(main,'p','이름을 바꾸면 상품 분류도 함께 바뀝니다. 사용 중인 분류는 상품을 먼저 이동하세요.')
 for(let [i,v] of site.categories.entries()){
 let row=el(main,'section');btn(row,v+' · 이름 변경',()=>{let n=prompt('새 이름',v)?.trim();if(n&&!site.categories.includes(n))change(()=>{site.categories[i]=n;for(let x of site.products)if(x.category===v)x.category=n})})
 btn(row,'삭제',()=>{if(site.products.some(x=>x.category===v))return say('사용 중인 분류입니다.');if(confirm('삭제할까요?'))change(()=>site.categories.splice(i,1))})
 }
 btn(main,'분류 추가',()=>{let n=prompt('카테고리 이름')?.trim();if(n&&!site.categories.includes(n))change(()=>site.categories.push(n))})
 el(main,'h2','상단 메뉴')
 site.menu.forEach((m,i)=>{let p=el(main,'article');field(p,m,'title',m.key);field(p,m,'hidden','숨김','checkbox');if(i)btn(p,'위로',()=>change(()=>site.menu.splice(i-1,0,site.menu.splice(i,1)[0])))})
 }
 if(name==='디자인 및 SNS'){
 for(let [k,v] of Object.entries({artist:'아티스트명',genre:'장르',email:'공개 문의 이메일',photo:'프로필 사진 URL',banner:'홈 배경 이미지 URL',bio:'자기소개'}))field(main,site,k,v,k==='bio'?'area':'text')
 field(main,site,'draft','시안 표시','checkbox');for(let k of ['SoundCloud','Instagram','Spotify','YouTube','TikTok','Reddit','Apple Music'])field(main,site.social,k,k)
 }
 if(name==='미리보기'){
 el(main,'p','홈에서 아티스트 이름, 추가한 섹션 제목·본문을 눌러 수정합니다. 섹션 이미지를 누르면 새 주소를 입력할 수 있습니다.')
 let row=el(main,'section'),f=el(main,'iframe');f.title='비공개 미리보기';f.src='/?preview=1';f.width='100%'
 f.onload=()=>{
 const doc=f.contentDocument
 const watch=new MutationObserver(()=>{
 if(!doc.querySelector('.hero'))return
 function editable(e,obj,k){
 if(!e||e.dataset.edited)return
 e.dataset.edited='yes';e.contentEditable='plaintext-only';e.title='클릭하여 수정'
 e.onfocus=checkpoint
 e.oninput=()=>{obj[k]=e.innerText;say('저장 전')}
 }
 editable(doc.querySelector('.hero h1'),site,'artist')
 const rows=site.sections.filter(x=>!x.hidden)
 doc.querySelectorAll('.story').forEach((a,i)=>{
 let x=rows[i];if(!x)return
 editable(a.querySelector('h2'),x,'title');editable(a.querySelector('p'),x,'body')
 let img=a.querySelector('img')
 if(img)img.onclick=()=>{let url=prompt('HTTPS 이미지 주소',x.image);if(url?.startsWith('https://')){checkpoint();x.image=url;img.src=url}}
 })
 })
 watch.observe(doc.body,{subtree:true,childList:true})
 f.contentWindow.postMessage({preview:site},location.origin)
 }
 for(let [s,w] of [['PC','100%'],['태블릿','768'],['모바일','390']])btn(row,s,()=>f.width=w)
 }
 if(name==='운영 도구'){
 el(main,'p','주문·할인·환불은 판매자 계정에서 처리합니다. 회원과 사용량은 각 서비스의 권한이 필요합니다.')
 for(let [k,u] of Object.entries({Gumroad:'https://gumroad.com/dashboard',Firebase:'https://console.firebase.google.com/project/greatcmusic-2100d/authentication/users',Cloudflare:'https://dash.cloudflare.com/'}))link(main,k,u)
 }
 if(name==='사용 설명서')el(main,'pre',(await (await fetch('/OWNER_GUIDE.md')).text()))
 if(name==='백업 및 복구'){
 btn(main,'작업본 JSON 저장',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(site,null,2)]));a.download='GreatC-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})
 let file=el(main,'input');file.type='file';file.accept='.json'
 btn(main,'선택한 사본 열기',async()=>{let f=file.files[0];if(!f||f.size>450000)return say('450KB 이하 JSON을 선택하세요.');let data=JSON.parse(await f.text());if(!Object.values(types).every(k=>Array.isArray(data[k]))||!Array.isArray(data.menu))return say('잘못된 사본입니다.');if(confirm('현재 작업을 바꿀까요?'))change(()=>site=data)})
 for(let h of history)btn(el(main,'article'),h.id+' · '+(h.kind==='publish'?'게시':'임시')+' · '+h.created+' UTC 불러오기',async()=>{if(confirm('과거 버전을 편집기로 불러올까요?')){let old=await api('studio?id='+h.id);change(()=>site=old.site)}})
 }
}
nav.replaceChildren();foot.replaceChildren()
for(let t of labels)btn(nav,t,()=>show(t))
for(let [s,back] of [['실행 취소',true],['다시 실행',false]])btn(foot,s,()=>{let a=back?prev:next,b=back?next:prev;if(a.length){b.push(site);site=a.pop();show(tab);say('변경됨')}})
for(let [label,mode] of [['임시 저장','draft'],['게시','publish']])btn(foot,label,async()=>{
 if(mode==='publish'&&!confirm('숨김 항목을 제외하고 공개할까요?'))return
 let snapshot=JSON.stringify(site),r=await api(mode,{site,version});saved=snapshot;version=r.version;say(label+' 완료 · '+version+(dirty()?' 이후 수정 있음':''));history=(await api()).history
})
$('#workspace').hidden=false;show('대시보드')
}
