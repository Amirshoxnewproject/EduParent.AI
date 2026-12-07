'use strict';
/* Daily Progress Chat. Data is stored per child inside kid().dpc (localStorage demo).
   Backend-ready: replace save() with API calls (see BACKEND_MESSENGER.md). No API keys here. */
const DPC_AI={endpoint:null, // set to YOUR backend proxy URL for a real AI; it must return {items:[{subject,detail}],feedback}
 async analyze(text){if(this.endpoint){try{const r=await fetch(this.endpoint,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});if(r.ok){const j=await r.json();if(Array.isArray(j.items))return{...j,demo:false}}}catch{}toast('AI service unreachable. Using the demo engine.')}return dpcDemo(text)}};
const SUB=[['Mathematics',/\b(math|maths|mathematics|fractions?|decimals?|algebra|geometry|equations?|multiplication|division|arithmetic)\b/i],['English',/\b(english|vocabulary|grammar|spelling|essay|reading)\b/i],['Science',/\b(science|physics|chemistry|biology|photosynthesis|atoms?|planets?|experiments?)\b/i],['History',/\bhistory\b/i],['Geography',/\bgeography\b/i],['Art',/\b(art|drawing|painting)\b/i],['Computer Science',/\b(coding|programming|computer)\b/i]];
/* Demo engine: simple keyword rules. It only reports what the student wrote. NOT real AI. */
function dpcDemo(t){const items=[],seen=new Set(),subj='(math|maths|mathematics|english|science|history|geography)';
 t.split(/[,;.!\n]+|\band\b|\bthen\b|\balso\b/i).map(s=>s.trim()).filter(s=>s.length>2).forEach(c=>{const s=SUB.find(x=>x[1].test(c));if(!s)return;
  let d=c.replace(/^(today\s+)?(i\s+)?(also\s+|then\s+)?(have\s+|just\s+)?(learned|learnt|studied|completed|finished|did|practiced|practised|read|wrote|worked on|reviewed|solved)\s+/i,'').replace(/\b(my|the)\s+/ig,'');
  if(/homework/i.test(c))d=/\b(completed|finished|did|done)\b/i.test(c)?'Homework completed':'Homework';
  else d=d.replace(new RegExp('\\b(in|of|for|about)\\s+'+subj+'\\b','ig'),'').replace(new RegExp('\\b'+subj+'\\b\\s*(class|lesson)?','ig'),'');
  d=d.replace(/\s{2,}/g,' ').trim()||'Studied';d=d[0].toUpperCase()+d.slice(1);const key=s[0]+d.toLowerCase();if(!seen.has(key)){seen.add(key);items.push({subject:s[0],detail:d})}});
 return{items,feedback:'Excellent work! Every small step matters.',demo:true}}
const ld=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DD=()=>{const k=kid();return k.dpc||(k.dpc={img:'',on:0,msgs:[],reports:[],paid:{}})};
const P={emo:0,att:null,hist:0,typing:0,draft:'',chg:0},wait=ms=>new Promise(r=>setTimeout(r,ms)),OKP=['image/jpeg','image/png','image/webp'];
const pct=()=>Math.min(100,Object.keys(DD().paid).length);
function dpc(){return'<div id="dpc"></div>'}
function dpcInit(){const el=document.getElementById('dpc');if(!el)return;el.onclick=dpcClick;el.oninput=e=>{if(e.target.id==='d-in')P.draft=e.target.value};
 el.onkeydown=e=>{if(e.target.id==='d-in'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();dpcSend()}};
 el.ondragover=e=>{if(e.target.closest('.d-drop'))e.preventDefault()};el.ondrop=e=>{if(e.target.closest('.d-drop')){e.preventDefault();dpcImg(e.dataTransfer.files[0])}};dpcDraw(1)}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='d-fi')dpcImg(t.files[0]);else if(t.id==='d-ai')dpcAtt(t.files[0]);if(t.id==='d-fi'||t.id==='d-ai')t.value=''});
async function dpcImg(f){const el=document.getElementById('d-e');if(!f)return;if(!OKP.includes(f.type))return el&&(el.textContent='Please choose a JPG, PNG or WEBP image.');if(f.size>5242880)return el&&(el.textContent='Image must be under 5 MB.');
 const u=await img(f);if(!u)return el&&(el.textContent='Could not read that image. Try another one.');DD().img=u;save();dpcDraw()}
async function dpcAtt(f){if(!f)return;if(!OKP.includes(f.type))return toast('Use a JPG, PNG or WEBP picture.');if(f.size>5242880)return toast('Picture must be under 5 MB.');P.att=await img(f);dpcDraw()}
function dpcDraw(down){const el=document.getElementById('dpc');if(!el)return;const d=DD(),k=kid();
 if(!d.on||P.chg){el.innerHTML=`<div class="d-setup card"><div class="d-wel">${d.on?'Change your inspiration':'Welcome to your Daily Progress Journey! 🚀'}</div><p>Upload a picture of the person who inspires you. Every day, take one step closer to your dream.</p><label class="d-drop">${d.img?`<img src="${d.img}" alt="Your inspiration">`:'<span>📷 Click or drag a picture here<br><small>JPG, PNG or WEBP, up to 5 MB</small></span>'}<input type="file" id="d-fi" hidden accept=".jpg,.jpeg,.png,.webp"></label><div class="err" id="d-e"></div>${d.img?'<p class="mut">Click the picture to change it.</p>':''}<button class="btn" data-d="start" ${d.img?'':'disabled'}>${d.on?'Save image':'Start My Journey'}</button> ${d.on?'<button class="btn alt" data-d="cancel">Cancel</button>':''}</div>`;return}
 const paid=!!d.paid[ld()];
 el.innerHTML=`<div class="d-app"><div class="d-hd">${LG}<div><b>Daily Progress Chat</b><div class="mut">Every day, 1% closer to your future.</div></div><span class="tag">Lv ${lvl(k)}</span><span class="tag">${k.xp} XP</span><span class="tag">🔥 ${k.streak}</span><button class="btn sm" data-d="hist">📅 ${P.hist?'Chat':'History'}</button><button class="btn sm" data-d="chg">🖼 Inspiration</button></div><div class="d-today">${paid?'✅ Today’s report is done. +30 XP earned.':'📝 Share today’s learning to earn 30 XP. Missing a day never costs you anything.'}</div>
 <div class="d-ms">${P.hist?dpcHist(d):dpcMsgs(d)}</div>${P.hist?'':`<div class="m-cp">${P.att?`<div class="m-rb">Picture attached <img src="${P.att}" alt="" style="height:36px;border-radius:6px;vertical-align:middle"> <button data-d="rmatt">✕</button></div>`:''}${P.emo?`<div class="m-em">${['😀','📚','✏️','⭐','🎉','💡','🔥','🙏'].map(e=>`<button data-d="emo" data-e="${e}">${e}</button>`).join('')}</div>`:''}<div class="m-in"><button class="btn alt sm" data-d="emt" title="Emoji">😊</button><label class="btn alt sm" title="Attach picture">🖼<input type="file" id="d-ai" hidden accept=".jpg,.jpeg,.png,.webp"></label><textarea id="d-in" rows="1" placeholder="What did you learn today? (Enter to send)">${esc(P.draft)}</textarea><button class="btn sm" data-d="send">➤</button></div></div>`}</div>`;
 if(down){const m=el.querySelector('.d-ms');m.scrollTop=m.scrollHeight}}
function dpcMsgs(d){if(!d.msgs.length)return'<div class="m-empty">No messages yet. Tell me what you learned today!</div>';let day='';
 return d.msgs.map(m=>{const s=new Date(m.ts).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}),sep=s!==day?`<div class="m-day">${s}</div>`:'';day=s;return sep+dpcMsg(m,d)}).join('')+(P.typing?'<div class="m-row"><div class="m-b d-typing"><i></i><i></i><i></i></div></div>':'')}
function dpcMsg(m,d){const me=m.from==='me';let b;
 if(m.t==='report')b=`<div class="d-rep"><h4>📚 Today’s Learning Report</h4><p>Today, ${esc(m.date)}, you learned:</p><ul>${m.items.map(i=>`<li><b>${esc(i.subject)}</b> — ${esc(i.detail)}</li>`).join('')}</ul><p>${esc(m.feedback)}</p></div>${m.xp?`<div class="d-xp"><b>+${m.xp} XP 🎉</b>Congratulations! You earned ${m.xp} XP for completing today’s learning report.</div>`:'<div class="d-xp off">Today’s XP was already earned. Your update is saved too!</div>'}${m.xp?`<div class="d-mot"><img src="${d.img}" alt="Your inspiration"><div class="bar"><i style="width:${m.pct}%"></i></div><div class="mut">Journey progress: ${m.pct}% (1% for every daily report)</div><b>You're now 1% closer to becoming the person in this picture.</b></div>`:`<div class="d-mot"><img src="${d.img}" alt="Your inspiration"><div class="mut">Today’s 1% is already counted. See you tomorrow!</div></div>`}${m.demo?'<div class="mut">Demo response engine · rule-based, not real AI</div>':''}`;
 else b=(m.url?`<img class="m-img" src="${m.url}" alt="">`:'')+esc(m.text||'').replace(/\n/g,'<br>');
 return`<div class="m-row ${me?'me':''}"><div class="m-b d-b ${m.t==='report'?'wide':''}">${b}<div class="m-meta">${tm(m.ts)}</div></div></div>`}
function dpcHist(d){const r=[...d.reports].reverse();return`<h3>Progress history</h3><p class="mut">${Object.keys(d.paid).length} rewarded days · ${pct()}% of the journey</p>`+(r.length?r.map(x=>`<div class="card" style="margin:.4rem 0"><b>${esc(x.label)}</b> <span class="tag">${x.xp?'+'+x.xp+' XP':'no XP (repeat)'}</span><div class="mut">${x.items.map(i=>esc(i.subject+' — '+i.detail)).join(' · ')}</div></div>`).join(''):'<p class="mut">No reports yet. Send your first daily update!</p>')}
async function dpcSend(){if(P.typing)return;const t=P.draft.trim(),a=P.att,d=DD(),k=kid();if(!t&&!a)return toast('Write what you learned today first.');if(t.length>2000)return toast('Message is too long (2000 max).');
 d.msgs.push({id:uid(),from:'me',t:a?'image':'text',text:t,url:a||'',ts:Date.now()});P.draft='';P.att=null;P.emo=0;P.typing=1;save();dpcDraw(1);await wait(900);
 let reply;if(!t)reply={id:uid(),from:'bot',t:'text',text:'Nice picture! Add a short message about what you learned so it counts for today’s report.',ts:Date.now()};
 else{const r=await DPC_AI.analyze(t);
  if(!r.items.length)reply={id:uid(),from:'bot',t:'text',text:'I couldn’t find a specific learning activity. Try something like “I learned fractions in math and read 10 pages of my English book.”',ts:Date.now()};
  else{const key=ld(),first=!d.paid[key],date=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric'});
   if(first){d.paid[key]=1;addXp(30);streak(k);k.journal.push({date:today(),subject:r.items[0].subject,text:r.items.map(i=>i.subject+' — '+i.detail).join('; ').slice(0,200)});confetti()}
   d.reports.push({label:date,items:r.items,xp:first?30:0,ts:Date.now()});reply={id:uid(),from:'bot',t:'report',date,items:r.items,feedback:r.feedback||'Excellent work! Every small step matters.',xp:first?30:0,pct:pct(),demo:r.demo,ts:Date.now()}}}
 d.msgs.push(reply);P.typing=0;save();dpcDraw(1)}
function dpcClick(e){const b=e.target.closest('[data-d]');if(!b)return;const a=b.dataset.d,d=DD();
 if(a==='start'){if(!d.img)return;d.on=1;P.chg=0;if(!d.msgs.length)d.msgs.push({id:uid(),from:'bot',t:'text',text:'Welcome to your Daily Progress Journey! 🚀 Tell me what you learned today and I’ll turn it into your daily report.',ts:Date.now()});save();dpcDraw(1)}
 else if(a==='chg'){P.chg=1;dpcDraw()}else if(a==='cancel'){P.chg=0;dpcDraw(1)}
 else if(a==='hist'){P.hist=!P.hist;dpcDraw(1)}else if(a==='emt'){P.emo=!P.emo;dpcDraw()}
 else if(a==='emo'){P.draft+=b.dataset.e;dpcDraw();document.getElementById('d-in').focus()}
 else if(a==='rmatt'){P.att=null;dpcDraw()}else if(a==='send')dpcSend()}
