/* আমার হিসাব — Service Worker (অফলাইন)। ফাইল বদলালে V বাড়ান। */
importScripts('core.js','db.js','sync.js');
const V='amar-hishab-v1.0.0-u2d';
const SHELL=['./','index.html','style.css','config.js','core.js','db.js','sync.js','ui.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/(^|\.)script\.google\.com$|googleusercontent\.com$/.test(u.hostname))return;
 if(u.origin===location.origin){e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>hit);return hit||net}).then(x=>x||caches.match('index.html')));return}
 if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{c.put(r,res.clone());return res}).catch(()=>hit))))}});

/* ব্যাকগ্রাউন্ড সিঙ্ক: অফলাইনে এন্ট্রি দিয়ে অ্যাপ বন্ধ করলেও ইন্টারনেট ফিরলে ব্রাউজার এটি চালায় (Chrome/Android)। */
self.addEventListener('sync',e=>{if(e.tag==='ah-sync')e.waitUntil(bgSync())});
async function bgSync(){ops=await dbAll();(await dbMetaAll()).forEach(r=>meta[r.k]=r.v);applyCfg();if(!meta.cfg)return;const ok=await syncNow();if(!ok)throw new Error(SY.err||'sync failed')}
