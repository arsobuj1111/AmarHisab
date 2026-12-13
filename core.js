const APP_VER='1.0.0',APP_UPD=2,SRV_VER='1.0.0';
const shareFor=(t,m)=>{const h=(t.elecHist&&t.elecHist.length)?t.elecHist:[{from:'0000-00',amt:t.elec||0}];let a=h[0].amt;for(const e of h){if(e.from<=m)a=e.amt}return a};
const prevM=m=>{const[y,o]=m.split('-').map(Number);return o==1?(y-1)+'-12':y+'-'+String(o-1).padStart(2,'0')};
let ops=[],set={open:0,popen:0,pre:{},fi:null,fe:null,dash:null,dg:'en',bm:'real',tord:[]},S,NOWM=null;
const touched=new Set();
const CFGK=['open','popen','dash','pre','dg','bm','fi','fe','tord'],DEFSET={open:0,dash:null,pre:{},dg:'en',bm:'real',fi:null,fe:null,tord:[]};
const bn=n=>Math.round(n).toLocaleString(set.dg=='bn'?'bn-BD':'en-IN'),M=n=>'৳ '+bn(n);
const uid=()=>{const a=new Uint8Array(8);crypto.getRandomValues(a);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const curM=()=>NOWM||today().slice(0,7);
const ended=d=>d.type!='rent'||d.month<curM();
const nx=m=>{const[y,o]=m.split('-').map(Number);return o==12?(y+1)+'-01':y+'-'+String(o+1).padStart(2,'0')};
const rem=d=>d.amt-d.paid-d.waived;
const openDue=(st,tid,ty)=>openD(st,tid,ty).filter(ended);
const openD=(st,tid,ty)=>st.dues.filter(d=>d.tid==tid&&d.type==ty&&rem(d)>0).sort((a,b)=>a.month<b.month?-1:1);
function tx(st,o,kind,amt,cash,x){st.cash+=cash;st.tx.push({id:o.id,d:o.d,kind,amt,cash,...x})}
const firstDays=s=>{const y=+s.slice(0,4),m=+s.slice(5,7),d=+s.slice(8,10),dim=new Date(y,m,0).getDate();return d<=1?0:dim-d};
const prorate=(rent,s)=>{const f=firstDays(s);if(!f)return rent;const dim=new Date(+s.slice(0,4),+s.slice(5,7),0).getDate();return Math.round(rent*f/dim)};
/* এক মাসের ভাড়া নিজে ঠিক/বাদ (redit): থাকলে সেই মাসের ভাড়া ওটাই, ০ হলে ওই মাসের ভাড়া বকেয়া তৈরিই হয় না */
function gen1(st,t,m){if(!st.dues.some(d=>d.tid==t.id&&d.type=='rent'&&d.month==m)){const ov=st.ro&&st.ro[t.id+'|'+m],a=ov!==undefined?ov:(m==t.since.slice(0,7)?prorate(t.rent,t.since):t.rent);if(a>0)st.dues.push({tid:t.id,type:'rent',month:m,amt:a,paid:0,waived:0,...(ov!==undefined?{ov:1}:{})})}}
/* বিদ্যুতের স্থির অংশ (আগের নিয়ম) থেকে স্বয়ংক্রিয় বরাদ্দ এই মাস পর্যন্তই বসে; এরপর শুধু মূল বিল/"ভাড়াটিয়া অনুযায়ী বিল ভাগ" থেকে অংশ আসে */
const ELEC_AUTO_END='2026-11';
function backfillElec(st,t,fm,minSince){const ms=new Set((st.bills||[]).map(b=>b.month).filter(m=>m>=fm));for(let m=fm=='0000-00'?prevM(curM()):fm;m<=prevM(curM());m=nx(m))ms.add(m);const hasBill=m=>(st.bills||[]).some(b=>b.month==m);for(const m of[...ms].sort()){if(m<fm)continue;if(m>ELEC_AUTO_END)continue;if(minSince&&m<t.since.slice(0,7))continue;if(st.dues.some(d=>d.tid==t.id&&d.type=='elec'&&d.month==m))continue;const a=shareFor(t,m);if(a>0)st.dues.push({tid:t.id,type:'elec',month:m,amt:a,paid:0,waived:0,...(hasBill(m)?{}:{auto:1})})}}
function ap(st,o){const t=st.T[o.tid];switch(o.t){
case'tenant':{const sn=(st.sv&&st.sv[o.id])||o.since;st.T[o.id]={id:o.id,name:o.name,phone:o.phone||'',rent:o.rent,elec:o.elec||0,elecHist:[{from:o.elecFrom||'0000-00',amt:o.elec||0}],since:sn,adv:0,paid:0,waived:0,on:true};
 for(let m=sn.slice(0,7);m<=o.d.slice(0,7);m=nx(m))gen1(st,st.T[o.id],m);
 if(o.elecFrom&&(o.elec||0)>0)backfillElec(st,st.T[o.id],o.elecFrom,true);break}
case'gen':Object.values(st.T).forEach(t=>t.on&&t.since.slice(0,7)<=o.month&&gen1(st,t,o.month));break;
case'sedit':{const d=st.dues.find(x=>x.tid==o.tid&&x.type=='elec'&&x.month==o.month);if(d){d.amt=o.amt;d.ov=1;if(d.paid>d.amt){if(t)t.adv+=d.paid-d.amt;d.paid=d.amt}if(d.paid+d.waived>d.amt)d.waived=Math.max(0,d.amt-d.paid)}else if(t&&o.amt>0)st.dues.push({tid:o.tid,type:'elec',month:o.month,amt:o.amt,paid:0,waived:0,auto:1,ov:1});break}
case'tedit':{const f={...o.f};if(f.elec!==undefined){const fm=f.elecFrom||'0000-00';t.elecHist=(t.elecHist||[{from:'0000-00',amt:t.elec||0}]).filter(e=>e.from!=fm).concat({from:fm,amt:f.elec}).sort((a,b)=>a.from<b.from?-1:1);t.elec=shareFor(t,curM());if(f.elec>0)backfillElec(st,t,fm,false);delete f.elec;delete f.elecFrom}Object.assign(t,f);break}
case'arrear':{if(!t)break;const d=st.dues.find(x=>x.tid==o.tid&&x.type==o.type&&x.month=='0000-00');if(d)d.amt+=o.amt;else st.dues.push({tid:o.tid,type:o.type,month:'0000-00',amt:o.amt,paid:0,waived:0});tx(st,o,'arrear',o.amt,0,{who:t.name,tid:o.tid,cat:o.type=='rent'?'পূর্বের ভাড়া বকেয়া':'পূর্বের বিদ্যুৎ বকেয়া',note:o.note});break}
case'tarch':t.on=o.v;break;
case'tdel':t.on=!o.v;break;
case'bill':tx(st,o,'exp',o.total,-o.total,{cat:'বিদ্যুৎ বিল',auto:1,note:'মূল বিল পরিশোধ',mo:o.month});
 (st.bills=st.bills||[]).push({month:o.month,shares:o.shares});
 for(const k in o.shares){const ex=st.dues.find(d=>d.tid==k&&d.type=='elec'&&d.month==o.month&&d.auto);if(ex){if(ex.ov){delete ex.auto;continue}if(o.shares[k]>0){ex.amt=o.shares[k];delete ex.auto}else if(!ex.paid&&!ex.waived)st.dues.splice(st.dues.indexOf(ex),1);else delete ex.auto;continue}if(o.shares[k]>0)st.dues.push({tid:k,type:'elec',month:o.month,amt:o.shares[k],paid:0,waived:0})}break;
case'pay':{let left=o.amt,last=null,w=0;
 {const lst=openD(st,o.tid,o.type),order=o.m?[...lst.filter(d=>d.month==o.m),...lst.filter(d=>d.month!=o.m)]:lst;for(const d of order){const x=Math.min(left,rem(d));if(x>0){d.paid+=x;left-=x;last=d}if(left<=0)break}}
 if(o.w=='month'){const d=last||openDue(st,o.tid,o.type)[0];if(d){w=rem(d);d.waived+=w}}
 if(o.w=='all')openDue(st,o.tid,o.type).forEach(d=>{const r=rem(d);w+=r;d.waived+=r});
 if(left>0)t.adv+=left;t.paid+=o.amt;t.waived+=w;
 tx(st,o,o.type,o.amt,o.amt,{who:t.name,tid:o.tid,adv:left,note:o.note,m:o.m});
 if(w>0)tx(st,o,'waive',w,0,{who:t.name,tid:o.tid,note:o.note||'পূর্ণ পরিশোধ গণ্য'});break}
case'waive':{let left=o.amt=='all'?1e12:o.amt,w=0;
 for(const d of openDue(st,o.tid,o.type)){const x=Math.min(left,rem(d));d.waived+=x;w+=x;left-=x;if(left<=0)break}
 t.waived+=w;tx(st,o,'waive',w,0,{who:t.name,tid:o.tid,note:o.reason});break}
case'advdep':{if(!t)break;t.adv+=o.amt;tx(st,o,'inc',o.amt,o.amt,{cat:'অগ্রিম জমা',who:t.name,tid:o.tid,note:o.note,ln:'advdep'});break}
case'adv':{let left=o.amt>0?Math.min(o.amt,t.adv):t.adv,u=0;
 for(const d of openD(st,o.tid,o.type)){const x=Math.min(left,rem(d));d.paid+=x;left-=x;u+=x;if(left<=0)break}
 t.adv-=u;tx(st,o,'adv',u,0,{who:t.name,tid:o.tid});break}
case'inc':tx(st,o,'inc',o.amt,o.amt,{cat:o.cat,note:o.note,pm:o.pm});break;
case'exp':tx(st,o,'exp',o.amt,-o.amt,{cat:o.cat,note:o.note,pm:o.pm});break;
case'lend':st.loans.push({id:o.id,k:'lent',who:o.who,phone:o.phone,amt:o.amt,back:0,due:o.due,note:o.note,d:o.d});tx(st,o,'exp',o.amt,-o.amt,{cat:'ধার দেওয়া',who:o.who,note:o.note,ln:'lend'});break;
case'borrow':st.loans.push({id:o.id,k:'borrowed',who:o.who,phone:o.phone,amt:o.amt,back:0,due:o.due,note:o.note,d:o.d});tx(st,o,'inc',o.amt,o.amt,{cat:'ধার নেওয়া',who:o.who,note:o.note,ln:'borrow'});break;
case'rin':case'rout':{const l=st.loans.find(x=>x.id==o.loan);l.back+=o.amt;tx(st,o,o.t=='rin'?'inc':'exp',o.amt,o.t=='rin'?o.amt:-o.amt,{cat:o.t=='rin'?'ধার ফেরত পেয়েছি':'ধার পরিশোধ',who:l.who,note:o.note,ln:o.t});break}
}}
const live=()=>ops.filter(o=>!o.x&&o.t!='cfg').sort((a,b)=>((a.ts||0)-(b.ts||0))||(a.id<b.id?-1:a.id>b.id?1:0));
function build(){const L=live(),st={cash:set.open,T:{},dues:[],tx:[],loans:[],sv:{},bills:[],ro:{}};L.forEach(o=>{if(o.t=='tedit'&&o.f&&o.f.since)st.sv[o.tid]=o.f.since;if(o.t=='redit')st.ro[o.tid+'|'+o.month]=o.amt});L.forEach(o=>{try{ap(st,o)}catch(e){}});return st}
let _lt=0;
function mk(o){const t=Math.max(Date.now(),_lt+1);_lt=t;o.id=o.id||uid();o.ts=t;o.u=t;o.d=o.d||today();o.dirty=true;ops.push(o);touched.add(o.id);return o}
function editOp(id,patch,ch){const o=ops.find(x=>x.id==id);if(!o)return;const was={};for(const k in patch)was[k]=o[k];Object.assign(o,patch);o.h=(o.h||[]).concat({at:Date.now(),ch:ch||'edit',was});o.u=Math.max(Date.now(),o.u+1);o.dirty=true;touched.add(id);return o}
function tombOp(id,del){const o=ops.find(x=>x.id==id);if(!o)return;o.x=del?1:0;o.h=(o.h||[]).concat({at:Date.now(),ch:del?'delete':'restore'});o.u=Math.max(Date.now(),o.u+1);o.dirty=true;touched.add(id);return o}
/* ভাড়াটিয়ার নিজের সাজানো ক্রম (সব ডিভাইসে সিঙ্ক হয়) */
const ordT=a=>{const o=set.tord||[],ix=t=>{const i=o.indexOf(t.id);return i<0?1e9:i};return a.map((t,k)=>[t,k]).sort((p,q)=>(ix(p[0])-ix(q[0]))||(p[1]-q[1])).map(p=>p[0])};
function moveTord(ids,id,dir){const i=ids.indexOf(id),j=i+dir;if(i<0||j<0||j>=ids.length)return false;const a=ids.slice();[a[i],a[j]]=[a[j],a[i]];set.tord=a.concat((set.tord||[]).filter(x=>!a.includes(x)));return true}
/* ভুল করে বসানো ভাড়াটিয়া ও তার সব হিসাব মোছা (মুছে-ফেলা চিহ্ন বসে, সিঙ্কে সব ডিভাইসে মোছে) */
function purgeTenant(id){let n=0;ops.slice().forEach(o=>{if(o.x||o.t=='cfg')return;if(o.id==id||o.tid==id){tombOp(o.id,true);n++}else if(o.t=='bill'&&o.shares&&o.shares[id]!==undefined){const sh={...o.shares};delete sh[id];editOp(o.id,{shares:sh},'tenant-purge')}});return n}
function cashBreak(st){const s=k=>st.tx.filter(x=>k.includes(x.kind)).reduce((a,x)=>a+x.cash,0);return{open:set.open,inc:s(['rent','elec','inc']),exp:s(['exp']),borrow:s(['borrow']),rin:s(['rin']),lend:s(['lend']),rout:s(['rout'])}}
function applyCfg(){ops.forEach(o=>{if(o.t=='cfg'&&!o.x)set[o.k]=o.v})}
function syncCfg(){const now=Date.now();CFGK.forEach(k=>{const id='cfg:'+k,val=set[k]===undefined?null:set[k],cur=JSON.stringify(val);let o=ops.find(x=>x.id==id);if(!o){if(cur==JSON.stringify(DEFSET[k]))return;ops.push({id,t:'cfg',k,v:val,ts:now,u:now,dirty:true});touched.add(id)}else if(JSON.stringify(o.v)!==cur){o.v=JSON.parse(cur);o.u=Math.max(now,o.u+1);o.dirty=true;touched.add(id)}})}
const isInc=x=>['rent','elec','inc'].includes(x.kind);
const catOf=x=>x.kind=='rent'?'বাসা ভাড়া':x.kind=='elec'?'বিদ্যুৎ বিল আদায়':x.cat;
const allI=(st=S)=>[...new Set(['বাসা ভাড়া','বিদ্যুৎ বিল আদায়',...st.tx.filter(x=>x.kind=='inc').map(x=>x.cat)])],allE=(st=S)=>[...new Set(['বিদ্যুৎ বিল',...st.tx.filter(x=>x.kind=='exp').map(x=>x.cat)])];
const selI=(st=S)=>set.bm=='sel'&&set.fi?set.fi.filter(c=>allI(st).includes(c)):allI(st),selE=(st=S)=>set.bm=='sel'&&set.fe?set.fe.filter(c=>allE(st).includes(c)):allE(st);
const selCash=(st=S)=>{const si=selI(st),se=selE(st);return st.tx.reduce((a,x)=>a+(isInc(x)?(si.includes(catOf(x))?x.cash:0):x.kind=='exp'?(se.includes(x.cat)?x.cash:0):x.cash),set.open)};
const dueSum=(st,ty,tid)=>st.dues.filter(d=>d.type==ty&&(!tid||d.tid==tid)&&ended(d)).reduce((a,d)=>a+rem(d),0);
const loanSum=(st,k)=>st.loans.filter(l=>l.k==k).reduce((a,l)=>a+l.amt-l.back,0);
/* ===== আমার হিসাব — ব্যক্তিগত খাতা (আপডেট ২) =====
   এন্ট্রির ধরন আলাদা (p_inc, p_exp, p_lend, p_borrow, p_rin, p_rout) — বাসার হিসাব (build) এগুলো একদমই ধরে না।
   তাই দুই খাতা কখনো মিশে যায় না, আর আগের অ্যাপ সংস্করণ এগুলো দেখলে শুধু উপেক্ষা করে। */
const PT=['p_inc','p_exp','p_lend','p_borrow','p_rin','p_rout'];
const liveP=()=>ops.filter(o=>!o.x&&PT.includes(o.t)).sort((a,b)=>((a.ts||0)-(b.ts||0))||(a.id<b.id?-1:a.id>b.id?1:0));
function buildP(){const st={cash:set.popen||0,tx:[],loans:[]};
 const add=(o,kind,cash,x)=>{st.cash+=cash;st.tx.push({id:o.id,d:o.d,kind,amt:o.amt,cash,...x})};
 liveP().forEach(o=>{try{switch(o.t){
  case'p_inc':add(o,'inc',o.amt,{cat:o.cat,note:o.note,pm:o.pm});break;
  case'p_exp':add(o,'exp',-o.amt,{cat:o.cat,note:o.note,pm:o.pm});break;
  case'p_lend':st.loans.push({id:o.id,k:'lent',who:o.who,phone:o.phone,amt:o.amt,back:0,due:o.due,note:o.note,d:o.d});add(o,'lend',-o.amt,{who:o.who,note:o.note});break;
  case'p_borrow':st.loans.push({id:o.id,k:'borrowed',who:o.who,phone:o.phone,amt:o.amt,back:0,due:o.due,note:o.note,d:o.d});add(o,'borrow',o.amt,{who:o.who,note:o.note});break;
  case'p_rin':case'p_rout':{const l=st.loans.find(x=>x.id==o.loan);if(!l)break;const rin=o.t=='p_rin';l.back+=o.amt;add(o,rin?'rin':'rout',rin?o.amt:-o.amt,{who:l.who,note:o.note,loan:o.loan,k:l.k});break}
 }}catch(e){}});return st}
const pLoanSum=(st,k)=>st.loans.filter(l=>l.k==k).reduce((a,l)=>a+l.amt-l.back,0);
const P_INC=['inc','borrow','rin'],P_EXP=['exp','lend','rout'];
const pMonth=(st,m)=>{const f=g=>st.tx.filter(x=>g.includes(x.kind)&&x.d.slice(0,7)==m).reduce((a,x)=>a+x.amt,0);return{inc:f(P_INC),exp:f(P_EXP)}};
const pBreak=st=>{const s=k=>st.tx.filter(x=>x.kind==k).reduce((a,x)=>a+x.cash,0);return{open:set.popen||0,inc:s('inc'),exp:s('exp'),borrow:s('borrow'),lend:s('lend'),rin:s('rin'),rout:s('rout')}};
function runTests(){const so=ops,ss=set,sn=NOWM,res=[];
 const run=(n,l,f,o,nm)=>{ops=l.map((x,i)=>({ts:i+1,u:i+1,...x}));set={...ss,open:0,fi:null,fe:null,bm:'real',...o};NOWM=nm||'2027-01';let ok=false;try{ok=!!f(build())}catch(e){}res.push([n,ok])};
 const tn=(r,since,d)=>({id:'x',t:'tenant',name:'ক',rent:r,elec:0,since,d});
 const P=(a,w,ty)=>({id:uid(),t:'pay',type:ty||'rent',tid:'x',amt:a,d:'2026-12-02',w:w||'none'});
 const D=s=>dueSum(s,'rent','x'),W=s=>s.tx.filter(x=>x.kind=='waive').reduce((a,x)=>a+x.amt,0);
 const one=tn(1200,'2026-12-01','2026-12-01'),four=tn(375,'2026-09-01','2026-12-01');
 run('A আংশিক ভাড়া: ৫০০ দিলে বাকি ৭০০',[one,P(500)],s=>D(s)==700);
 run('B ছাড়সহ পূর্ণ: ১০০০ আদায়, মাফ ২০০, বাকি ০, ক্যাশে ১০০০',[one,P(1000,'month')],s=>D(s)==0&&W(s)==200&&s.cash==1000);
 run('C পুরোনো বকেয়া আগে: ১৫০০-১২০০=৩০০',[four,P(1200)],s=>D(s)==300&&s.dues.filter(d=>d.month<'2026-12').every(d=>rem(d)==0));
 run('D অতিরিক্ত ১৫০০ → অগ্রিম ৫০০',[tn(1000,'2026-12-01','2026-12-01'),P(1500)],s=>s.T.x.adv==500&&D(s)==0);
 run('E মোট বকেয়া মাফ: ১২০০ আদায় + ৩০০ মাফ',[four,P(1200,'all')],s=>D(s)==0&&W(s)==300&&s.cash==1200);
 run('R১ এক মাসের ভাড়া ঠিক: ১২০০ → ৮০০, বাকি ৮০০',[one,{id:'r1',t:'redit',tid:'x',month:'2026-12',amt:800}],s=>D(s)==800);
 run('R২ এক মাসের ভাড়া বাদ: ওই মাসের ভাড়া বকেয়া থাকে না',[one,{id:'r1',t:'redit',tid:'x',month:'2026-12',amt:0}],s=>D(s)==0&&!s.dues.some(d=>d.type=='rent'));
 run('R৩ ভাড়া ঠিক ৮০০ + ৫০০ আদায়: বাকি ৩০০',[one,P(500),{id:'r1',t:'redit',tid:'x',month:'2026-12',amt:800}],s=>D(s)==300);
 run('R৪ ঠিক করা ভাড়া ফেরানো (মুছে-ফেলা চিহ্ন): আগের ১২০০ ফেরে',[one,{id:'r1',t:'redit',tid:'x',month:'2026-12',amt:800,x:1}],s=>D(s)==1200);
 run('F ক্যাটাগরি ফিল্টার ২৯০০০/১৯০০০, ক্যাশ অপরিবর্তিত',[tn(12000,'2026-12-01','2026-12-01'),{id:'b',t:'bill',month:'2026-12',total:3325,shares:{x:3325},d:'2026-12-01'},P(12000),P(2000,'none','elec'),{id:'i1',t:'inc',cat:'টিউশনের বেতন',amt:10000,d:'2026-12-03'},{id:'i2',t:'inc',cat:'ব্যবসা থেকে আয়',amt:5000,d:'2026-12-03'}],s=>{const t=c=>s.tx.filter(x=>isInc(x)&&c.includes(catOf(x))).reduce((a,x)=>a+x.amt,0);return t(['বাসা ভাড়া','বিদ্যুৎ বিল আদায়','টিউশনের বেতন','ব্যবসা থেকে আয়'])==29000&&t(['বাসা ভাড়া','বিদ্যুৎ বিল আদায়','ব্যবসা থেকে আয়'])==19000&&s.cash==29000-3325});
 run('G ধার দেওয়া: ক্যাশ −৫০০০, পাওনা +৫০০০, খরচে ৫০০০ যোগ',[{id:'l',t:'lend',who:'ক',amt:5000,d:'2026-12-01'}],s=>s.cash==-5000&&loanSum(s,'lent')==5000&&s.tx.filter(x=>x.kind=='exp'&&x.cat=='ধার দেওয়া').reduce((a,x)=>a+x.amt,0)==5000&&!s.tx.some(isInc));
 run('H ধার নেওয়া: ক্যাশ +৫০০০, দেনা +৫০০০, আয়ে ৫০০০ যোগ',[{id:'l',t:'borrow',who:'ক',amt:5000,d:'2026-12-01'}],s=>s.cash==5000&&loanSum(s,'borrowed')==5000&&s.tx.filter(x=>isInc(x)&&catOf(x)=='ধার নেওয়া').reduce((a,x)=>a+x.amt,0)==5000&&!s.tx.some(x=>x.kind=='exp'));
 run('I অগ্রিম সমন্বয়: নতুন ক্যাশ ০, বাকি ৭০০',[tn(1200,'2026-11-01','2026-11-05'),P(1200),P(500),{id:'g',t:'gen',month:'2026-12'},{id:'a',t:'adv',tid:'x',type:'rent',d:'2026-12-05'}],s=>D(s)==700&&s.cash==1700&&s.T.x.adv==0);
 run('J বিদ্যুৎ বিল ৩৩২৫ একবারই খরচ; আদায়ে ক্যাশ বাড়ে',[tn(0,'2026-12-01','2026-12-01'),{id:'b',t:'bill',month:'2026-12',total:3325,shares:{x:3325},d:'2026-12-01'},P(500,'none','elec')],s=>s.cash==-2825&&dueSum(s,'elec')==2825&&s.tx.filter(x=>x.kind=='exp').length==1);
 run('K নির্বাচিত আয়-খরচ অনুযায়ী ব্যালেন্স আলাদা, প্রকৃত ক্যাশ অপরিবর্তিত',[{id:'i1',t:'inc',cat:'টিউশনের বেতন',amt:10000,d:'2026-12-03'},{id:'i2',t:'inc',cat:'ব্যবসা থেকে আয়',amt:5000,d:'2026-12-03'},{id:'e1',t:'exp',cat:'বাজার',amt:2000,d:'2026-12-03'}],s=>s.cash==13000&&selCash(s)==3000,{bm:'sel',fi:['ব্যবসা থেকে আয়'],fe:['বাজার']});
 run('L চলতি মাসের ভাড়া মাস শেষ না হওয়া পর্যন্ত বকেয়া নয়',[tn(1000,'2026-11-01','2026-12-05')],s=>D(s)==1000&&s.dues.length==2,{},'2026-12');
 run('M "সব বকেয়া মাফ" চলতি মাসের ভাড়া মাফ করে না',[tn(1000,'2026-11-01','2026-12-05'),{id:'w',t:'waive',tid:'x',type:'rent',amt:'all',reason:'t'}],s=>D(s)==0&&rem(s.dues.find(d=>d.month=='2026-12'))==1000,{},'2026-12');
 run('N মাসের মধ্যে টাকা দিলে আগে পুরোনো বকেয়া, বাকিটা চলতি মাসে',[tn(1000,'2026-11-01','2026-12-05'),P(1500)],s=>D(s)==0&&rem(s.dues.find(d=>d.month=='2026-12'))==500&&s.cash==1500,{},'2026-12');
 run('O মাসের মাঝে ওঠা: ১৬ নভেম্বর, ভাড়া ৩০০০ → প্রথম মাস ১৪ দিন = ১৪০০',[tn(3000,'2026-11-16','2026-11-16')],s=>s.dues.length==1&&s.dues[0].amt==1400&&D(s)==1400,{},'2026-12');
 run('P মাসের ১ তারিখে ওঠা → পূর্ণ মাসের ভাড়া',[tn(3000,'2026-11-01','2026-11-01')],s=>s.dues[0].amt==3000);
 run('Q ওঠার তারিখ পরে বদলালে হিসাব শুরু থেকে ঠিক হয়',[tn(1000,'2026-10-01','2026-12-05'),{id:'te',t:'tedit',tid:'x',f:{since:'2026-12-01'}}],s=>s.T.x.since=='2026-12-01'&&s.dues.length==1&&s.dues[0].month=='2026-12',{},'2027-01');
 run('R পূর্বের বকেয়া: আগে পুরোনো বকেয়া মেটে',[tn(1000,'2026-12-01','2026-12-01'),{id:'ar',t:'arrear',tid:'x',type:'rent',amt:2500,note:'অ্যাপের আগের'},P(3000)],s=>D(s)==500&&rem(s.dues.find(d=>d.month=='0000-00'))==0&&s.cash==3000);
 run('S পূর্বের বিদ্যুৎ বকেয়া গণনায় আসে, ক্যাশ/আয় বদলায় না',[tn(0,'2026-12-01','2026-12-01'),{id:'ae',t:'arrear',tid:'x',type:'elec',amt:300}],s=>dueSum(s,'elec')==300&&s.cash==0&&!s.tx.some(isInc));
 run('T সম্পূর্ণ বকেয়া মাফে পূর্বের বকেয়াও মাফ হয়',[tn(1000,'2026-12-01','2026-12-01'),{id:'ar',t:'arrear',tid:'x',type:'rent',amt:2500},{id:'w',t:'waive',tid:'x',type:'rent',amt:'all',reason:'t'}],s=>D(s)==0&&W(s)==3500);
 const bill=(id,m,x)=>({id,t:'bill',month:m,total:x,shares:{x},d:m+'-28'});
 run('U বিদ্যুৎ আদায়ে মাস বেছে নিলে সেই মাসের বিল আগে মেটে',[tn(0,'2026-10-01','2026-10-01'),bill('b1','2026-10',300),bill('b2','2026-11',300),{id:'p',t:'pay',type:'elec',tid:'x',amt:300,d:'2026-12-05',w:'none',m:'2026-11'}],s=>rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-11'))==0&&rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-10'))==300);
 run('V মাস না বাছলে পুরোনো মাসের বিল আগে মেটে (আগের নিয়ম)',[tn(0,'2026-10-01','2026-10-01'),bill('b1','2026-10',300),bill('b2','2026-11',300),{id:'p',t:'pay',type:'elec',tid:'x',amt:300,d:'2026-12-05',w:'none'}],s=>rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-10'))==0&&rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-11'))==300);
 run('W মেইন ব্যালেন্স = প্রারম্ভিক + আয় − খরচ (ধার নেওয়া আয়ে, ধার দেওয়া খরচে ধরা)',[tn(1000,'2026-12-01','2026-12-01'),{id:'p',t:'pay',type:'rent',tid:'x',amt:1000,d:'2026-12-02',w:'none'},{id:'e',t:'exp',cat:'বাজার',amt:300,d:'2026-12-03'},{id:'l',t:'lend',who:'র',amt:200,d:'2026-12-03'},{id:'b',t:'borrow',who:'ক',amt:50,d:'2026-12-03'}],s=>{const b=cashBreak(s),net=b.inc+b.exp;return b.open+b.inc+b.exp+b.borrow+b.rin+b.lend+b.rout==s.cash&&s.cash==550&&net==550},{open:0});
 run('X বিদ্যুতের অংশ মাস অনুযায়ী: ৫০০ (অক্টোবর থেকে), ৬০০ (ডিসেম্বর থেকে)',[{...tn(0,'2026-10-01','2026-10-01'),elec:500,elecFrom:'2026-10'},{id:'te',t:'tedit',tid:'x',f:{elec:600,elecFrom:'2026-12'}}],s=>{const t=s.T.x;return shareFor(t,'2026-09')==500&&shareFor(t,'2026-11')==500&&shareFor(t,'2026-12')==600&&shareFor(t,'2027-03')==600&&t.elecHist.length==2});
 run('Y ভাড়া আদায়ে মাস বেছে নিলে সেই মাস আগে মেটে',[tn(1000,'2026-10-01','2026-11-05'),{id:'p',t:'pay',type:'rent',tid:'x',amt:1000,d:'2026-12-02',w:'none',m:'2026-11'}],s=>rem(s.dues.find(d=>d.month=='2026-11'))==0&&rem(s.dues.find(d=>d.month=='2026-10'))==1000);
 run('Z ভাড়া আদায়ে "পূর্বের বকেয়া" বাছলে সেটি আগে মেটে',[tn(1000,'2026-11-01','2026-11-05'),{id:'ar',t:'arrear',tid:'x',type:'rent',amt:700},{id:'p',t:'pay',type:'rent',tid:'x',amt:700,d:'2026-12-02',w:'none',m:'0000-00'}],s=>rem(s.dues.find(d=>d.month=='0000-00'))==0&&rem(s.dues.find(d=>d.month=='2026-11'))==1000);

 const bl=(id,m,x)=>({id,t:'bill',month:m,total:1000,shares:{x:x||0},d:m+'-28'});
 const em=s=>s.dues.filter(d=>d.type=='elec').map(d=>d.month).sort().join(',');
 run('AA প্রোফাইলে পরে অংশ বসালে সেপ্টেম্বর ও অক্টোবরের বিদ্যুৎ বকেয়া নিজে বসে',[tn(0,'2026-08-01','2026-08-01'),bl('b9','2026-09'),bl('b10','2026-10'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}}],s=>em(s)=='2026-09,2026-10'&&dueSum(s,'elec','x')==800&&s.cash==-2000,{},'2026-11');
 run('AB দুইবার সম্পাদনা করলে বকেয়া দ্বিগুণ হয় না',[tn(0,'2026-08-01','2026-08-01'),bl('b9','2026-09'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}},{id:'te2',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}}],s=>em(s)=='2026-09'&&dueSum(s,'elec','x')==400,{},'2026-10');
 run('AC অংশ যে মাস থেকে, তার আগের মাসে বকেয়া আসে না',[tn(0,'2026-08-01','2026-08-01'),bl('b8','2026-08'),bl('b9','2026-09'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}}],s=>em(s)=='2026-09,2026-10',{},'2026-11');
 run('AD মাসের বিল অ্যাপে না থাকলেও সেই মাসের বকেয়া আসে (অংশ অনুযায়ী)',[tn(0,'2026-08-01','2026-08-01'),bl('b10','2026-10'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}}],s=>em(s)=='2026-09,2026-10'&&dueSum(s,'elec','x')==800,{},'2026-11');
 run('AE বসানো বকেয়া আয়/ক্যাশ বদলায় না',[tn(0,'2026-08-01','2026-08-01'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}}],s=>!s.tx.some(isInc)&&s.cash==0&&dueSum(s,'elec','x')==800,{},'2026-11');
 run('AF পরিশোধ আগে সেপ্টেম্বরে যায়',[tn(0,'2026-08-01','2026-08-01'),bl('b9','2026-09'),bl('b10','2026-10'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}},{id:'p',t:'pay',type:'elec',tid:'x',amt:400,d:'2026-12-02',w:'none'}],s=>rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-09'))==0&&rem(s.dues.find(d=>d.type=='elec'&&d.month=='2026-10'))==400,{},'2026-11');
 run('AG নতুন ভাড়াটিয়া: ওঠার আগের মাসে বকেয়া আসে না',[{id:'x',t:'tenant',name:'ক',rent:0,elec:300,elecFrom:'2026-09',since:'2026-10-01',d:'2026-10-01'},bl('b9','2026-09')],s=>em(s)=='2026-10',{},'2026-11');
 run('AH পরে মূল বিল যোগ হলে আগের বসানো বকেয়া বদলে যায়, দ্বিগুণ হয় না',[tn(0,'2026-08-01','2026-08-01'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}},bl('b9','2026-09',450)],s=>em(s)=='2026-09,2026-10'&&s.dues.find(d=>d.month=='2026-09'&&d.type=='elec').amt==450&&!s.dues.some(d=>d.auto&&d.month=='2026-09'),{},'2026-11');
 run('AI বসানো বকেয়ায় কিছু দেওয়ার পর বিল যোগ হলেও দেওয়া টাকা থাকে',[tn(0,'2026-08-01','2026-08-01'),{id:'te',t:'tedit',tid:'x',f:{elec:400,elecFrom:'2026-09'}},{id:'p',t:'pay',type:'elec',tid:'x',amt:100,d:'2026-11-02',w:'none'},bl('b9','2026-09',450)],s=>{const d=s.dues.find(d=>d.month=='2026-09'&&d.type=='elec');return d.paid==100&&rem(d)==350},{},'2026-11');
 run('AJ নভেম্বরের মূল বিল ৩৮৪৬: ক্যাশ −৩৮৪৬ একবার, ভাড়াটিয়াদের অংশ বকেয়া, বাকিটা আমার, আদায়ে বকেয়া কমে',[{...tn(0,'2026-08-01','2026-08-01'),elec:1500,elecFrom:'2026-09'},{id:'y',t:'tenant',name:'খ',rent:0,elec:1000,elecFrom:'2026-09',since:'2026-08-01',d:'2026-08-01'},{id:'b',t:'bill',month:'2026-11',total:3846,shares:{x:1500,y:1000},d:'2026-12-11'},{id:'p',t:'pay',type:'elec',tid:'x',amt:500,d:'2026-12-15',w:'none',m:'2026-11'}],s=>{const n=s.dues.filter(d=>d.type=='elec'&&d.month=='2026-11'),sum=n.reduce((a,d)=>a+d.amt,0);return s.cash==-3846+500&&s.tx.filter(x=>x.kind=='exp').length==1&&sum==2500&&3846-sum==1346&&rem(n.find(d=>d.tid=='x'))==1000&&rem(n.find(d=>d.tid=='y'))==1000&&!n.some(d=>d.auto)},{},'2026-12');
 run('AK ভুল ভাড়াটিয়া স্থায়ী মুছলে তার বকেয়া ও আদায় সব যায়, অন্যের হিসাব ও ক্যাশ ঠিক থাকে',[tn(1000,'2026-12-01','2026-12-01'),{id:'y',t:'tenant',name:'খ',rent:500,elec:0,since:'2026-12-01',d:'2026-12-01'},{id:'ar',t:'arrear',tid:'x',type:'rent',amt:2500},{id:'p1',t:'pay',type:'rent',tid:'x',amt:700,d:'2026-12-02',w:'none'},{id:'p2',t:'pay',type:'rent',tid:'y',amt:500,d:'2026-12-02',w:'none'},{id:'bb',t:'bill',month:'2026-12',total:900,shares:{x:300,y:200},d:'2026-12-28'}],s=>{const n=purgeTenant('x');const r=build();return n==3&&!r.T.x&&r.T.y&&dueSum(r,'rent','y')==0&&r.cash==500-900&&!r.dues.some(d=>d.tid=='x')&&!(ops.find(o=>o.id=='bb').shares.x!==undefined)&&ops.find(o=>o.id=='bb').shares.y==200});
 run('AL ক্রম সাজানো: নতুন/অসাজানো নাম শেষে, সরালে ক্রম বদলায়',[tn(1,'2026-12-01','2026-12-01'),{id:'y',t:'tenant',name:'খ',rent:1,elec:0,since:'2026-12-01',d:'2026-12-01'},{id:'z',t:'tenant',name:'গ',rent:1,elec:0,since:'2026-12-01',d:'2026-12-01'}],s=>{const ids=()=>ordT(Object.values(build().T)).map(t=>t.id).join('');const a=ids();set.tord=[];moveTord(['x','y','z'],'z',-1);const b=ids();moveTord(['x','z','y'],'x',1);const c2=ids();return a=='xyz'&&b=='xzy'&&c2=='zxy'&&!moveTord(['z','x','y'],'z',-1)});

 run('AM ধার ফেরত: পাওয়া → আয়, দেওয়া → খরচ; ক্যাশ ও ধার-হিসাব ঠিক',[{id:'l1',t:'lend',who:'ক',amt:1000,d:'2026-12-01'},{id:'b1',t:'borrow',who:'খ',amt:500,d:'2026-12-01'},{id:'r1',t:'rin',loan:'l1',amt:400,d:'2026-12-02'},{id:'r2',t:'rout',loan:'b1',amt:200,d:'2026-12-02'}],s=>{const I=s.tx.filter(isInc).reduce((a,x)=>a+x.amt,0),E=s.tx.filter(x=>x.kind=='exp').reduce((a,x)=>a+x.amt,0),b=cashBreak(s);return I==900&&E==1200&&s.cash==-300&&loanSum(s,'lent')==600&&loanSum(s,'borrowed')==300&&b.open+b.inc+b.exp==-300});
 run('AN অগ্রিম জমা ৮০০ → ক্যাশ +৮০০, অগ্রিম ৮০০; ৩০০ সমন্বয় → বাকি ৭০০, ক্যাশ অপরিবর্তিত',[tn(1000,'2026-12-01','2026-12-01'),{id:'ad',t:'advdep',tid:'x',amt:800,d:'2026-12-02'},{id:'aj',t:'adv',tid:'x',type:'rent',amt:300,d:'2026-12-03'}],s=>s.cash==800&&s.T.x.adv==500&&D(s)==700&&s.tx.some(x=>x.ln=='advdep'&&x.cat=='অগ্রিম জমা'&&x.amt==800));
 run('AO সমন্বয়ে অগ্রিমের বেশি দিলে অগ্রিম যতটুকু ততটুকুই',[tn(1000,'2026-12-01','2026-12-01'),{id:'ad',t:'advdep',tid:'x',amt:800,d:'2026-12-02'},{id:'aj',t:'adv',tid:'x',type:'rent',amt:5000,d:'2026-12-03'}],s=>s.T.x.adv==0&&D(s)==200&&s.cash==800);
 run('AP পুরোনো স্থির অংশ: স্বয়ংক্রিয় বরাদ্দ নভেম্বর পর্যন্তই, ডিসেম্বরে আর বসে না',[{id:'x',t:'tenant',name:'ক',rent:0,elec:100,elecFrom:'2026-10',since:'2026-10-01',d:'2026-12-01'}],s=>s.dues.filter(d=>d.type=='elec').map(d=>d.month).join()=='2026-10,2026-11');

 const pr=(n,l,f,o)=>{ops=l.map((x,i)=>({ts:i+1,u:i+1,d:'2026-12-05',...x}));set={...ss,open:0,popen:0,...o};let ok=false;try{ok=!!f(buildP(),build())}catch(e){}res.push([n,ok])};
 pr('P১ ব্যক্তিগত আয় ৫০০০, খরচ ১২০০ → ব্যালেন্স ৩৮০০',[{id:'a',t:'p_inc',cat:'বেতন',amt:5000},{id:'b',t:'p_exp',cat:'বাজার',amt:1200}],p=>p.cash==3800&&pMonth(p,'2026-12').inc==5000&&pMonth(p,'2026-12').exp==1200);
 pr('P২ প্রারম্ভিক ব্যালেন্স ব্যক্তিগত খাতায় যোগ হয়, বাসার ক্যাশে নয়',[{id:'a',t:'p_inc',cat:'বেতন',amt:100}],(p,h)=>p.cash==1100&&h.cash==0,{popen:1000});
 pr('P৩ ব্যক্তিগত এন্ট্রি বাসার ক্যাশ/লেনদেন/ধারে একদমই ঢোকে না',[{id:'a',t:'p_inc',cat:'ক',amt:900},{id:'b',t:'p_exp',cat:'খ',amt:100},{id:'l',t:'p_lend',who:'র',amt:50},{id:'m',t:'p_borrow',who:'স',amt:70}],(p,h)=>h.cash==0&&h.tx.length==0&&h.loans.length==0&&p.tx.length==4,{open:0});
 pr('P৪ বাসার এন্ট্রি ব্যক্তিগত খাতায় ঢোকে না',[{id:'a',t:'inc',cat:'ক',amt:900},{id:'b',t:'lend',who:'র',amt:50}],(p,h)=>p.cash==0&&p.tx.length==0&&h.cash==850);
 pr('P৫ ধার দেওয়া: ক্যাশ −৫০০০, পাওনা +৫০০০; মাসের খরচে ৫০০০ যোগ হয়',[{id:'l',t:'p_lend',who:'র',amt:5000}],p=>p.cash==-5000&&pLoanSum(p,'lent')==5000&&pMonth(p,'2026-12').exp==5000&&pMonth(p,'2026-12').inc==0);
 pr('P৬ ধার নেওয়া: ক্যাশ +৩০০০, দেনা +৩০০০; মাসের আয়ে ৩০০০ যোগ হয়',[{id:'l',t:'p_borrow',who:'স',amt:3000}],p=>p.cash==3000&&pLoanSum(p,'borrowed')==3000&&pMonth(p,'2026-12').inc==3000&&pMonth(p,'2026-12').exp==0);
 pr('P৭ ধার ফেরত: পাওয়া → ক্যাশ +, দেওয়া → ক্যাশ −, ধার-হিসাব ঠিক',[{id:'l1',t:'p_lend',who:'ক',amt:1000},{id:'b1',t:'p_borrow',who:'খ',amt:500},{id:'r1',t:'p_rin',loan:'l1',amt:400},{id:'r2',t:'p_rout',loan:'b1',amt:200}],p=>p.cash==-300&&pLoanSum(p,'lent')==600&&pLoanSum(p,'borrowed')==300&&p.loans.find(l=>l.id=='l1').back==400);
 pr('P৮ ব্যালেন্স ব্রেকডাউন যোগফল মেলে',[{id:'a',t:'p_inc',cat:'ক',amt:900},{id:'b',t:'p_exp',cat:'খ',amt:100},{id:'l',t:'p_lend',who:'র',amt:50},{id:'m',t:'p_borrow',who:'স',amt:70},{id:'r',t:'p_rin',loan:'l',amt:20}],p=>{const b=pBreak(p);return b.open+b.inc+b.exp+b.borrow+b.lend+b.rin+b.rout==p.cash&&p.cash==840},{popen:0});
 pr('P৯ মোছা (x=1) এন্ট্রি হিসাবে আসে না; ধার মুছলে তার ফেরতও হিসাবে আসে না',[{id:'l',t:'p_lend',who:'র',amt:1000,x:1},{id:'r',t:'p_rin',loan:'l',amt:300},{id:'a',t:'p_inc',cat:'ক',amt:10}],p=>p.cash==10&&p.loans.length==0);
 pr('P১০ বাসার "প্রারম্ভিক ব্যালেন্স" ও ব্যক্তিগত আলাদা থাকে',[],(p,h)=>p.cash==700&&h.cash==2000,{open:2000,popen:700});
 ops=so;set=ss;NOWM=sn;return res}
