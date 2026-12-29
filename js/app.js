'use strict';
/* Expense Tracker — Vercel version with central online database (Neon Postgres
   via /api serverless functions). All users' data is central; admin sees everyone.
   Only theme/language prefs stay in localStorage. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const CATS=[[1,'বাজার ও নিত্যপণ্য','Groceries & Market','expense','#10b981'],[2,'বাসা ভাড়া','House Rent','expense','#3b82f6'],[3,'বিদ্যুৎ, গ্যাস ও ওয়াইফাই','Utility Bills','expense','#f59e0b'],[4,'যাতায়াত ও রিকশা/বাস','Transport & Commute','expense','#06b6d4'],[5,'চিকিৎসা ও ওষুধ','Healthcare & Medicine','expense','#ef4444'],[6,'শিক্ষা ও টিউশন ফি','Education & Tuition','expense','#8b5cf6'],[7,'খাবার ও রেস্তোরাঁ','Dining & Snacks','expense','#f97316'],[8,'মোবাইল রিচার্জ ও ডেটা','Mobile Recharge','expense','#14b8a6'],[9,'কেনাকাটা ও পোশাক','Shopping & Clothing','expense','#ec4899'],[10,'পরিবার সাহায্য ও দান-খয়রাত','Family Support & Charity','expense','#a855f7'],[11,'ঋণ বা কিস্তি পরিশোধ','Loan & EMI Payment','expense','#64748b'],[12,'বিনোদন ও ঘোরাঘুরি','Entertainment & Trips','expense','#d946ef'],[13,'অন্যান্য জরুরি খরচ','Miscellaneous Expenses','expense','#6b7280'],[14,'মাসিক বেতন','Monthly Salary','income','#10b981'],[15,'ফ্রিল্যান্সিং ও রিমোট কাজ','Freelance & Remote','income','#38bdf8'],[16,'ব্যবসা ও বিক্রয় মুনাফা','Business & Trading','income','#a855f7'],[17,'টিউশনি সম্মানী','Private Tuition','income','#f59e0b'],[18,'সঞ্চয়পত্র ও বিনিয়োগ লভ্যাংশ','Investment & Sanchayapatra','income','#06b6d4'],[19,'বোনাস ও উৎসব উপহার','Bonus & Gifts','income','#ec4899'],[20,'অন্যান্য আয়','Other Income','income','#84cc16']]
 .map(([id,bn,en,type,color])=>({id,bn,en,type,color}));
const PAY=[['bkash','বিকাশ','bKash'],['nagad','নগদ','Nagad'],['rocket','রকেট','Rocket'],['bank','ব্যাংক','Bank'],['cash','ক্যাশ','Cash'],['card','কার্ড','Card'],['upay','উপায়','Upay'],['other','অন্যান্য','Other']];
let db={txs:[],budgets:{},cats:CATS};
let currentUser=null, adminData=null;
async function api(path,opts){const r=await fetch(path,{headers:{'Content-Type':'application/json'},credentials:'same-origin',...opts});
 const j=await r.json().catch(()=>({})); if(!r.ok)throw Object.assign(new Error(j.error||'error'),{status:r.status,data:j}); return j;}
const apiPost=(path,data)=>api(path,{method:'POST',body:JSON.stringify(data)});
async function loadData(){const d=await api('/api/data');currentUser=d.user;db={txs:d.txs,cats:d.cats.length?d.cats:CATS,budgets:d.budgets};
 if(isAdmin())adminData=await api('/api/admin');}
async function refresh(){await loadData();render();}
let lang=localStorage.getItem('etLang')||'bn', theme=localStorage.getItem('etTheme')||'dark';
let page='dashboard', authMode='login', flash='';
const t=(bn,en)=>lang==='en'?en:bn;
const cat=id=>db.cats.find(c=>c.id==id)||{bn:'—',en:'—',color:'#64748b'};
const catName=c=>lang==='en'?c.en:c.bn;
const payName=p=>{const x=PAY.find(a=>a[0]===p);return x?(lang==='en'?x[2]:x[1]):p;};
const money=n=>'৳'+Number(n||0).toLocaleString(lang==='en'?'en-US':'bn-BD',{maximumFractionDigits:2});
function me(){return currentUser;}
const isAdmin=()=>{const u=me();return u&&u.role==='admin';};
function applyTheme(){document.body.classList.toggle('theme-light',theme==='light');document.documentElement.lang=lang;}
function monthKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function myTxs(){return [...db.txs].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);}
function monthStats(){const mk=monthKey(),txs=myTxs().filter(x=>x.date.startsWith(mk));
 const inc=txs.filter(x=>x.type==='income').reduce((s,x)=>s+ +x.amount,0);
 const exp=txs.filter(x=>x.type==='expense').reduce((s,x)=>s+ +x.amount,0);
 const budget=+((db.budgets[me().id]||{})[mk]||0);
 return{inc,exp,bal:inc-exp,budget,pct:budget?Math.round(exp/budget*100):0,txs};}
/* robot */
const tips=['প্রতিদিনের ছোট খরচ লিখে রাখুন — মাস শেষে বড় ছবিটা পরিষ্কার হবে।','বাজেটের ৮০% ছাড়ালেই আমি সতর্ক করে দেবো।','বাজার করার আগে তালিকা বানান, অপ্রয়োজনীয় খরচ কমবে।','আয়ের অন্তত ১০% সঞ্চয়ে রাখার চেষ্টা করুন।','রিপোর্ট পেজে দেখুন কোন খাতে সবচেয়ে বেশি টাকা যাচ্ছে।','বিকাশ/নগদ খরচও এন্ট্রি দিন — ক্যাশের হিসাবের মতোই জরুরি।'];
let tipIdx=0;
function robotSay(msg,state){const b=$('#robotBubble'),r=$('#robot');if(!b)return;b.textContent=msg;b.classList.add('show');
 r.className='robot '+(state||'idle');$('#robotFace').textContent={idle:'• •',happy:'^ ^',warning:'> <',danger:'! !'}[state||'idle'];
 clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('show'),5200);}
function robotBudget(){if(!me()||isAdmin())return;const s=monthStats();
 if(s.budget&&s.pct>=100)robotSay(t('🚨 বাজেট ছাড়িয়ে গেছে! খরচ কমান।','🚨 Over budget! Cut spending.'),'danger');
 else if(s.budget&&s.pct>=80)robotSay(t('⚠️ সাবধান! বাজেটের ৮০% এর বেশি খরচ হয়ে গেছে।','⚠️ Careful! Over 80% of budget spent.'),'warning');}
$('#robot').addEventListener('click',()=>robotSay(tips[tipIdx++%tips.length],'happy'));
/* views */
function eyeField(id,label,ph){return `<label class="lbl">${label}</label><div class="pw-wrap">
 <input class="input" type="password" id="${id}" placeholder="${ph}" required autocomplete="current-password">
 <button type="button" class="eye-btn" aria-label="${t('পাসওয়ার্ড দেখান','Show password')}" onclick="toggleEye('${id}',this)">👁️</button></div>`;}
window.toggleEye=(id,btn)=>{const i=document.getElementById(id);const show=i.type==='password';
 i.type=show?'text':'password';btn.textContent=show?'🙈':'👁️';
 btn.setAttribute('aria-label',show?t('পাসওয়ার্ড লুকান','Hide password'):t('পাসওয়ার্ড দেখান','Show password'));};
function topToggles(){return `<button class="btn-pill btn-sm" onclick="setLang()">${lang==='en'?'বাংলা':'English'}</button>
 <button class="btn-pill btn-sm" onclick="setTheme()">${theme==='light'?'🌙':'☀️'}</button>`;}
window.setLang=()=>{lang=lang==='en'?'bn':'en';localStorage.setItem('etLang',lang);render();};
window.setTheme=()=>{theme=theme==='light'?'dark':'light';localStorage.setItem('etTheme',theme);render();};
function authView(){return `<div class="auth-wrap"><div class="auth-card">
 <div style="display:flex;justify-content:space-between;align-items:start"><h1>Expense<br>Tracker</h1><div style="display:flex;gap:8px">${topToggles()}</div></div>
 <p style="color:var(--muted)">${t('ব্যক্তিগত আয়-ব্যয় ব্যবস্থাপনা','Personal income & expense management')} · Team Omega</p>
 ${flash?`<div class="alert alert-danger">${esc(flash)}</div>`:''}
 <div class="seg"><button class="${authMode==='login'?'on':''}" onclick="authMode='login';render()">${t('লগইন','Login')}</button>
 <button class="${authMode==='register'?'on':''}" onclick="authMode='register';render()">${t('রেজিস্ট্রেশন','Register')}</button></div>
 <form onsubmit="return doAuth(event)">
 ${authMode==='register'?`<label class="lbl">${t('নাম','Name')}</label><input class="input" id="aName" required>`:''}
 <label class="lbl">${t('ইমেইল / ইউজারনেম','Email / Username')}</label><input class="input" id="aEmail" required>
 ${eyeField('aPass',t('পাসওয়ার্ড','Password'),'••••••••')}
 <button class="btn-pill btn-primary" style="width:100%;justify-content:center;margin-top:20px">${authMode==='login'?t('লগইন করুন','Login'):t('অ্যাকাউন্ট তৈরি করুন','Create account')}</button>
 </form></div></div>`;}
window.doAuth=async e=>{e.preventDefault();flash='';
 const email=$('#aEmail').value.trim().toLowerCase(),password=$('#aPass').value;
 try{
  if(authMode==='register'){const r=await apiPost('/api/auth',{action:'register',name:$('#aName').value.trim(),email,password});
   currentUser=r.user;await loadData();page='dashboard';
   setTimeout(()=>robotSay(t('স্বাগতম! প্রথম এন্ট্রি যোগ করুন।','Welcome! Add your first entry.'),'happy'),300);
  }else{const r=await apiPost('/api/auth',{action:'login',email,password});
   currentUser=r.user;await loadData();page=currentUser.role==='admin'?'admin':'dashboard';
   setTimeout(()=>{robotSay(t('আবার স্বাগতম, ','Welcome back, ')+currentUser.name+'!','happy');setTimeout(robotBudget,1500);},300);}
 }catch(err){flash=authMode==='register'
   ?(err.data&&err.data.error==='exists'?t('এই ইমেইলে অ্যাকাউন্ট আছে।','Account already exists.'):t('সঠিক তথ্য দিন (পাসওয়ার্ড কমপক্ষে ৬ অক্ষর)।','Enter valid info (password min 6 chars).'))
   :t('ইমেইল বা পাসওয়ার্ড ভুল।','Wrong email or password.');}
 render();return false;};
window.logout=async()=>{try{await apiPost('/api/auth',{action:'logout'});}catch(e){} currentUser=null;adminData=null;db={txs:[],budgets:{},cats:CATS};page='dashboard';render();};
window.go=async p=>{page=p;if(p==='admin'&&isAdmin()){try{adminData=await api('/api/admin');}catch(e){}}render();};
function shell(inner){const u=me();
 const nav=[['dashboard','🏠 '+t('ড্যাশবোর্ড','Dashboard')],['transactions','🧾 '+t('লেনদেন','Transactions')],['reports','📊 '+t('রিপোর্ট','Reports')]];
 if(isAdmin())nav.push(['admin','🛡️ '+t('অ্যাডমিন প্যানেল','Admin Panel')]);
 nav.push(['settings','⚙️ '+t('সেটিংস','Settings')]);
 return `<div class="wrap">
 <header class="topbar glass"><div class="topbar-title">Expense<span>Tracker</span></div>
 <nav class="topbar-actions">${topToggles()}
 <button class="btn-pill btn-sm btn-primary" onclick="openTx()">＋ ${t('এন্ট্রি','Entry')}<span class="hide-sm"> ${t('যোগ করুন','Add')}</span></button>
 <button class="btn-pill btn-sm" onclick="logout()">🚪 ${t('লগআউট','Logout')}</button></nav></header>
 <div class="layout"><aside class="sidebar glass">
 <div class="logo">${t('এক্সপেন্স','Expense')}<br>${t('ট্র্যাকার','Tracker')}<small>Expense Tracker · Team Omega</small></div>
 ${nav.map(([p,l])=>`<button class="navlink ${page===p?'active':''}" onclick="go('${p}')">${l}</button>`).join('')}
 <div class="userbox" style="margin-top:14px"><strong>${esc(u.name)}</strong><br><span style="color:var(--muted)">${esc(u.email)}</span><br>
 <span class="chip">${u.role==='admin'?t('অ্যাডমিন','Admin'):t('ব্যবহারকারী','User')}</span></div></aside>
 <main>${flash?`<div class="alert alert-success">${esc(flash)}</div>`:''}${inner}</main></div></div>`;}
function dashboard(){const s=monthStats();
 const warn=s.budget&&s.pct>=100?`<div class="alert alert-danger">🚨 ${t('বাজেট ছাড়িয়ে গেছে','Over budget')} (${s.pct}%)</div>`
  :s.budget&&s.pct>=80?`<div class="alert alert-warning">⚠️ ${t('সতর্কতা: বাজেটের ৮০% অতিক্রম করেছে','Warning: over 80% of budget')} (${s.pct}%)</div>`:'';
 return `<section class="glass hero" style="margin-bottom:16px"><h1>${t('স্মার্টভাবে বাজেট নিয়ন্ত্রণ করুন','Control your budget smartly')}</h1>
 <p style="color:var(--muted)">${t('বিকাশ, নগদ, রকেট, ব্যাংক ও ক্যাশ খরচের হিসাব রাখুন। বাজেটের ৮০% অতিক্রম করলেই রোবট সহকারী সতর্ক করবে।','Track bKash, Nagad, Rocket, bank and cash. The robot warns you past 80% of budget.')}</p></section>
 ${warn}
 <div class="grid grid-3">
 <div class="glass card"><h3>${t('চলতি মাসের আয়','Income this month')}</h3><div class="big-num income">${money(s.inc)}</div></div>
 <div class="glass card"><h3>${t('চলতি মাসের খরচ','Expense this month')}</h3><div class="big-num expense">${money(s.exp)}</div></div>
 <div class="glass card"><h3>${t('বর্তমান উদ্বৃত্ত','Current balance')}</h3><div class="big-num">${money(s.bal)}</div></div></div>
 <div class="glass card" style="margin-top:16px"><h3>${t('মাসিক বাজেট','Monthly budget')}</h3>
 ${s.budget?`<div class="big-num">${money(s.budget)} <span class="chip">${s.pct}% ${t('ব্যবহৃত','used')}</span></div>
 <div class="progress ${s.pct>=80?'over':''}" style="margin:12px 0"><i style="width:${Math.min(100,s.pct)}%"></i></div>
 <p style="color:var(--muted)">${t('বাকি আছে','Remaining')}: ${money(Math.max(0,s.budget-s.exp))}</p>`
 :`<p style="color:var(--muted)">${t('এই মাসের বাজেট সেট করা হয়নি।','No budget set this month.')}</p>`}
 <form onsubmit="return setBudget(event)" style="display:flex;gap:10px;flex-wrap:wrap">
 <input class="input" type="number" min="1" step="any" id="budgetAmt" placeholder="${t('বাজেটের পরিমাণ (৳)','Budget amount (৳)')}" style="flex:1 1 200px" required>
 <button class="btn-pill btn-primary">${t('বাজেট সেট করুন','Set budget')}</button></form></div>
 <div class="glass card" style="margin-top:16px"><h3>${t('সাম্প্রতিক লেনদেন','Recent transactions')}</h3>${txTable(myTxs().slice(0,5),false)}</div>`;}
window.setBudget=async e=>{e.preventDefault();
 try{await apiPost('/api/data',{action:'setBudget',month:monthKey(),amount:+$('#budgetAmt').value});
  flash=t('বাজেট সেট হয়েছে।','Budget set.');await refresh();robotBudget();}
 catch(err){alert(t('বাজেট সেট করা যায়নি।','Could not set budget.'));}return false;};
function txTable(txs,actions=true){if(!txs.length)return `<p style="color:var(--muted)">${t('কোনো এন্ট্রি নেই।','No entries yet.')}</p>`;
 return `<div class="table-wrap"><table class="tbl"><thead><tr><th>${t('তারিখ','Date')}</th><th>${t('বিবরণ ও ক্যাটাগরি','Note & category')}</th><th>${t('মাধ্যম','Method')}</th><th>${t('পরিমাণ','Amount')}</th>${actions?'<th></th>':''}</tr></thead><tbody>
 ${txs.map(x=>`<tr><td class="num">${esc(x.date)}</td><td><strong>${esc(x.note||catName(cat(x.catId)))}</strong><br><span class="chip"><span class="dot" style="background:${cat(x.catId).color}"></span>${esc(catName(cat(x.catId)))}</span></td>
 <td>${payName(x.pay)}</td><td class="num ${x.type}">${x.type==='income'?'+':'−'}${money(x.amount)}</td>
 ${actions?`<td style="white-space:nowrap"><button class="btn-pill btn-sm" onclick="openTx(${x.id})">✏️</button>
 <button class="btn-pill btn-sm btn-danger" onclick="delTx(${x.id})">🗑️</button></td>`:''}</tr>`).join('')}</tbody></table></div>`;}
let fQ='',fType='all';
function transactions(){let txs=myTxs();
 if(fType!=='all')txs=txs.filter(x=>x.type===fType);
 if(fQ)txs=txs.filter(x=>(x.note+' '+catName(cat(x.catId))).toLowerCase().includes(fQ.toLowerCase()));
 return `<div class="glass card"><h2 style="margin-bottom:14px">${t('লেনদেনের বিস্তারিত বিবরণ','Transaction details')} <span class="chip">${txs.length}</span></h2>
 <div class="toolbar"><input class="input" placeholder="${t('খুঁজুন…','Search…')}" value="${esc(fQ)}" oninput="fQ=this.value;renderList()">
 <select class="input" onchange="fType=this.value;render()"><option value="all">${t('সব','All')}</option>
 <option value="income" ${fType==='income'?'selected':''}>${t('আয়','Income')}</option>
 <option value="expense" ${fType==='expense'?'selected':''}>${t('ব্যয়','Expense')}</option></select>
 <button class="btn-pill" onclick="exportCSV()">⬇️ CSV</button>
 <button class="btn-pill btn-primary" onclick="openTx()">＋ ${t('এন্ট্রি যোগ করুন','Add entry')}</button></div>
 <div id="txList">${txTable(txs)}</div></div>`;}
window.renderList=()=>{const el=$('#txList');if(!el)return;let txs=myTxs();
 if(fType!=='all')txs=txs.filter(x=>x.type===fType);
 if(fQ)txs=txs.filter(x=>(x.note+' '+catName(cat(x.catId))).toLowerCase().includes(fQ.toLowerCase()));
 el.innerHTML=txTable(txs);};
window.delTx=async id=>{if(!confirm(t('এই এন্ট্রি মুছবেন?','Delete this entry?')))return;
 try{await apiPost('/api/data',{action:'deleteTx',id});flash=t('এন্ট্রি মোছা হয়েছে।','Entry deleted.');await refresh();}
 catch(err){alert(t('মোছা যায়নি।','Delete failed.'));}};
window.exportCSV=()=>{const rows=[['Date','Type','Category','Method','Amount','Note'],
 ...myTxs().map(x=>[x.date,x.type,cat(x.catId).en,x.pay,x.amount,x.note||''])];
 const csv='\ufeff'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
 a.download='expense-tracker.csv';a.click();};
function reports(){const mk=monthKey(),txs=myTxs().filter(x=>x.date.startsWith(mk)&&x.type==='expense');
 const byCat={};txs.forEach(x=>byCat[x.catId]=(byCat[x.catId]||0)+ +x.amount);
 const total=Object.values(byCat).reduce((a,b)=>a+b,0);
 const rows=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
 return `<div class="grid grid-2"><div class="glass card"><h3>${t('ক্যাটাগরি ভিত্তিক বিশ্লেষণ','Category analysis')}</h3>
 <canvas class="chart" id="donut"></canvas>
 ${rows.length?rows.map(([id,v])=>`<div class="legend-row"><span><span class="dot" style="background:${cat(id).color}"></span>${esc(catName(cat(id)))}</span><strong class="num">${money(v)} (${total?Math.round(v/total*100):0}%)</strong></div>`).join('')
 :`<p style="color:var(--muted)">${t('এই মাসে খরচের এন্ট্রি নেই।','No expenses this month.')}</p>`}</div>
 <div class="glass card"><h3>${t('প্রতিদিনের খরচ','Daily expense')}</h3><canvas class="chart" id="bars"></canvas>
 <button class="btn-pill" onclick="exportCSV()" style="margin-top:12px">⬇️ CSV ${t('এক্সপোর্ট','Export')}</button>
 <button class="btn-pill" onclick="window.print()">🖨️ ${t('প্রিন্ট','Print')}</button></div></div>`;}
function drawCharts(){const mk=monthKey(),txs=myTxs().filter(x=>x.date.startsWith(mk)&&x.type==='expense');
 const d=$('#donut');if(d){const byCat={};txs.forEach(x=>byCat[x.catId]=(byCat[x.catId]||0)+ +x.amount);
  const vals=Object.entries(byCat),total=vals.reduce((s,[,v])=>s+v,0)||1;
  const c=d.getContext('2d'),W=d.width=d.offsetWidth*2,H=d.height=d.offsetHeight*2;
  let a=-Math.PI/2;vals.forEach(([id,v])=>{const sw=v/total*Math.PI*2;c.beginPath();
   c.moveTo(W/2,H/2);c.arc(W/2,H/2,Math.min(W,H)/2.3,a,a+sw);c.closePath();c.fillStyle=cat(id).color;c.fill();a+=sw;});
  c.globalCompositeOperation='destination-out';c.beginPath();c.arc(W/2,H/2,Math.min(W,H)/4.2,0,7);c.fill();
  c.globalCompositeOperation='source-over';c.fillStyle=theme==='light'?'#0b1530':'#f8fafc';
  c.font='400 44px "Lipi Mollika",sans-serif';c.textAlign='center';c.fillText(money(total===1?0:total),W/2,H/2+14);}
 const b=$('#bars');if(b){const days=new Date(+mk.slice(0,4),+mk.slice(5),0).getDate();
  const per=Array(days).fill(0);txs.forEach(x=>per[+x.date.slice(8)-1]+= +x.amount);
  const c=b.getContext('2d'),W=b.width=b.offsetWidth*2,H=b.height=b.offsetHeight*2,max=Math.max(...per,1);
  per.forEach((v,i)=>{const bw=W/days;c.fillStyle='#06b6d4';
   c.fillRect(i*bw+3,H-(v/max)*(H-40),bw-6,(v/max)*(H-40));});}}
function admin(){if(!isAdmin())return `<div class="alert alert-danger">${t('অনুমতি নেই।','Not allowed.')}</div>`;
 const users=adminData?adminData.users:[];
 return `<div class="grid grid-3" style="margin-bottom:16px">
 <div class="glass card"><h3>${t('মোট ব্যবহারকারী','Total users')}</h3><div class="big-num">${users.length}</div></div>
 <div class="glass card"><h3>${t('মোট লেনদেন','Total transactions')}</h3><div class="big-num">${adminData?adminData.totalTxs:0}</div></div>
 <div class="glass card"><h3>${t('ক্যাটাগরি','Categories')}</h3><div class="big-num">${db.cats.length}</div></div></div>
 <div class="glass card" style="margin-bottom:16px"><h3>${t('ব্যবহারকারীগণ','Users')}</h3>
 <div class="table-wrap"><table class="tbl"><thead><tr><th>${t('নাম','Name')}</th><th>${t('ইমেইল','Email')}</th><th>${t('ভূমিকা','Role')}</th><th>${t('লেনদেন','Entries')}</th><th></th></tr></thead><tbody>
 ${users.map(u=>`<tr><td><strong>${esc(u.name)}</strong></td><td>${esc(u.email)}</td><td><span class="chip">${u.role}</span></td>
 <td class="num">${u.entries||0}</td>
 <td>${u.role!=='admin'?`<button class="btn-pill btn-sm btn-danger" onclick="delUser(${u.id})">🗑️</button>`:''}</td></tr>`).join('')}
 </tbody></table></div></div>
 <div class="glass card"><h3>${t('ক্যাটাগরি ব্যবস্থাপনা','Manage categories')}</h3>
 ${db.cats.map(c=>`<div class="legend-row"><span><span class="dot" style="background:${c.color}"></span>${esc(catName(c))} <span class="chip">${c.type}</span></span>
 <button class="btn-pill btn-sm btn-danger" onclick="delCat(${c.id})">🗑️</button></div>`).join('')}
 <form onsubmit="return addCat(event)" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
 <input class="input" id="ncBn" placeholder="${t('নতুন ক্যাটাগরি (বাংলা)','New category (Bengali)')}" style="flex:1 1 180px" required>
 <input class="input" id="ncEn" placeholder="English name" style="flex:1 1 160px" required>
 <select class="input" id="ncType" style="width:auto"><option value="expense">${t('ব্যয়','Expense')}</option><option value="income">${t('আয়','Income')}</option></select>
 <input type="color" id="ncColor" value="#06b6d4" style="width:52px;height:48px;border:none;background:none">
 <button class="btn-pill btn-primary">＋ ${t('যোগ করুন','Add')}</button></form></div>`;}
window.delUser=async id=>{if(!confirm(t('ব্যবহারকারী ও তার সব ডেটা মুছবেন?','Delete user and all their data?')))return;
 try{await apiPost('/api/admin',{action:'deleteUser',id});await refresh();}catch(err){alert(t('মোছা যায়নি।','Delete failed.'));}};
window.delCat=async id=>{try{await apiPost('/api/admin',{action:'deleteCat',id});await refresh();}
 catch(err){alert(t('এই ক্যাটাগরিতে এন্ট্রি আছে, মোছা যাবে না।','Category in use.'));}};
window.addCat=async e=>{e.preventDefault();
 try{await apiPost('/api/admin',{action:'addCat',bn:$('#ncBn').value.trim(),en:$('#ncEn').value.trim(),type:$('#ncType').value,color:$('#ncColor').value});
  await refresh();}catch(err){alert(t('যোগ করা যায়নি।','Could not add.'));}return false;};
function settings(){const u=me();return `<div class="grid grid-2">
 <div class="glass card"><h3>${t('প্রোফাইল','Profile')}</h3>
 <form onsubmit="return saveProfile(event)"><label class="lbl">${t('নাম','Name')}</label>
 <input class="input" id="sName" value="${esc(u.name)}" required>
 <label class="lbl">${t('ইমেইল','Email')}</label><input class="input" value="${esc(u.email)}" disabled>
 <button class="btn-pill btn-primary" style="margin-top:16px">${t('সংরক্ষণ করুন','Save')}</button></form></div>
 <div class="glass card"><h3>${t('পাসওয়ার্ড পরিবর্তন','Change password')}</h3>
 <form onsubmit="return changePass(event)">${eyeField('oldPass',t('বর্তমান পাসওয়ার্ড','Current password'),'')}
 ${eyeField('newPass',t('নতুন পাসওয়ার্ড','New password'),'')}
 <button class="btn-pill btn-primary" style="margin-top:16px">${t('পরিবর্তন করুন','Change')}</button></form>
 <h3 style="margin-top:24px">${t('ভাষা ও থিম','Language & theme')}</h3>
 <div style="display:flex;gap:10px">${topToggles()}</div></div></div>`;}
window.saveProfile=async e=>{e.preventDefault();
 try{const r=await apiPost('/api/auth',{action:'updateProfile',name:$('#sName').value.trim()});
  currentUser=r.user;flash=t('সংরক্ষিত হয়েছে।','Saved.');render();}
 catch(err){alert(t('সংরক্ষণ করা যায়নি।','Save failed.'));}return false;};
window.changePass=async e=>{e.preventDefault();
 try{await apiPost('/api/auth',{action:'changePassword',oldPassword:$('#oldPass').value,newPassword:$('#newPass').value});
  flash=t('পাসওয়ার্ড পরিবর্তন হয়েছে।','Password changed.');render();}
 catch(err){alert(err.status===401?t('বর্তমান পাসওয়ার্ড ভুল।','Current password wrong.'):t('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষর দিন।','New password min 6 chars.'));}return false;};
/* entry modal */
window.openTx=id=>{const x=id?db.txs.find(a=>a.id===id):null;
 const type=x?x.type:'expense';
 $('#modalBox').innerHTML=`<h2>${x?t('এন্ট্রি সম্পাদনা','Edit entry'):t('এন্ট্রি যোগ করুন','Add entry')}</h2>
 <form onsubmit="return saveTx(event,${x?x.id:'null'})">
 <div class="seg"><button type="button" id="segExp" class="${type==='expense'?'on':''}" onclick="setTxType('expense')">${t('ব্যয়','Expense')}</button>
 <button type="button" id="segInc" class="${type==='income'?'on':''}" onclick="setTxType('income')">${t('আয়','Income')}</button></div>
 <input type="hidden" id="txType" value="${type}">
 <label class="lbl">${t('পরিমাণ (৳)','Amount (৳)')}</label>
 <input class="input" type="number" id="txAmt" min="0.01" step="any" value="${x?x.amount:''}" required>
 <label class="lbl">${t('ক্যাটাগরি','Category')}</label><select class="input" id="txCat"></select>
 <label class="lbl">${t('তারিখ','Date')}</label>
 <input class="input" type="date" id="txDate" value="${x?x.date:new Date().toISOString().slice(0,10)}" required>
 <label class="lbl">${t('মাধ্যম','Method')}</label><select class="input" id="txPay">
 ${PAY.map(([v])=>`<option value="${v}" ${x&&x.pay===v?'selected':''}>${payName(v)}</option>`).join('')}</select>
 <label class="lbl">${t('নোট','Note')}</label><input class="input" id="txNote" value="${x?esc(x.note||''):''}">
 <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
 <button class="btn-pill btn-primary">${t('সংরক্ষণ করুন','Save')}</button>
 <button type="button" class="btn-pill" onclick="closeModal()">${t('বাতিল','Cancel')}</button></div></form>`;
 fillCats(x?x.catId:null);$('#modalBg').classList.add('show');};
function fillCats(sel){const type=$('#txType').value;
 $('#txCat').innerHTML=db.cats.filter(c=>c.type===type)
 .map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(catName(c))}</option>`).join('');}
window.setTxType=type=>{$('#txType').value=type;
 $('#segExp').classList.toggle('on',type==='expense');$('#segInc').classList.toggle('on',type==='income');fillCats(null);};
window.closeModal=()=>$('#modalBg').classList.remove('show');
$('#modalBg').addEventListener('click',e=>{if(e.target.id==='modalBg')closeModal();});
window.saveTx=async(e,id)=>{e.preventDefault();
 const data={id:id||undefined,type:$('#txType').value,amount:+$('#txAmt').value,catId:+$('#txCat').value,
  date:$('#txDate').value,pay:$('#txPay').value,note:$('#txNote').value.trim()};
 if(!(data.amount>0)||!data.date){alert(t('সঠিক পরিমাণ ও তারিখ দিন।','Enter valid amount and date.'));return false;}
 try{await apiPost('/api/data',{action:'saveTx',tx:data});closeModal();
  flash=t('এন্ট্রি সংরক্ষিত হয়েছে।','Entry saved.');await refresh();robotBudget();}
 catch(err){alert(t('সংরক্ষণ করা যায়নি।','Save failed.'));}return false;};
function render(){applyTheme();const u=me();
 $('#app').innerHTML=!u?authView():shell(
  page==='transactions'?transactions():page==='reports'?reports():
  page==='admin'?admin():page==='settings'?settings():dashboard());
 flash='';if(u&&page==='reports')requestAnimationFrame(drawCharts);}
(async()=>{try{const r=await api('/api/auth');if(r.user){currentUser=r.user;await loadData();
 page=currentUser.role==='admin'?'admin':'dashboard';}}catch(e){}render();})();
