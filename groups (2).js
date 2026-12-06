'use strict';
/* Real shared groups (Firebase Auth + Firestore). Needs firebase-config.js, see GROUPS_SETUP.md.
   Separate from the demo login. Security is enforced by Firestore rules, not by this file. */
const GR=[['announcements','📢 Announcements','Owner posts, everyone reads'],['feedback','💬 Feedback','Everyone'],['parents','👪 Parents','Parents only'],['students','🎒 Students','Students only']];
const G={u:null,prof:null,admin:0,cur:'feedback',msgs:[],unsub:null,err:'',reg:0,last:0,bound:0,pending:null,links:[],lu:null,note:''};
const FBV='https://www.gstatic.com/firebasejs/10.12.2/';
function groups(){return'<div id="grp"></div>'}
const gOk=()=>window.FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey&&!/YOUR_/.test(FIREBASE_CONFIG.apiKey);
function gLoad(){return new Promise((ok,no)=>{if(window.firebase&&firebase.apps.length)return ok();const l=['firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js'];let i=0;
 (function n(){if(i>=l.length){try{firebase.initializeApp(FIREBASE_CONFIG);G.auth=firebase.auth();G.db=firebase.firestore();return ok()}catch(e){return no(e)}}
  const s=document.createElement('script');s.src=FBV+l[i++];s.onload=n;s.onerror=()=>no(new Error('Could not load Firebase. Check your internet connection.'));document.head.appendChild(s)})()})}
function gStop(){if(G.unsub){G.unsub();G.unsub=null}if(G.lu){G.lu();G.lu=null}}
async function gInit(){const el=document.getElementById('grp');if(!el)return;
 if(!gOk()){el.innerHTML='<div class="card g-auth"><h2>Groups are not connected yet</h2><p class="mut">Real groups need a free Firebase project. Follow <b>GROUPS_SETUP.md</b>, then paste your settings into <b>firebase-config.js</b>.</p></div>';return}
 el.innerHTML='<div class="m-sk" style="margin:2rem"></div>';
 try{await gLoad()}catch(e){el.innerHTML=`<div class="card g-auth"><p class="err">${esc(e.message)}</p></div>`;return}
 el.onclick=gClick;el.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){if(e.target.id==='g-in'){e.preventDefault();gSend()}else if(e.target.id==='g-p')gAuth()}};
 if(!G.bound){G.bound=1;G.auth.onAuthStateChanged(async u=>{G.u=u;G.prof=null;G.admin=0;if(u){try{const p=await G.db.doc('users/'+u.uid).get();G.prof=p.exists?p.data():G.pending;G.admin=(await G.db.doc('admins/'+u.uid).get()).exists}catch{G.prof=G.pending}}gDraw();gSub();gLinks()})}else{gDraw();gSub();gLinks()}}
function gSub(){gStop();if(!G.u||!G.prof)return;
 G.unsub=G.db.collection(gPath()).orderBy('ts').limitToLast(100).onSnapshot(s=>{G.msgs=s.docs.map(d=>({id:d.id,...d.data()}));G.err='';gMsgs(1)},e=>{G.err=e.code==='permission-denied'?'You do not have access to this group.':'Connection problem. Retrying…';gMsgs()})}
function gDraw(){const el=document.getElementById('grp');if(!el)return;
 if(!G.u||!G.prof){el.innerHTML=`<div class="card g-auth"><h2>Groups</h2><p class="mut">Real accounts (separate from the demo login). Messages are shared with other members.</p>${G.u?'<p class="err">Your profile is missing. Sign out and register again.</p><button class="btn alt" data-g="out">Sign out</button>':`<div class="row"><button class="btn sm ${G.reg?'alt':''}" data-g="mode" data-v="0">Sign in</button><button class="btn sm ${G.reg?'':'alt'}" data-g="mode" data-v="1">Register</button></div><br>${G.reg?'<input id="g-n" placeholder="Display name" maxlength="30"><input id="g-u" placeholder="Username (3-20 letters, numbers, _)" maxlength="20"><select id="g-r"><option value="parent">I am a parent</option><option value="student">I am a student</option></select>':''}<input id="g-e" type="email" placeholder="Email" autocomplete="email"><input id="g-p" type="password" placeholder="Password (6+ characters)"><div class="err" id="g-x">${esc(G.note)}</div><button class="btn" data-g="go">${G.reg?'Create account':'Sign in'}</button>`}</div>`;return}
 const can=G.cur!=='announcements'||G.admin;
 el.innerHTML=`<div class="m-app g-app in"><aside class="m-l"><div class="m-h"><b>${LG}Groups</b></div><div class="mut" style="margin-bottom:.5rem">${esc(G.prof.name)}${G.admin?' · 👑 Owner':''}</div><div class="m-list" id="g-l"></div><button class="btn alt sm" data-g="out">Sign out</button></aside>
 <section class="m-c"><div class="m-hd"><button class="btn alt sm m-bk" data-g="back">←</button><b>${gTitle()}</b></div><div class="m-ms"><div class="m-sk"></div></div>${can?'<div class="m-cp"><div class="m-in"><textarea id="g-in" rows="1" maxlength="1000" placeholder="Write a message (Enter to send)"></textarea><button class="btn sm" data-g="send">➤</button></div></div>':'<div class="m-cp mut">Only the owner can post in Announcements.</div>'}</section></div>`;gMsgs();gList()}
function gMsgs(down){const ms=document.querySelector('#grp .m-ms');if(!ms)return;let day='';
 ms.innerHTML=G.err?`<div class="m-empty err">${esc(G.err)}</div>`:G.msgs.length?G.msgs.map(m=>{const t=m.ts?m.ts.toDate():new Date(),s=t.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}),sep=s!==day?`<div class="m-day">${s}</div>`:'';day=s;const me=m.uid===G.u.uid;
  return sep+`<div class="m-row ${me?'me':''}"><div class="m-b d-b"><div class="g-nm">${esc(m.name)} <span class="tag">${m.role==='owner'?'👑 Owner':esc(m.role)}</span></div>${esc(m.text).replace(/\n/g,'<br>')}<div class="m-meta">${tm(t)} ${me||G.admin?`<button class="g-x" data-g="del" data-id="${m.id}" title="Delete message">🗑</button>`:''}</div></div></div>`}).join(''):'<div class="m-empty">No messages yet. Be the first to write!</div>';
 if(down)ms.scrollTop=ms.scrollHeight}
const gErr=e=>({'auth/invalid-credential':'Wrong email or password.','auth/invalid-email':'Enter a valid email address.','auth/email-already-in-use':'That email is already registered. Try signing in.','auth/weak-password':'Password must be at least 6 characters.','auth/too-many-requests':'Too many attempts. Wait a moment and try again.','permission-denied':'Not allowed by the server rules.'}[e.code]||'Something went wrong. Please try again.');
async function gAuth(){const x=document.getElementById('g-x'),em=document.getElementById('g-e').value.trim(),pw=document.getElementById('g-p').value;x.textContent='';
 if(!/^\S+@\S+\.\S+$/.test(em))return x.textContent='Enter a valid email address.';if(pw.length<6)return x.textContent='Password must be at least 6 characters.';
 try{if(G.reg){const n=document.getElementById('g-n').value.trim();if(n.length<2)return x.textContent='Enter a display name (2+ characters).';const un=document.getElementById('g-u').value.trim().toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(un))return x.textContent='Username: 3-20 lowercase letters, numbers or _';const role=document.getElementById('g-r').value;G.pending={name:n,role,username:un};
   const c=await G.auth.createUserWithEmailAndPassword(em,pw);
   try{const b=G.db.batch();b.set(G.db.doc('usernames/'+un),{uid:c.user.uid});b.set(G.db.doc('users/'+c.user.uid),G.pending);await b.commit()}catch(e){await c.user.delete().catch(()=>{});G.pending=null;G.note='That username is already taken. Choose another.';gDraw();return}
   G.prof=G.pending;G.u=c.user;gDraw();gSub();gLinks()}
  else await G.auth.signInWithEmailAndPassword(em,pw)}catch(e){const y=document.getElementById('g-x');if(y)y.textContent=gErr(e)}}
let gBusy=0;
async function gSend(){const t=document.getElementById('g-in'),v=t.value.trim();if(!v)return toast('Type a message first.');if(Date.now()-G.last<1000)return toast('Slow down a little.');
 G.last=Date.now();t.value='';try{await G.db.collection(gPath()).add({uid:G.u.uid,name:G.prof.name,role:G.admin?'owner':G.prof.role,text:v.slice(0,1000),ts:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){t.value=v;toast(gErr(e))}}
const gPath=()=>G.cur.startsWith('link:')?'links/'+G.cur.slice(5)+'/messages':'groups/'+G.cur+'/messages';
const gTitle=()=>{if(G.cur.startsWith('link:')){const l=G.links.find(x=>'link:'+x.id===G.cur);return l?'🔒 '+esc(G.prof.role==='student'?l.parentName:l.childName):'Family chat'}return GR.find(g=>g[0]===G.cur)[1]};
function gLinks(){if(G.lu){G.lu();G.lu=null}G.links=[];if(!G.u||!G.prof)return;const f=G.prof.role==='student'?'childUid':'parentUid';
 G.lu=G.db.collection('links').where(f,'==',G.u.uid).onSnapshot(s=>{G.links=s.docs.map(d=>({id:d.id,...d.data()}));if(G.cur.startsWith('link:')&&!G.links.some(l=>'link:'+l.id===G.cur&&l.status==='accepted')){G.cur='feedback';gDraw();gSub()}else gList()},e=>toast(gErr(e)))}
function gList(){const el=document.getElementById('g-l');if(!el)return;const par=G.prof.role==='parent';
 const fam=G.links.filter(l=>par||l.status!=='declined').map(l=>{const nm=esc(par?l.childName+' (@'+l.childUsername+')':l.parentName),rel=esc(l.relation),on='link:'+l.id===G.cur;
  if(l.status==='accepted')return`<div class="m-ch ${on?'on':''}" data-g="open" data-id="link:${l.id}"><div><b>🔒 ${nm}</b><div class="mut">${par?'Your child':'Your '+rel}</div></div><button class="g-x" data-g="unlink" data-id="${l.id}" title="Remove link">✕</button></div>`;
  if(!par)return`<div class="m-ch"><div><b>${nm}</b><div class="mut">says: “I am your ${rel}”</div><button class="btn sm" data-g="acc" data-id="${l.id}">Accept</button> <button class="btn alt sm" data-g="dec" data-id="${l.id}">Decline</button></div></div>`;
  return`<div class="m-ch"><div><b>${nm}</b><div class="mut">${l.status==='pending'?'Request pending ⏳':'Declined'}</div></div><button class="g-x" data-g="unlink" data-id="${l.id}" title="${l.status==='pending'?'Cancel request':'Remove'}">✕</button></div>`}).join('');
 el.innerHTML=GR.map(g=>`<div class="m-ch ${g[0]===G.cur?'on':''}" data-g="open" data-id="${g[0]}"><div><b>${g[1]}</b><div class="mut">${g[2]}</div></div></div>`).join('')+`<h4 class="mut" style="margin:.8rem .3rem .2rem">👨‍👩‍👧 Family (private)</h4>${fam||'<div class="mut" style="padding:.3rem">'+(par?'No linked children yet.':'No requests yet.')+'</div>'}${par?`<div class="g-add"><input id="g-cu" placeholder="Child’s username"><select id="g-rel"><option value="dad">I am their dad</option><option value="mom">I am their mom</option><option value="guardian">I am their guardian</option></select><button class="btn sm" data-g="req">Send request</button><div class="err" id="g-rx"></div></div>`:''}`}
async function gReq(){const x=document.getElementById('g-rx'),u=document.getElementById('g-cu').value.trim().toLowerCase().replace(/^@/,''),rel=document.getElementById('g-rel').value;x.textContent='';
 if(!/^[a-z0-9_]{3,20}$/.test(u))return x.textContent='Enter the child’s username (letters, numbers, _).';
 try{const d=await G.db.doc('usernames/'+u).get();if(!d.exists)return x.textContent='No account with that username.';const cid=d.data().uid;if(cid===G.u.uid)return x.textContent='That is your own account.';
  const p=await G.db.doc('users/'+cid).get();if(!p.exists||p.data().role!=='student')return x.textContent='That account is not a student account.';if(G.links.some(l=>l.childUid===cid))return x.textContent='You already have a request for this child.';
  await G.db.doc('links/'+G.u.uid+'_'+cid).set({parentUid:G.u.uid,childUid:cid,parentName:G.prof.name,childName:p.data().name,childUsername:u,relation:rel,status:'pending',ts:firebase.firestore.FieldValue.serverTimestamp()});toast('Request sent. Your child must accept it.')}catch(e){x.textContent=gErr(e)}}
function gClick(e){const b=e.target.closest('[data-g]');if(!b)return;const a=b.dataset.g,id=b.dataset.id;
 if(a==='req')return gReq();
 if(a==='acc'||a==='dec')return G.db.doc('links/'+id).update({status:a==='acc'?'accepted':'declined'}).catch(x=>toast(gErr(x)));
 if(a==='unlink'){if(confirm('Remove this family link?'))G.db.doc('links/'+id).delete().catch(x=>toast(gErr(x)));return}
 if(a==='mode'){G.reg=+b.dataset.v;gDraw()}else if(a==='go')gAuth();
 else if(a==='out'){gStop();G.auth.signOut()}
 else if(a==='open'){G.cur=b.dataset.id;G.msgs=[];G.err='';document.querySelector('#grp .m-app').classList.add('in');gDraw();gSub();gLinks()}
 else if(a==='back')document.querySelector('#grp .m-app').classList.remove('in');
 else if(a==='send')gSend();
 else if(a==='del'&&confirm('Delete this message?'))G.db.doc(gPath()+'/'+b.dataset.id).delete().catch(x=>toast(gErr(x)))}
