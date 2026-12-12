/* আমার হিসাব — ব্যক্তিগত খাতা (আপডেট ২)
   ওপরের "বাসার হিসাব | আমার হিসাব" সুইচ থেকে এই খাতা খোলে।
   এখানে শুধু নিজের আয়, খরচ, ধার দেওয়া ও ধার নেওয়ার হিসাব। বাসার হিসাবের সাথে কোনো মিশ্রণ নেই।
   হিসাবের নিয়ম core.js-এর buildP()-এ; এই ফাইলে শুধু পেজ ও ফর্ম। */

let book=(()=>{try{return localStorage.getItem('ah_book')==='p'?'p':'h'}catch(e){return'h'}})();
const isP=()=>book==='p';
let P=null,PF={k:'all',m:'all'};
const pe=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PKM={p_inc:['💰','ব্যক্তিগত আয়'],p_exp:['💸','ব্যক্তিগত খরচ'],p_lend:['🤝','ব্যক্তিগত ধার দিয়েছি'],p_borrow:['🧾','ব্যক্তিগত ধার নিয়েছি'],p_rin:['↩️','ব্যক্তিগত ধার ফেরত পেয়েছি'],p_rout:['↪️','ব্যক্তিগত ধার ফেরত দিয়েছি']};
const PK={inc:['💰','আয়'],exp:['💸','খরচ'],lend:['🤝','ধার দিয়েছি'],borrow:['🧾','ধার নিয়েছি'],rin:['↩️','ধার ফেরত পেয়েছি'],rout:['↪️','ধার ফেরত দিয়েছি']};
const PNAV=[['Pdash','⌂','ড্যাশবোর্ড'],['Pmoney','💰','আয়-খরচ'],['','💰','আয় যোগ করুন','fPMoney("inc")'],['','💸','খরচ যোগ করুন','fPMoney("exp")'],['Plent','🤝','টাকা ধার দিয়েছি'],['Pborrow','🧾','টাকা ধার নিয়েছি'],['Phist','📋','লেনদেনের ইতিহাস'],['','📊','ব্যালেন্স কীভাবে হলো','openPanel("pbk")'],['settings','⚙️','সেটিংস']];
const PBT=[['Pdash','⌂','হোম'],['Pmoney','💰','আয়-খরচ'],['Plent','🤝','পাব'],['Pborrow','🧾','দেব'],['Phist','📋','ইতিহাস']];

function setBook(b){if(typeof PN!=='undefined'&&PN)closePanel();book=b;try{localStorage.setItem('ah_book',b)}catch(e){}cur=b=='p'?'Pdash':'dash';arg=null;ph=null;render();scrollTo(0,0)}

function paintBook(){const b=$('bookbar');
 if(b)b.innerHTML=`<button class="bk${isP()?'':' on'}" onclick="setBook('h')">🏠 বাসার হিসাব</button><button class="bk${isP()?' on':''}" onclick="setBook('p')">👤 আমার হিসাব</button>`;
 document.body.classList.toggle('pbook',isP())}

function renderP(){P=buildP();
 if(!/^P/.test(cur)&&cur!='settings')cur='Pdash';
 const m=pMonth(P,today().slice(0,7));
 $('mainBalance').textContent=M(P.cash);
 $('balLbl').textContent='আমার ব্যক্তিগত ব্যালেন্স ✎';
 $('realBal').textContent='প্রারম্ভিক ব্যালেন্স: '+M(set.popen||0);
 $('sInc').textContent=M(m.inc);$('sExp').textContent=M(m.exp);
 $('main').innerHTML=(pgP[cur]||pg[cur])();
 $('bottom').innerHTML=PBT.map(([p,i,l])=>`<button class="${p==cur?'active':''}" onclick="showPage('${p}')"><span>${i}</span>${l}</button>`).join('');
 $('nav').innerHTML=PNAV.map(([p,i,l,fn])=>`<button class="nav${p&&p==cur?' selected':''}" onclick="go('${p}'${fn?`,'${fn.replace(/"/g,'&quot;')}'`:''})"><span>${i}</span>${l}</button>`).join('')}

/* ---------- ফর্ম ---------- */
const PM_OPT=['নগদ','বিকাশ','নগদ (Nagad)','ব্যাংক'].map(x=>[x,x]);
function fPOpen(){form('ব্যক্তিগত প্রারম্ভিক ব্যালেন্স',[{k:'o',l:'এখন আমার ব্যক্তিগত মোট টাকা (৳) — হাতে, বিকাশ, ব্যাংক মিলিয়ে',t:'number',v:set.popen||0}],v=>{set.popen=v.o;save();render();toast('ব্যক্তিগত প্রারম্ভিক ব্যালেন্স ঠিক হয়েছে ✔')},'এটি শুধু আমার ব্যক্তিগত খাতার শুরুর টাকা। বাসার মেইন ব্যালেন্সে কোনো প্রভাব পড়ে না।')}
function fPMoney(k){const ex=k=='exp',sg=[...new Set((P||buildP()).tx.filter(x=>x.kind==k).map(x=>x.cat))];
 form(ex?'আমার নতুন খরচ':'আমার নতুন আয়',[{k:'cat',l:ex?'খরচের ধরন (নিজে লিখুন)':'আয়ের ধরন (নিজে লিখুন)',p:ex?'যেমন: বাজার':'যেমন: বেতন',r:1,dl:sg},{k:'amt',l:'টাকার পরিমাণ (৳)',t:'number'},{k:'d',l:'তারিখ',t:'date',v:today()},{k:'pm',l:'পেমেন্ট মাধ্যম',t:'select',o:PM_OPT},{k:'note',l:'বিবরণ / নোট',t:'area'}],v=>{v.cat=v.cat.trim();addOp({t:'p_'+k,...v},ex?'ব্যক্তিগত খরচ যোগ হয়েছে ✔':'ব্যক্তিগত আয় যোগ হয়েছে ✔')},'এটি আপনার নিজের ব্যক্তিগত খাতা। বাসার হিসাবে এর কোনো প্রভাব নেই।')}
function fPLoan(k){const lend=k=='lend';
 form(lend?'টাকা ধার দিয়েছি':'টাকা ধার নিয়েছি',[{k:'who',l:'ব্যক্তির নাম',r:1},{k:'phone',l:'মোবাইল নম্বর',t:'tel'},{k:'amt',l:'টাকার পরিমাণ (৳)',t:'number'},{k:'d',l:'তারিখ',t:'date',v:today()},{k:'due',l:'ফেরতের সম্ভাব্য তারিখ',t:'date'},{k:'note',l:'বিবরণ',t:'area'}],v=>{v.who=v.who.trim();addOp({t:'p_'+k,...v})},lend?'আমার ব্যক্তিগত ব্যালেন্স কমবে, আমি পাব বাড়বে। আয়-খরচের হিসাবে ধরা হবে না।':'আমার ব্যক্তিগত ব্যালেন্স বাড়বে, আমি দেব বাড়বে। আয়-খরচের হিসাবে ধরা হবে না।')}
function fPRepay(id){const l=P.loans.find(x=>x.id==id);if(!l)return;const r=l.amt-l.back,lent=l.k=='lent';
 form(lent?'ধার ফেরত পেয়েছি — '+l.who:'ধার পরিশোধ — '+l.who,[{k:'amt',l:'টাকা (৳) — সর্বোচ্চ '+bn(r),t:'number'},{k:'d',l:'তারিখ',t:'date',v:today()},{k:'note',l:'নোট',t:'area'}],v=>v.amt>r?toast('বাকির চেয়ে বেশি নয়',1):addOp({t:lent?'p_rin':'p_rout',loan:id,amt:v.amt,d:v.d,note:v.note}),lent?'ফেরত পাওয়া টাকা আমার ব্যক্তিগত ব্যালেন্সে যোগ হবে।':'পরিশোধের টাকা আমার ব্যক্তিগত ব্যালেন্স থেকে কমবে।')}
function fPEdit(id){const o=ops.find(x=>x.id==id);if(!o||!PT.includes(o.t))return;const T=o.t,f=(k,l,t,v,x)=>({k,l,t,v,...(x||{})}),dt=f('d','তারিখ','date',o.d);let fs;
 if(T=='p_inc'||T=='p_exp'){const kk=T=='p_exp'?'exp':'inc';fs=[f('cat',kk=='exp'?'খরচের ধরন':'আয়ের ধরন','text',o.cat,{r:1,dl:[...new Set(P.tx.filter(x=>x.kind==kk).map(x=>x.cat))]}),f('amt','টাকার পরিমাণ (৳)','number',o.amt),dt,f('pm','পেমেন্ট মাধ্যম','select',o.pm,{o:PM_OPT}),f('note','বিবরণ','area',o.note)]}
 else if(T=='p_lend'||T=='p_borrow')fs=[f('who','ব্যক্তির নাম','text',o.who,{r:1}),f('phone','মোবাইল','tel',o.phone),f('amt','টাকা (৳)','number',o.amt),dt,f('due','ফেরতের তারিখ','date',o.due),f('note','বিবরণ','area',o.note)];
 else fs=[f('amt','টাকা (৳)','number',o.amt),dt,f('note','নোট','area',o.note)];
 form('এন্ট্রি সম্পাদনা',fs,v=>{
  if(T=='p_lend'||T=='p_borrow'){const l=P.loans.find(x=>x.id==id);if(l&&v.amt<l.back)return toast('ফেরত দেওয়া/পাওয়া '+M(l.back)+'-এর কম করা যাবে না',1)}
  if(T=='p_rin'||T=='p_rout'){const l=P.loans.find(x=>x.id==o.loan);if(l&&v.amt>l.amt-l.back+o.amt)return toast('বাকির চেয়ে বেশি নয় (সর্বোচ্চ '+M(l.amt-l.back+o.amt)+')',1)}
  if(v.cat!==undefined)v.cat=v.cat.trim();if(v.who!==undefined)v.who=v.who.trim();
  editOp(id,v);save();render();toast('সম্পাদিত — হিসাব পুনর্গণিত ✔')})}
function pDel(id){const o=ops.find(x=>x.id==id);if(o&&(o.t=='p_lend'||o.t=='p_borrow'))liveP().filter(r=>r.loan==id).forEach(r=>tombOp(r.id,true));delOp(id)}
function pAskDel(id){const o=ops.find(x=>x.id==id),loan=o&&(o.t=='p_lend'||o.t=='p_borrow');ask(loan?'এই ধার এবং এর সব ফেরত/পরিশোধ মুছবেন? ব্যালেন্স পুনর্গণনা হবে।':'এই এন্ট্রি মুছবেন? ব্যালেন্স পুনর্গণনা হবে।',()=>pDel(id))}

/* ---------- পেজের অংশ ---------- */
const ptx=(x,ro)=>{const[ic,l]=PK[x.kind],a=x.cash>0?`<span class="amount positive">+ ${M(x.amt)}</span>`:`<span class="amount negative">− ${M(x.amt)}</span>`;
 return `<div class="item"><div class="avatar">${ic}</div><div class="grow"><b>${x.who?pe(x.who)+' — ':''}${pe(x.cat)||l}</b><small>${dn(x.d)} · ${l}${x.note?' · '+pe(x.note):''}</small></div>${a}${ro?'':`<button class="x pedit" title="সম্পাদনা" onclick="fPEdit('${x.id}')">✎</button><button class="x" title="মুছুন" onclick="pAskDel('${x.id}')">✕</button>`}</div>`};
const pSorted=()=>[...P.tx].sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
const pMonths=()=>[...new Set(P.tx.map(x=>x.d.slice(0,7)))].sort().reverse();
const pBy=k=>{const o={};P.loans.filter(l=>l.k==k&&l.amt>l.back).forEach(l=>o[l.who]=(o[l.who]||0)+l.amt-l.back);return Object.entries(o)};
const pChips=(opts,cur_,fn)=>`<div class="chips">${opts.map(([v,l])=>`<span class="chip${v==cur_?' sel':''}" onclick="${fn}('${v}')">${l}</span>`).join('')}</div>`;
const pMonthSel=()=>`<div class="field" style="margin:0 0 10px"><select onchange="PF.m=this.value;render()"><option value="all">সব সময়</option>${pMonths().map(m=>`<option value="${m}"${m==PF.m?' selected':''}>${mn(m)}</option>`).join('')}</select></div>`;
const pSum=L=>{const f=k=>L.filter(x=>x.kind==k).reduce((a,x)=>a+x.amt,0);return{inc:f('inc'),exp:f('exp')}};
const loanRow=l=>{const r=l.amt-l.back,reps=P.tx.filter(x=>x.loan==l.id);
 return `<div class="item" style="display:block"><div style="display:flex;align-items:center;gap:10px"><div class="avatar">👤</div><div class="grow"><b>${pe(l.who)}</b><small>${dn(l.d)}${l.due?' · ফেরতের কথা '+dn(l.due):''}${l.phone?' · '+pe(l.phone):''}${l.note?' · '+pe(l.note):''}</small></div><div style="text-align:right"><b class="amount ${r>0?(l.k=='lent'?'positive':'negative'):''}">${r>0?M(r):'✔ শোধ'}</b><small class="muted" style="display:block">মোট ${M(l.amt)}${l.back?' · ফেরত '+M(l.back):''}</small></div></div>
 <div style="display:flex;gap:6px;margin-top:8px;justify-content:flex-end">${r>0?`<button class="rowbtn" onclick="fPRepay('${l.id}')">${l.k=='lent'?'↩ ফেরত পেয়েছি':'↪ পরিশোধ করেছি'}</button>`:''}<button class="x pedit" onclick="fPEdit('${l.id}')">✎</button><button class="x" onclick="pAskDel('${l.id}')">✕</button></div>
 ${reps.length?`<div style="margin-top:6px">${reps.map(x=>`<div class="drow" style="font-size:12px"><span>${x.kind=='rin'?'↩️ ফেরত পেয়েছি':'↪️ পরিশোধ করেছি'} · ${dn(x.d)}${x.note?' · '+pe(x.note):''}</span><span>${M(x.amt)} <a class="lnk" onclick="fPEdit('${x.id}')">✎</a><a class="lnk" style="color:#e45a68" onclick="pAskDel('${x.id}')">✕</a></span></div>`).join('')}</div>`:''}</div>`};

const pgP={
Pdash(){const m=today().slice(0,7),k=pMonth(P,m),rc=pSorted();
 const metric=(c,ic,l,v)=>`<div class="card metric"><div class="ico ${c}">${ic}</div><small>${l}</small><b>${M(v)}</b></div>`;
 const who=(kk,col,pgn,lab)=>pBy(kk).map(([n,x])=>it('👤',pe(n),lab,`<b class="amount ${col}">${M(x)}</b>`,'',`showPage('${pgn}')`)).join('');
 const sec=(t,rows,tot,col)=>rows?`<div class="section-head" style="margin-top:20px"><h2>${t}</h2><b class="${col}">${M(tot)}</b></div><div class="list">${rows}</div>`:'';
  return `<div class="section-head"><h2>আমার ব্যক্তিগত হিসাব</h2><span class="muted" style="font-weight:600">${dn(today())}</span></div>
 <div class="actions"><button class="action" onclick="fPMoney('inc')"><span>💰</span><small>আয়</small></button><button class="action" onclick="fPMoney('exp')"><span>💸</span><small>খরচ</small></button><button class="action" onclick="fPLoan('lend')"><span>🤝</span><small>ধার দিলাম</small></button><button class="action" onclick="fPLoan('borrow')"><span>🧾</span><small>ধার নিলাম</small></button></div>
 <div class="grid" style="margin-top:12px">${metric('green','💰','এ মাসের আয়',k.inc)}${metric('orange','💸','এ মাসের খরচ',k.exp)}${metric('blue','🤝','আমি মোট পাব',pLoanSum(P,'lent'))}${metric('purple','🧾','আমি মোট দেব',pLoanSum(P,'borrowed'))}</div>

 ${sec('কার কাছে আমি পাব',who('lent','positive','Plent','আমি পাব'),pLoanSum(P,'lent'),'positive')}${sec('কাকে আমি দেব',who('borrowed','negative','Pborrow','আমি দেব'),pLoanSum(P,'borrowed'),'negative')}
 <div class="list pbox" style="margin-top:14px" onclick="openPanel('prec')"><div class="item acc"><div class="avatar">🕘</div><div class="grow"><b>সাম্প্রতিক লেনদেন</b><small>${rc.length?'সর্বশেষ লেনদেন — ক্লিক করে দেখুন':'এখনো কোনো লেনদেন নেই'}</small></div><span class="arr">›</span></div></div>`},
Pmoney(){const L=pSorted().filter(x=>(x.kind=='inc'||x.kind=='exp')&&(PF.k=='all'||x.kind==PF.k)&&(PF.m=='all'||x.d.slice(0,7)==PF.m)),s=pSum(L);
 return `<div class="section-head"><h2 class="page-title">আমার আয়-খরচ</h2><div style="display:flex;gap:8px"><button class="rowbtn" onclick="fPMoney('inc')">＋ আয়</button><button class="rowbtn" onclick="fPMoney('exp')">＋ খরচ</button></div></div>
 ${pChips([['all','সব'],['inc','আয়'],['exp','খরচ']],PF.k,'setPK')}${pMonthSel()}
 <div class="grid" style="margin-bottom:12px"><div class="card metric" style="min-height:0"><small>মোট আয়</small><b class="positive">${M(s.inc)}</b></div><div class="card metric" style="min-height:0"><small>মোট খরচ</small><b class="negative">${M(s.exp)}</b></div></div>
 <div class="list">${L.slice(0,300).map(ptx).join('')||empty('কোনো এন্ট্রি নেই')}</div>`},
Plent(){const A=P.loans.filter(l=>l.k=='lent'),open=A.filter(l=>l.amt>l.back),done=A.filter(l=>l.amt<=l.back);
 return `<div class="section-head"><h2 class="page-title">টাকা ধার দিয়েছি</h2><button class="rowbtn" onclick="fPLoan('lend')">＋ যোগ</button></div><div class="card" style="margin-bottom:12px"><small class="muted">আমি মোট পাব</small><br><b class="positive" style="font-size:20px">${M(pLoanSum(P,'lent'))}</b></div>
 <div class="list">${open.map(loanRow).join('')||empty('কারও কাছে পাওনা নেই')}</div>${done.length?`<div class="section-head" style="margin-top:18px"><h2>শোধ হয়ে গেছে</h2></div><div class="list">${done.map(loanRow).join('')}</div>`:''}`},
Pborrow(){const A=P.loans.filter(l=>l.k=='borrowed'),open=A.filter(l=>l.amt>l.back),done=A.filter(l=>l.amt<=l.back);
 return `<div class="section-head"><h2 class="page-title">টাকা ধার নিয়েছি</h2><button class="rowbtn" onclick="fPLoan('borrow')">＋ যোগ</button></div><div class="card" style="margin-bottom:12px"><small class="muted">আমি মোট দেব</small><br><b class="negative" style="font-size:20px">${M(pLoanSum(P,'borrowed'))}</b></div>
 <div class="list">${open.map(loanRow).join('')||empty('কারও কাছে দেনা নেই')}</div>${done.length?`<div class="section-head" style="margin-top:18px"><h2>শোধ হয়ে গেছে</h2></div><div class="list">${done.map(loanRow).join('')}</div>`:''}`},
Phist(){const F=[['all','সব'],['inc','আয়'],['exp','খরচ'],['lend','ধার দেওয়া'],['borrow','ধার নেওয়া'],['rep','ফেরত']];
 const L=pSorted().filter(x=>(PF.k=='all'||x.kind==PF.k||(PF.k=='rep'&&(x.kind=='rin'||x.kind=='rout')))&&(PF.m=='all'||x.d.slice(0,7)==PF.m)),s=pSum(L);
 return `<h2 class="page-title">লেনদেনের ইতিহাস</h2>${pChips(F,PF.k,'setPK')}${pMonthSel()}
 <div class="grid" style="margin-bottom:12px"><div class="card metric" style="min-height:0"><small>আয় (ধার বাদে)</small><b class="positive">${M(s.inc)}</b></div><div class="card metric" style="min-height:0"><small>খরচ (ধার বাদে)</small><b class="negative">${M(s.exp)}</b></div></div>
 <div class="list">${L.slice(0,300).map(ptx).join('')||empty('কোনো লেনদেন নেই')}</div>${L.length>300?'<div class="muted" style="text-align:center;margin:10px">সর্বশেষ ৩০০টি দেখানো হয়েছে — মাস বেছে ছোট করুন</div>':''}`}
};
function setPK(v){PF.k=v;render()}

/* ওপরের পেজ (panel): ব্যালেন্স কীভাবে হলো, সাম্প্রতিক লেনদেন */
const PPANELS={
 pbk(){const P_=buildP(),b=pBreak(P_),rows=[['প্রারম্ভিক ব্যালেন্স',b.open,''],['মোট আয়',b.inc,'+'],['মোট খরচ',b.exp,'−'],['ধার নিয়েছি',b.borrow,'+'],['ধার দিয়েছি',b.lend,'−'],['ধার ফেরত পেয়েছি',b.rin,'+'],['ধার ফেরত দিয়েছি',b.rout,'−']].filter((r,i)=>i==0||r[1]).map(([l,v,s])=>`<div class="drow"><span>${s?s+' ':''}${l}</span><b>${M(Math.abs(v))}</b></div>`).join('');
  return{t:'ব্যালেন্স কীভাবে হলো',h:`<div class="card">${rows}<div class="drow" style="border-top:1px dashed #cfd5e3;margin-top:4px;padding-top:6px"><span><b>বর্তমান ব্যালেন্স</b></span><b class="${P_.cash<0?'negative':'positive'}">${M(P_.cash)}</b></div></div><div class="muted" style="margin-top:10px;line-height:1.7">ধার নেওয়া/দেওয়া আয়-খরচে ধরা হয় না, আলাদা দেখানো হয়। ব্যালেন্সে অবশ্যই যোগ-বিয়োগ হয়।</div><div style="margin-top:12px"><button class="rowbtn" onclick="closePanel();fPOpen()">প্রারম্ভিক ব্যালেন্স বদলান</button></div>`}},
 prec(){const rc=pSorted().slice(0,30);return{t:'সাম্প্রতিক লেনদেন',h:`<div class="list">${rc.map(x=>ptx(x,1)).join('')||empty('এখনো কোনো লেনদেন নেই')}</div><div style="padding:14px;text-align:center"><button class="rowbtn" onclick="closePanel();showPage('Phist')">সব ইতিহাস ও সম্পাদনা ›</button></div>`}}
};
