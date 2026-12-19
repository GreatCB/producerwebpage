import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import * as F from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
const config=await (await fetch('/api/config')).json()
const $=s=>document.querySelector(s),panel=$('#auth'),admin=!!$('#workspace'),msg=s=>$('#status').textContent=s
function el(parent,t,s=''){const e=document.createElement(t);e.textContent=s;parent.append(e);return e}
function action(p,s,fn){const b=el(p,'button',s);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){msg(e.code==='auth/requires-recent-login'?'Sign in again to continue.':admin?'인증 실패 · 로그인과 계정 권한을 확인하세요.':'Unable to continue. Check your details or try again later.')}finally{b.disabled=false}}}
if(!config.apiKey){msg(admin?'Firebase 연결 대기':'Sign-in not configured.')}else{
 const auth=F.getAuth(initializeApp(config))
 await F.setPersistence(auth,F.browserSessionPersistence)
 const google=()=>F.signInWithPopup(auth,new F.GoogleAuthProvider())
 F.onAuthStateChanged(auth,async u=>{
 panel.replaceChildren();msg('')
 if(admin)$('#workspace').hidden=true
 if(!u){
 action(panel,admin?'관리자 Google 로그인':'Continue with Google',google)
 if(admin)return
 let form=el(panel,'form');form.onsubmit=e=>e.preventDefault()
 const email=el(el(form,'label','Email'),'input'),pw=el(el(form,'label','Password'),'input')
 email.type='email';pw.type='password';pw.autocomplete='current-password';email.required=true
 action(form,'Sign in',()=>F.signInWithEmailAndPassword(auth,email.value,pw.value))
 action(form,'Create account',async()=>{if(!email.reportValidity()||pw.value.length<12)return msg('Use a valid email and at least 12 characters.');let result=await F.createUserWithEmailAndPassword(auth,email.value,pw.value);await F.sendEmailVerification(result.user);msg('Check your inbox to verify your email.')})
 action(form,'Reset password',async()=>{if(!email.reportValidity())return;await F.sendPasswordResetEmail(auth,email.value).catch(()=>{});msg('If eligible, you will receive a reset link.')})
 return
 }
 action(panel,admin?'로그아웃':'Sign out',async()=>{if(admin&&!confirm('저장하지 않은 변경 사항을 닫을까요?'))return;await F.signOut(auth);location.reload()})
 if(admin){
 try{await (await import('./studio.js')).openStudio(u)}catch{msg('관리자 권한이 없거나 연결이 만료됐습니다.')}
 return
 }
 const form=el(panel,'form');form.onsubmit=e=>e.preventDefault();el(form,'h2',u.email)
 if(!u.emailVerified){el(form,'p','Verify your email and refresh this page.');action(form,'Resend verification',()=>F.sendEmailVerification(u))}
 else{
 let input=el(el(form,'label','Display name'),'input');input.value=u.displayName||'';input.maxLength=60
 action(form,'Update name',async()=>{await F.updateProfile(u,{displayName:input.value.trim()});msg('Name saved.')})
 }
 el(form,'p','Orders, receipts and downloads are managed separately by Gumroad.')
 el(form,'a','Open Gumroad Library ↗').href='https://gumroad.com/library'
 action(form,'Delete GreatC account',async()=>{if(confirm('Permanently delete your GreatC login? Your Gumroad account and orders will remain.'))await F.deleteUser(u)})
 })
}
