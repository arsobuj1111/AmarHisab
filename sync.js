/* সিঙ্ক ইঞ্জিন — Google Apps Script + Google Sheet */
const SY={busy:false,err:'',merged:0};
let _rt=null;
let meta={seq:0,last:0,dev:'',cfg:null,init:false,pin:null,conf:[]},_st=null;
const ERR={unauthorized:'সিঙ্ক কী ভুল',key_not_set:'Code.gs-এ ACCESS_KEY বসানো হয়নি',busy:'সার্ভার ব্যস্ত, একটু পরে চেষ্টা করুন',bad_json:'অনুরোধ ভুল',bad_action:'অনুরোধ ভুল'};
const pending=()=>ops.filter(o=>o.dirty).length;
const strip=o=>{const c={...o};delete c.dirty;return c};
const cmpo=o=>{const c=strip(o);delete c.su;delete c.bu;return JSON.stringify(c)};
const paint=()=>{if(typeof paintSync=='function')paintSync()};
const okUrl=u=>/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)||/^http:\/\/localhost:\d+\//.test(u);
async function api(body){if(!meta.cfg)throw new Error('সিঙ্ক সেটআপ হয়নি');let r;
 try{r=await fetch(meta.cfg.u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key:meta.cfg.k,...body}),redirect:'follow'})}catch(e){throw new Error('ইন্টারনেট/সার্ভারে পৌঁছানো যায়নি')}
 if(!r.ok)throw new Error('সার্ভার HTTP '+r.status);let j;try{j=await r.json()}catch(e){throw new Error('সার্ভারের উত্তর বোঝা যায়নি — URL ঠিক আছে?')}
 if(!j.ok){const e=new Error(ERR[j.error]||j.error||'সার্ভার ত্রুটি');e.code=j.error;throw e}return j}
function logConf(l,r,w){meta.conf=[{at:Date.now(),id:l.id,t:l.t,w},...(meta.conf||[])].slice(0,20)}
function mergeRemote(arr){const m=new Map(ops.map(o=>[o.id,o]));let n=0;
 for(const r of arr){const l=m.get(r.id);
  if(!l){const c={...r,dirty:false,su:r.u};ops.push(c);m.set(c.id,c);touched.add(c.id);n++}
  else if(r.u>l.u){if(l.dirty&&cmpo(l)!==cmpo(r))logConf(l,r,'remote');Object.keys(l).forEach(k=>delete l[k]);Object.assign(l,r,{dirty:false,su:r.u});touched.add(l.id);n++}
  }
 applyCfg();return n}
async function syncNow(){if(!meta.cfg||SY.busy)return false;
 if(typeof navigator!=='undefined'&&navigator.onLine===false){SY.err='অফলাইন — ইন্টারনেট এলে সিঙ্ক হবে';paint();return false}
 SY.busy=true;SY.err='';SY.fatal=false;SY.merged=0;paint();let ok=false;
 try{for(let g=0;g<400;g++){const dirty=ops.filter(o=>o.dirty).slice(0,200),sent=new Map(dirty.map(o=>[o.id,o.u]));
   const j=await api({action:'sync',since:meta.seq,dev:meta.dev,ops:dirty.map(o=>({...strip(o),bu:o.su===undefined?0:o.su}))});
   if(j.skipped)throw new Error('কিছু এন্ট্রি সার্ভারে নেওয়া যায়নি ('+j.skipped+'টি)');
   (j.conflicts||[]).forEach(c=>logConf({id:c.id,t:(ops.find(o=>o.id==c.id)||{}).t},null,c.winner));
   SY.merged+=mergeRemote(j.ops||[]);
   const m=new Map(ops.map(o=>[o.id,o]));dirty.forEach(o=>{const c=m.get(o.id);if(c&&c.dirty&&c.u===sent.get(o.id)){c.dirty=false;c.su=c.u}if(c)touched.add(c.id)});
   meta.seq=j.seq;if(j.bk)meta.bk=j.bk;if(j.ver)meta.sv=j.ver;metaSave();await flush();
   if(!j.more&&!ops.some(o=>o.dirty))break;if(!j.more&&!dirty.length)break}
  meta.last=Date.now();ok=true}
 catch(e){SY.err=e.message;SY.fatal=e.code=='unauthorized'||e.code=='key_not_set'}
 finally{SY.busy=false;metaSave();await flush();paint();if(ok&&SY.merged&&typeof onSynced=='function')onSynced(SY.merged);if(!ok&&!SY.fatal&&typeof setTimeout=='function'&&typeof document!='undefined'&&navigator.onLine!==false){clearTimeout(_rt);_rt=setTimeout(()=>syncNow(),30000)}}
 return ok}
async function connect(u,k){if(!okUrl(u))throw new Error('URL সঠিক নয় (https://script.google.com/macros/s/.../exec হতে হবে)');if(!k)throw new Error('সিঙ্ক কী দিন');
 const old=meta.cfg;meta.cfg={u,k};try{const j=await api({action:'ping'});if(j.bk)meta.bk=j.bk;if(j.version)meta.sv=j.version}catch(e){meta.cfg=old;throw e}
 /* সার্ভারের URL বদলালে (বা প্রথমবার) এই ডিভাইসের সব এন্ট্রি নতুন সার্ভারে পাঠানো ও সব ডেটা নতুন করে আনা হয় — আগের সার্ভারের seq মনে রাখলে নতুন সার্ভারের ডেটা আসত না, আর আগে-সিঙ্ক-হওয়া এন্ট্রি নতুন সার্ভারে যেত না */
 if(meta.url!==u){meta.url=u;meta.seq=0;ops.forEach(o=>{o.dirty=true;touched.add(o.id)})}
 if(!meta.dev)meta.dev=uid();metaSave();return true}
const encCode=()=>btoa(unescape(encodeURIComponent(JSON.stringify(meta.cfg))));
function decCode(s){try{const j=JSON.parse(decodeURIComponent(escape(atob(s.trim()))));if(j.u&&j.k)return j}catch(e){}return null}
const driveBackup=()=>api({action:'backup'});
function exportData(){return{app:'amar-hishab',v:1,at:new Date().toISOString(),ops:ops.map(strip)}}
function importOps(arr){const m=new Map(ops.map(o=>[o.id,o]));let n=0;for(const r of arr){if(!r||!r.id||typeof r.u!=='number')continue;const l=m.get(r.id);if(!l){const c={...r,dirty:true};ops.push(c);m.set(c.id,c);touched.add(c.id);n++}else if(r.u>l.u){Object.keys(l).forEach(k=>delete l[k]);Object.assign(l,r,{dirty:true});touched.add(l.id);n++}}applyCfg();return n}
