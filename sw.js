// Service worker: fast repeat visits and offline support. Also handles notification clicks.
const V='mir4-v74',SHELL=['./','index.html','classes.html','guide.html','changelog.html','shop.html','shop.js?v=1','offline.html','manifest.json',
'icons/ui/listed.svg','nav.js?v=34','age.js?v=7','strength.js?v=2','premium.js?v=37','share.js?v=15','icons/ui/share.svg','trend.js?v=3','wemix1h.js?v=6','wemixlive.js?v=1','wemixhist.js?v=3','history.js?v=12','power.js?v=15','top20.js?v=55','boss.js?v=20','soldsearch.js?v=9',
'icons/banner-m.jpg?v=1','icons/app-192.png?v=4','icons/spirit-header.png?v=6','icons/spirit-head-chunryu.png?v=6','icons/spirit-head-rabbit.png?v=6','icons/spirit-head-haeryeong.png?v=6','icons/spirit-head-haeryu.png?v=6','icons/spirit-head-fox.png?v=6','icons/spirit-head-tiger.png?v=6','icons/spirit-head-eagle.png?v=6','icons/spirit-head-dragon.png?v=6','icons/spirit-head-angel.png?v=6','icons/spirit-head-fire.png?v=6','icons/spirit-head-hydra.png?v=6','icons/spirit-head-cat.png?v=6'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('mir4-')&&k!==V&&k!==V+'-data').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const isData=u=>u.pathname.endsWith('.json');
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin){if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(swr(r,V));return}
 if(isData(u)){e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V+'-data').then(x=>x.put(u.origin+u.pathname,c))}return res}).catch(()=>caches.open(V+'-data').then(x=>x.match(u.origin+u.pathname)).then(m=>m||new Response('{}',{headers:{'Content-Type':'application/json'}}))));return}
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('offline.html'))));return}
 e.respondWith(swr(r,V))});
function swr(r,v){return caches.open(v).then(c=>c.match(r).then(m=>{const n=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>m);return m||n}))}
