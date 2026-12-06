'use strict';
/* EduParentAI Messenger. DEMO mode unless window.EP_API is set (see BACKEND_MESSENGER.md).
   No bot token or AI key ever lives here; live mode talks only to YOUR backend with cookie sessions. */
const API={base:window.EP_API||'',get live(){return!!this.base},
 async j(p,o={}){const r=await fetch(this.base+p,{credentials:'include',...o});if(!r.ok)throw new Error(r.status);return r.json()},
 send:t=>API.j('/api/messenger/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'text',text:t})}),
 upload(kind,blob,name,prog){return new Promise((ok,no)=>{const x=new XMLHttpRequest(),f=new FormData();f.append('file',blob,name);f.append('type',kind);x.open('POST',API.base+'/api/messenger/upload');x.withCredentials=true;x.upload.onprogress=e=>e.lengthComputable&&prog(e.loaded/e.total);x.onload=()=>x.status<300?ok(JSON.parse(x.responseText)):no(new Error(x.status));x.onerror=()=>no(new Error('network'));x.send(f)})}};
const M={chats:null,cur:'bot',sel:new Set(),menu:null,reply:null,edit:null,q:'',rp:true,rec:null,pend:null,conn:'demo',seen:new Set(),emo:false,fwd:null,set:false,draft:'',aud:{},last:''};
const EM=['👍','❤️','😂','🎉','🙏'],OKI=['image/jpeg','image/png','image/webp'],OKF=['application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const tm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),dd=t=>new Date(t).toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'});
const sz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB',uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const cc=()=>M.chats.find(c=>c.id===M.cur),$m=s=>document.querySelector('#msgr '+s);
function mSave(){if(!API.live)S.set('chat',M.chats.map(c=>({...c,msgs:c.msgs.filter(m=>m.t==='text')})))}
function mLoad(){if(M.chats)return;const mk=(id,name,o={})=>({id,name,pin:0,unread:0,online:0,msgs:[],...o}),now=Date.now();
 M.chats=API.live?[mk('bot','EduParentAI Bot',{bot:1,online:1,pin:1})]:S.get('chat',null)||[mk('bot','EduParentAI Bot (demo)',{bot:1,online:1,pin:1,unread:1,msgs:[{id:'w',from:'bot',t:'text',text:'Hi! This is a DEMO conversation. Nothing is sent to Telegram until the backend is connected.',ts:now-6e4}]}),mk('t','Ms. Karimova (demo)',{unread:2,msgs:[{id:'t1',from:'bot',t:'text',text:'Amir did great in fractions today.',ts:now-36e5}]}),mk('f','Family (demo)')];
 M.conn=API.live?'connecting':'demo';if(API.live)mLive()}
/* ---- real-time: SSE with polling fallback + duplicate prevention ---- */
function mLive(){const get=async()=>{try{const r=await API.j('/api/messenger/messages?after='+encodeURIComponent(M.last));r.messages.forEach(mRecv);mConn('online')}catch{mConn('offline')}};get();
 if(!window.EventSource)return setInterval(get,5000);const es=new EventSource(API.base+'/api/messenger/stream',{withCredentials:true});es.onopen=()=>{mConn('online');get()};es.onmessage=e=>{try{mRecv(JSON.parse(e.data))}catch{}};es.onerror=()=>mConn('reconnecting')}
function mConn(s){M.conn=s;const el=$m('.m-conn');if(el)el.textContent=mCT()}
const mCT=()=>({demo:'Demo mode · not connected to Telegram',connecting:'Connecting…',online:'Live · connected',reconnecting:'Reconnecting…',offline:'Offline. Retrying…'}[M.conn]);
function mRecv(m){if(M.seen.has(m.id))return;M.seen.add(m.id);M.last=m.id;const c=M.chats.find(x=>x.id==='bot');c.msgs.push({...m,from:'bot',ts:m.ts||Date.now()});if(M.cur!=='bot'||!M.open)c.unread++;mDraw()}
function mPush(c,m){M.seen.add(m.id);c.msgs.push(m);mSave();mDraw(1)}
/* ---- views ---- */
function chat(){return`<div id="msgr" class="m-app"></div>`}
function chatInit(){mLoad();const el=document.getElementById('msgr');if(!el)return;M.open=1;
 el.innerHTML=`<aside class="m-l"><div class="m-h"><b>${LG}Messenger</b><button class="btn alt sm" data-m="new" title="New chat">＋</button><button class="btn alt sm" data-m="set" title="Settings">⚙</button></div><div class="m-set" hidden></div><input id="m-s" placeholder="Search conversations"><div class="m-list"></div></aside><section class="m-c"><div class="m-hd"></div><div class="m-conn">${mCT()}</div><div class="m-ms"></div><button class="m-dn" data-m="down" hidden>↓</button><div class="m-cp"></div></section><aside class="m-r"></aside><div class="m-lb" hidden></div>`;
 el.onclick=mClick;el.oninput=mInput;el.onkeydown=mKey;el.onpaste=e=>{const f=[...e.clipboardData.files][0];if(f){e.preventDefault();mFile(f)}};
 el.ondragover=e=>{e.preventDefault();el.classList.add('drop')};el.ondragleave=()=>el.classList.remove('drop');el.ondrop=e=>{e.preventDefault();el.classList.remove('drop');if(e.dataTransfer.files[0])mFile(e.dataTransfer.files[0])};
 $m('.m-ms').onscroll=e=>{$m('.m-dn').hidden=e.target.scrollHeight-e.target.scrollTop-e.target.clientHeight<120};mDraw(1);mComp();mSkel()}
function mSkel(){const ms=$m('.m-ms');if(!ms||!API.live||M.conn!=='connecting')return;ms.innerHTML='<div class="m-sk"></div>'.repeat(4)}
function mDraw(down){if(!$m('.m-ms'))return;const q=($m('#m-s')||{}).value||'',c=cc();
 $m('.m-list').innerHTML=[...M.chats].filter(x=>x.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.pin-a.pin).map(x=>{const l=x.msgs[x.msgs.length-1];return`<div class="m-ch ${x.id===M.cur?'on':''}" data-m="open" data-id="${x.id}"><span class="m-av">${esc(x.name[0])}${x.online?'<i></i>':''}</span><div><b>${x.pin?'📌 ':''}${esc(x.name)}</b><div class="mut">${l?esc(l.t==='text'?l.text:'['+l.t+']').slice(0,34):'No messages'}</div></div><div class="m-mt">${l?tm(l.ts):''}${x.unread?`<span class="m-un">${x.unread}</span>`:''}</div></div>`}).join('')||'<p class="mut" style="padding:1rem">No conversations found.</p>';
 const L=M.q?c.msgs.filter(m=>m.t==='text'&&m.text.toLowerCase().includes(M.q.toLowerCase())):c.msgs;let day='';
 $m('.m-hd').innerHTML=M.sel.size?`<b>${M.sel.size} selected</b><span><button class="btn alt sm" data-m="selfwd">Forward</button> <button class="btn alt sm" data-m="seldel">Delete</button> <button class="btn alt sm" data-m="selx">Cancel</button></span>`:`<button class="btn alt sm m-bk" data-m="back">←</button><span class="m-av">${esc(c.name[0])}${c.online?'<i></i>':''}</span><div style="flex:1"><b>${esc(c.name)}</b><div class="mut">${c.online?'online':'offline'}</div></div><button class="btn alt sm" data-m="rp">${M.rp?'Hide':'Info'}</button>`;
 $m('.m-ms').innerHTML=L.length?L.map(m=>{const d=dd(m.ts),sep=d!==day?`<div class="m-day">${d}</div>`:'';day=d;return sep+mMsg(m,c)}).join(''):`<div class="m-empty">${M.q?'No messages match your search.':'No messages yet. Say hello 👋'}</div>`;
 const im=c.msgs.filter(m=>m.t==='image'),fl=c.msgs.filter(m=>m.t==='file');
 $m('.m-r').hidden=!M.rp;$m('.m-r').innerHTML=`<div class="m-pf"><span class="m-av big">${esc(c.name[0])}</span><h3>${esc(c.name)}</h3><div class="mut">${c.bot?'Bot · '+(API.live?'Telegram-linked':'demo'):'Contact (demo)'}</div></div><input id="m-q" placeholder="Search in conversation" value="${esc(M.q)}"><h4>Shared media (${im.length})</h4><div class="m-gal">${im.map(m=>`<img src="${m.url}" alt="" data-m="zoom" data-u="${m.url}">`).join('')||'<span class="mut">None yet</span>'}</div><h4>Files (${fl.length})</h4>${fl.map(m=>`<a href="${m.url}" download="${esc(m.name)}">📎 ${esc(m.name)}</a>`).join('<br>')||'<span class="mut">None yet</span>'}`;
 if(down){const ms=$m('.m-ms');ms.scrollTop=ms.scrollHeight}}
function mMsg(m,c){const me=m.from==='me',r=m.reply&&c.msgs.find(x=>x.id===m.reply);let b;
 if(m.t==='image')b=`<img class="m-img" src="${m.url}" alt="" data-m="zoom" data-u="${m.url}">`;
 else if(m.t==='voice')b=`<div class="m-vc"><button data-m="play" data-id="${m.id}">${M.aud[m.id]&&!M.aud[m.id].paused?'⏸':'▶'}</button><div class="m-wf ${M.aud[m.id]&&!M.aud[m.id].paused?'pl':''}">${(m.peaks||[]).map(p=>`<i style="height:${4+p*22}px"></i>`).join('')}</div><span>${mm(m.dur||0)}</span></div>`;
 else if(m.t==='file')b=`<a class="m-f" href="${m.url}" download="${esc(m.name)}">📎 <b>${esc(m.name)}</b><br><span class="mut">${esc(m.ext||'file')} · ${sz(m.size)}</span></a>`;
 else b=esc(m.text).replace(/\n/g,'<br>');
 const mn=M.menu===m.id?`<div class="m-mn">${EM.map(e=>`<button data-m="re" data-id="${m.id}" data-e="${e}">${e}</button>`).join('')}<br><button data-m="rep" data-id="${m.id}">Reply</button><button data-m="fw" data-id="${m.id}">Forward</button>${m.t==='text'?`<button data-m="cp" data-id="${m.id}">Copy</button>`:''}${me&&m.t==='text'?`<button data-m="ed" data-id="${m.id}">Edit</button>`:''}<button data-m="sl" data-id="${m.id}">Select</button><button data-m="del" data-id="${m.id}">Delete</button></div>`:'';
 return`<div class="m-row ${me?'me':''} ${M.sel.has(m.id)?'sel':''}">${M.sel.size?`<input type="checkbox" class="m-ck" data-m="sl" data-id="${m.id}" ${M.sel.has(m.id)?'checked':''}>`:''}<div class="m-b" data-m="bub" data-id="${m.id}">${m.fwd?'<div class="mut">↪ Forwarded</div>':''}${r?`<div class="m-q">${esc(r.t==='text'?r.text:'['+r.t+']').slice(0,60)}</div>`:''}${b}${m.prog!=null&&m.prog<1?`<div class="bar"><i style="width:${m.prog*100}%"></i></div>`:''}<div class="m-meta">${m.ed?'edited · ':''}${tm(m.ts)} ${me?({sending:'🕓',sent:'✓',read:'<span style="color:#6ea0ff">✓✓</span>',fail:'⚠ failed'}[m.st]||''):''}</div>${(m.re||[]).length?`<div class="m-re">${m.re.join(' ')}</div>`:''}${mn}</div></div>`}
function mComp(){const el=$m('.m-cp');if(!el)return;const R=M.rec;
 if(R&&R.st==='rec')el.innerHTML=`<span class="m-dot"></span> Recording <b id="m-tm">0:00</b><span style="flex:1"></span><button class="btn alt sm" data-m="rx">✕ Cancel</button><button class="btn sm" data-m="rs">■ Stop</button>`;
 else if(R)el.innerHTML=`<audio controls src="${R.url}"></audio><span class="mut">${mm(R.dur)}</span><button class="btn alt sm" data-m="rx">🗑 Discard</button><button class="btn sm" data-m="rsend">Send</button>`;
 else el.innerHTML=`${M.reply||M.edit?`<div class="m-rb">${M.edit?'Editing message':'Replying to a message'} <button data-m="rbx">✕</button></div>`:''}${M.emo?`<div class="m-em">${['😀','😂','😍','👍','🎉','📚','✏️','⭐','🙏','❤️','🔥','💡'].map(e=>`<button data-m="emo" data-e="${e}">${e}</button>`).join('')}</div>`:''}<div class="m-in"><button class="btn alt sm" data-m="att" title="Attach file or image">📎</button><button class="btn alt sm" data-m="emt">😊</button><textarea id="m-in" rows="1" placeholder="Message (Enter to send, Shift+Enter for a new line)">${esc(M.draft)}</textarea><button class="btn alt sm" data-m="mic" title="Record voice">🎤</button><button class="btn sm" data-m="send">➤</button></div><input type="file" id="m-fi" hidden accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt">`;}
/* ---- events ---- */
function mInput(e){if(e.target.id==='m-in'){M.draft=e.target.value;e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,120)+'px'}else if(e.target.id==='m-s')mDraw();else if(e.target.id==='m-q'){M.q=e.target.value;mDraw();$m('#m-q').focus()}}
function mKey(e){if(e.target.id==='m-in'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();mSend()}}
function mClick(e){if(e.target.id==='m-fi')return;const b=e.target.closest('[data-m]'),c=cc();
 if(!b){if(M.menu){M.menu=null;mDraw()}return}const a=b.dataset.m,id=b.dataset.id,m=c.msgs.find(x=>x.id===id);
 if(a==='bub'){if(M.sel.size){M.sel.has(id)?M.sel.delete(id):M.sel.add(id)}else M.menu=M.menu===id?null:id;return mDraw()}
 if(a==='open'){M.cur=id;cc().unread=0;M.q='';M.sel.clear();document.getElementById('msgr').classList.add('in');mSave();mDraw(1)}
 else if(a==='back')document.getElementById('msgr').classList.remove('in');
 else if(a==='rp'){M.rp=!M.rp;mDraw()}
 else if(a==='send')mSend();
 else if(a==='att')$m('#m-fi').click();
 else if(a==='emt'){M.emo=!M.emo;mComp()}
 else if(a==='emo'){M.draft+=b.dataset.e;mComp()}
 else if(a==='rbx'){M.reply=M.edit=null;M.draft='';mComp()}
 else if(a==='rep'){M.reply=id;M.menu=null;mDraw();mComp();$m('#m-in').focus()}
 else if(a==='ed'){M.edit=id;M.draft=m.text;M.menu=null;mDraw();mComp()}
 else if(a==='cp'){navigator.clipboard?.writeText(m.text).then(()=>toast('Copied'),()=>toast('Copy failed'));M.menu=null;mDraw()}
 else if(a==='re'){m.re=m.re||[];const i=m.re.indexOf(b.dataset.e);i<0?m.re.push(b.dataset.e):m.re.splice(i,1);M.menu=null;mSave();mDraw()}
 else if(a==='del'){mDel([id])}
 else if(a==='sl'){M.sel.has(id)?M.sel.delete(id):M.sel.add(id);M.menu=null;mDraw()}
 else if(a==='selx'){M.sel.clear();mDraw()}
 else if(a==='seldel')mDel([...M.sel]);
 else if(a==='fw'||a==='selfwd'){M.fwd=a==='fw'?[id]:[...M.sel];M.menu=null;mFwd()}
 else if(a==='fto'){const t=M.chats.find(x=>x.id===id);M.fwd.forEach(i=>{const s=c.msgs.find(x=>x.id===i);if(s)t.msgs.push({...s,id:uid(),from:'me',fwd:1,ts:Date.now(),st:'sent',reply:null,re:[]})});M.fwd=null;M.sel.clear();mSave();toast('Forwarded to '+t.name+(API.live?' (local copy only)':''));$m('.m-lb').hidden=true;mDraw()}
 else if(a==='zoom'){const l=$m('.m-lb');l.hidden=false;l.innerHTML=`<img src="${b.dataset.u}" alt=""><button class="btn" data-m="lbx">Close</button>`}
 else if(a==='lbx'||a==='lbbg')$m('.m-lb').hidden=true;
 else if(a==='play')mPlay(m);
 else if(a==='down'){const ms=$m('.m-ms');ms.scrollTo({top:ms.scrollHeight,behavior:'smooth'})}
 else if(a==='mic')mRec();else if(a==='rs')M.rec.mr.stop();else if(a==='rx')mRecX();else if(a==='rsend')mVoice();
 else if(a==='new'){const n=prompt('New chat name');if(n&&n.trim()){M.chats.push({id:uid(),name:n.trim().slice(0,40),pin:0,unread:0,online:0,msgs:[]});mSave();mDraw()}}
 else if(a==='set'){const s=$m('.m-set');s.hidden=!s.hidden;s.innerHTML=`<p class="mut">${mCT()}</p><p class="mut">Set <code>window.EP_API</code> to your backend URL to enable live mode.</p>${API.live?'':'<button class="btn alt sm" data-m="clr">Clear demo chats</button>'}`}
 else if(a==='clr'){localStorage.removeItem('ep_chat');M.chats=null;mLoad();M.cur='bot';chatInit()}
 else if(a==='pimg'){const p=M.pend;M.pend=null;$m('.m-lb').hidden=true;mMedia('image',p.file,p.file.name,{url:p.url})}
 else if(a==='pcx'){URL.revokeObjectURL(M.pend.url);M.pend=null;$m('.m-lb').hidden=true}}
function mFwd(){const l=$m('.m-lb');l.hidden=false;l.innerHTML=`<div class="m-fw card"><h3>Forward to…</h3>${M.chats.map(x=>`<button class="opt" data-m="fto" data-id="${x.id}">${esc(x.name)}</button>`).join('')}<button class="btn alt sm" data-m="lbx">Cancel</button></div>`}
function mDel(ids){const c=cc();c.msgs=c.msgs.filter(m=>!ids.includes(m.id));M.sel.clear();M.menu=null;if(API.live)ids.forEach(i=>API.j('/api/messenger/messages/'+i,{method:'DELETE'}).catch(()=>toast('Delete may not have synced')));mSave();mDraw()}
/* ---- sending ---- */
function mSend(){const t=M.draft.trim(),c=cc();if(!t)return toast('Type a message first.');if(t.length>4000)return toast('Message is too long (4000 max).');
 if(M.edit){const m=c.msgs.find(x=>x.id===M.edit);m.text=t;m.ed=1;if(API.live)API.j('/api/messenger/messages/'+m.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:t})}).catch(()=>toast('Edit may not have synced'));M.edit=null}
 else{const m={id:uid(),from:'me',t:'text',text:t,ts:Date.now(),st:'sending',reply:M.reply};mPush(c,m);
  if(API.live)API.send(t).then(r=>{m.st='sent';if(r&&r.id){M.seen.add(r.id);m.id=r.id}mDraw()}).catch(()=>{m.st='fail';mDraw();toast('Could not send. Check your connection.')});
  else{setTimeout(()=>{m.st='sent';mDraw()},300);if(c.bot)setTimeout(()=>{m.st='read';mPush(c,{id:uid(),from:'bot',t:'text',text:/report/i.test(t)?'(Demo bot) Your weekly report is on the Weekly report page.':'(Demo bot) Got it! A real bot reply appears here once the backend is connected.',ts:Date.now()})},1200)}}
 M.reply=null;M.draft='';M.emo=false;mComp();mDraw(1)}
function mFile(f){if(M.rec)return toast('Finish the voice message first.');
 if(OKI.includes(f.type)){if(f.size>5242880)return toast('Images must be under 5 MB.');M.pend={file:f,url:URL.createObjectURL(f)};const l=$m('.m-lb');l.hidden=false;l.innerHTML=`<div class="m-fw card"><img src="${M.pend.url}" alt="" style="max-width:100%;max-height:50vh;border-radius:10px"><p class="mut">${esc(f.name)} · ${sz(f.size)}</p><button class="btn" data-m="pimg">Send</button> <button class="btn alt" data-m="pcx">Cancel</button></div>`}
 else if(OKF.includes(f.type)){if(f.size>10485760)return toast('Files must be under 10 MB.');mMedia('file',f,f.name,{url:URL.createObjectURL(f),name:f.name,size:f.size,ext:(f.name.split('.').pop()||'').toUpperCase()})}
 else toast('Unsupported type. Use JPG, PNG, WEBP, PDF, DOC, DOCX or TXT.')}
document.addEventListener('change',e=>{if(e.target.id==='m-fi'&&e.target.files[0]){mFile(e.target.files[0]);e.target.value=''}});
function mMedia(kind,blob,name,x){const c=cc(),m={id:uid(),from:'me',t:kind,ts:Date.now(),st:'sending',prog:0,...x};mPush(c,m);
 const done=r=>{m.prog=1;m.st='sent';if(r&&r.id){M.seen.add(r.id);m.id=r.id}if(r&&r.url)m.url=r.url;mDraw()};
 if(API.live)API.upload(kind,blob,name,p=>{m.prog=p;mDraw()}).then(done).catch(()=>{m.st='fail';m.prog=1;mDraw();toast('Upload failed.')});
 else{let p=0;const iv=setInterval(()=>{p+=.2;m.prog=Math.min(p,1);if(p>=1){clearInterval(iv);done()}else mDraw()},160)}}
/* ---- voice (mic permission requested only when recording starts) ---- */
async function mRec(){if(!navigator.mediaDevices||!window.MediaRecorder)return toast('Voice recording is not supported in this browser.');
 try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),mr=new MediaRecorder(s),R={st:'rec',mr,s,ch:[],t0:Date.now()};M.rec=R;mr.ondataavailable=e=>R.ch.push(e.data);
  mr.onstop=()=>{clearInterval(R.iv);s.getTracks().forEach(t=>t.stop());if(M.rec!==R)return;const blob=new Blob(R.ch,{type:mr.mimeType||'audio/webm'});R.blob=blob;R.url=URL.createObjectURL(blob);R.dur=(Date.now()-R.t0)/1000;R.st='prev';mComp()};
  mr.start();R.iv=setInterval(()=>{const t=(Date.now()-R.t0)/1000;if($m('#m-tm'))$m('#m-tm').textContent=mm(t);if(t>=300)mr.stop()},250);mComp()}
 catch{toast('Microphone access was denied or is unavailable.')}}
function mRecX(){const R=M.rec;if(!R)return;if(R.st==='rec'){R.mr.onstop=()=>R.s.getTracks().forEach(t=>t.stop());R.mr.stop();clearInterval(R.iv)}M.rec=null;mComp()}
async function mPeaks(blob){try{const ac=new(window.AudioContext||window.webkitAudioContext)(),b=await ac.decodeAudioData(await blob.arrayBuffer()),d=b.getChannelData(0),n=32,w=Math.floor(d.length/n),p=[];for(let i=0;i<n;i++){let mx=0;for(let j=0;j<w;j+=50)mx=Math.max(mx,Math.abs(d[i*w+j]||0));p.push(mx)}const top=Math.max(...p,.01);ac.close();return p.map(x=>x/top)}catch{return Array.from({length:32},(_,i)=>.3+.5*Math.abs(Math.sin(i*1.7)))}}
async function mVoice(){const R=M.rec;M.rec=null;mComp();const peaks=await mPeaks(R.blob);mMedia('voice',R.blob,'voice.webm',{url:R.url,dur:R.dur,peaks})}
function mPlay(m){let a=M.aud[m.id];if(!a){a=M.aud[m.id]=new Audio(m.url);a.onended=a.onpause=mDraw;a.onerror=()=>toast('Could not play this voice message.')}
 Object.values(M.aud).forEach(x=>{if(x!==a)x.pause()});a.paused?a.play().then(mDraw).catch(()=>toast('Playback blocked.')):a.pause()}
