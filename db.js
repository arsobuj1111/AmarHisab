/* IndexedDB — অফলাইন লোকাল ডাটাবেস */
let _db=null;
const idb=()=>_db?Promise.resolve(_db):new Promise((res,rej)=>{const r=indexedDB.open('amarhishab',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('ops',{keyPath:'id'});d.createObjectStore('meta',{keyPath:'k'})};r.onsuccess=()=>{_db=r.result;res(_db)};r.onerror=()=>rej(r.error)});
const tx_=(st,mode,f)=>idb().then(d=>new Promise((res,rej)=>{const t=d.transaction(st,mode),r=f(t.objectStore(st));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}));
const dbAll=()=>tx_('ops','readonly',s=>s.getAll());
const dbPut=a=>tx_('ops','readwrite',s=>{a.forEach(o=>s.put(o))});
const dbMetaAll=()=>tx_('meta','readonly',s=>s.getAll());
const dbMetaPut=(k,v)=>tx_('meta','readwrite',s=>s.put({k,v}));
const dbWipe=()=>idb().then(d=>new Promise((res,rej)=>{const t=d.transaction(['ops','meta'],'readwrite');t.objectStore('ops').clear();t.objectStore('meta').clear();t.oncomplete=res;t.onerror=()=>rej(t.error)}));
async function flush(){if(!touched.size)return;const ids=[...touched];touched.clear();const m=new Map(ops.map(o=>[o.id,o]));try{await dbPut(ids.map(i=>m.get(i)).filter(Boolean))}catch(e){ids.forEach(i=>touched.add(i));SY.err='স্টোরেজ ত্রুটি: '+e.message}}
function metaSave(){try{Object.keys(meta).forEach(k=>dbMetaPut(k,meta[k]))}catch(e){}}
