/* MIR4 Shop browser: catalog from data/shop_catalog.json, cart + budget in localStorage */
(function(){
const $=s=>document.querySelector(s);
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let CAT=null,BX=[],BY={};
let cart=LS('mir4shop_cart',{}),budget=LS('mir4shop_budget',{}),ign=LS('mir4shop_ign',false);
const S={view:'shop',tab:0,q:'',avail:'all',opo:false,pmin:'',pmax:'',sort:'def'};
const SYM={USD:'$'};
const cur=b=>b.currency||CAT.currency||'USD';
const money=(n,c)=>{const s=(SYM[c||'USD']||'');const t=Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});return SYM[c||'USD']?s+t:t+' '+c};
const num=n=>Number(n).toLocaleString('en-US');
const rem=b=>{if(b.sold_out&&!ign)return 0;if(b.limit_max==null)return b.sold_out?0:99;return ign?b.limit_max:Math.max(0,b.limit_max-(b.purchased||0))};
const hasLimit=b=>b.limit_max!=null;
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 10V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><rect x="3" y="10" width="18" height="9" rx="1.5"/><path d="M10 13h4v3h-4z"/></svg>';
const pic=b=>b.image?`<img src="img/shop/${esc(b.id)}.webp" alt="" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=ph>${ICON.replace(/"/g,"&quot;")}<span>No picture yet</span></div>'">`:`<div class="ph">${ICON}<span>No picture yet</span></div>`;
const endTxt=b=>{const t=b.time_left||'';let m=t.match(/ends ~(.+?)\)/);if(m)return 'Ends ~'+m[1];m=t.match(/^Monthly refresh\s+(.+)$/i);if(m)return 'Refreshes '+m[1];return t};
const lvl=b=>b.level_req?'Lv. '+b.level_req+'+':'';
function limTxt(b){if(hasLimit(b)){const r=rem(b);return (b.limit_type||'Limit').replace('Level requirement','Limit')+' '+b.limit_max+' · '+(b.sold_out&&!ign?'sold out':r+' left')}
 if(b.limit_type==='Level requirement')return b.level_req?'Needs Lv. '+b.level_req+', limit not read':'Limit not read';return 'Limit not shown'}
/* merge repeated lines (Gold appears twice for 1+1 boxes) */
function lines(b){if(!b.contents)return null;const m=new Map();b.contents.forEach(c=>{const o=m.get(c.item)||{item:c.item,qty:0,parts:[]};o.qty+=c.qty;o.parts.push(c.qty);m.set(c.item,o)});return [...m.values()]}
function totals(list){const m=new Map();let unknown=0;list.forEach(([b,q])=>{const L=lines(b);if(!L){unknown+=q;return}L.forEach(l=>m.set(l.item,(m.get(l.item)||0)+l.qty*q))});
 const a=[...m.entries()].sort((x,y)=>(x[0]==='Gold'?-1:y[0]==='Gold'?1:0)||x[0].localeCompare(y[0]));return {items:a,unknown}}
function costs(list){const c={};list.forEach(([b,q])=>{c[cur(b)]=(c[cur(b)]||0)+Math.round(b.price_usd*100)*q});Object.keys(c).forEach(k=>c[k]/=100);return c}
const costTxt=c=>Object.keys(c).map(k=>money(c[k],k)).join(' + ')||money(0,'USD');
/* cart */
function cartList(){const o=[];let changed=false;Object.keys(cart).forEach(id=>{const b=BY[id];if(!b){delete cart[id];changed=true;return}const mx=rem(b);let q=cart[id];if(q>mx){q=mx;changed=true}if(q<=0){delete cart[id];changed=true;return}cart[id]=q;o.push([b,q])});if(changed)SV('mir4shop_cart',cart);return o}
function setCart(id,q){const b=BY[id];q=Math.min(q,rem(b));if(q<=0)delete cart[id];else cart[id]=q;SV('mir4shop_cart',cart)}
/* filters */
function match(b,q){if(!q)return null;const w=q.toLowerCase().trim();const hit=[];(b.contents||[]).forEach(c=>{if(c.item.toLowerCase().includes(w))hit.push(c.item)});const nm=b.name.toLowerCase().includes(w);return (hit.length||nm)?{items:[...new Set(hit)],nm}:false}
function visible(){let L=BX.slice();const q=S.q.trim();const info={};
 if(q){L=L.filter(b=>match(b,q));}else L=L.filter(b=>b.tab===CAT.tabs[S.tab]);
 if(S.avail==='av')L=L.filter(b=>!(b.sold_out&&!ign));else if(S.avail==='so')L=L.filter(b=>b.sold_out);
 if(S.opo)L=L.filter(b=>b.one_plus_one);
 if(S.pmin!=='')L=L.filter(b=>b.price_usd>=+S.pmin);if(S.pmax!=='')L=L.filter(b=>b.price_usd<=+S.pmax);
 if(S.sort==='lo')L.sort((a,b)=>a.price_usd-b.price_usd);else if(S.sort==='hi')L.sort((a,b)=>b.price_usd-a.price_usd);
 return L}
/* views */
function card(b,q){const so=b.sold_out&&!ign;const m=q?match(b,q):null;const inc=cart[b.id];
 const tags=(b.badge?`<span class="tg ${b.badge.toLowerCase()}">${esc(b.badge)}</span>`:'')+(b.one_plus_one?`<span class="tg opo">1+1${b.one_plus_one_inferred?'*':''}</span>`:'')+(b.sold_out?'<span class="tg sold">SOLD OUT</span>':'');
 let hl='';if(m){const parts=m.items.map(it=>{const l=lines(b).find(x=>x.item===it);return esc(it)+' x'+num(l.qty)});hl=`<div class="mt hl">${parts.length?'Has '+parts.join(', '):'Matches the box name'}</div>`}
 return `<button class="bx${so?' so':''}${inc?' cin':''}" data-id="${esc(b.id)}"><div class="pic">${pic(b)}<div class="bd">${tags}</div>${inc?`<span class="inc">${inc}x in cart</span>`:''}</div><div class="bi"><div class="bn">${esc(b.name)}</div><div class="pr">${money(b.price_usd,cur(b))}</div><div class="mt">${esc(limTxt(b))}${lvl(b)&&hasLimit(b)?' · '+lvl(b):''}</div><div class="mt">${esc(endTxt(b))}</div>${q?`<div class="mt">${esc(b.tab)}</div>`:''}${hl}${b.contents_known===false?'<div class="mt">Contents not captured yet</div>':''}</div></button>`}
function shopView(){const q=S.q.trim();const L=visible();
 const tabs=CAT.tabs.map((t,i)=>{const n=BX.filter(b=>b.tab===t).length;return `<button data-t="${i}" class="${!q&&S.tab===i?'on':''}">${esc(t)}<small>${n}</small></button>`}).join('');
 const chip=(k,l,on)=>`<button class="chip${on?' on':''}" data-f="${k}">${l}</button>`;
 let h=`<div class="sbox${q?' has':''}"><input id="q" type="text" enterkeyhint="search" list="itl" placeholder="Search an item, e.g. Noirsoul Herb" value="${esc(S.q)}" autocomplete="off"><button id="qx" aria-label="Clear search">&times;</button></div><datalist id="itl">${[...new Set(BX.flatMap(b=>(b.contents||[]).map(c=>c.item)))].sort().map(i=>`<option value="${esc(i)}">`).join('')}</datalist>`;
 h+=`<div class="tabs" id="tabs"${q?' style="opacity:.45"':''}>${tabs}</div>`;
 h+=`<div class="fl">${chip('av-all','All',S.avail==='all')}${chip('av-av','Available',S.avail==='av')}${chip('av-so','Sold out',S.avail==='so')}${chip('opo','1+1 only',S.opo)}<input class="num" id="pmin" inputmode="decimal" placeholder="Min $" value="${esc(S.pmin)}" aria-label="Min price"><input class="num" id="pmax" inputmode="decimal" placeholder="Max $" value="${esc(S.pmax)}" aria-label="Max price"><select id="sort" aria-label="Sort"><option value="def"${S.sort==='def'?' selected':''}>Shop order</option><option value="lo"${S.sort==='lo'?' selected':''}>Price low to high</option><option value="hi"${S.sort==='hi'?' selected':''}>Price high to low</option></select></div>`;
 h+=`<div class="fl"><label><input type="checkbox" id="ign"${ign?' checked':''}> Ignore Juan's purchase counts (use full limits)</label></div>`;
 if(q){const unk=BX.filter(b=>b.contents_known===false&&!match(b,q)).length;h+=`<div class="info"><b>${L.length}</b> box${L.length==1?'':'es'} match "${esc(q)}" across all sections.${unk?` ${unk} other box${unk==1?' has':'es have'} contents not captured yet, so they may also contain it.`:''}</div>`}
 else{const t=CAT.tabs[S.tab];const all=BX.filter(b=>b.tab===t);const so=all.filter(b=>b.sold_out).length;h+=`<div class="info"><b>${L.length}</b> of ${all.length} boxes shown${so?`, ${so} sold out`:''}.</div>`}
 h+=L.length?`<div class="grid">${L.map(b=>card(b,q)).join('')}</div>`:'<div class="em">No boxes match. Try clearing a filter.</div>';return h}
function lineRow(b,q){return `<div class="ln" data-id="${esc(b.id)}"><div class="pic">${pic(b)}</div><div><div class="nm" data-open="${esc(b.id)}">${esc(b.name)}</div><div class="mt">${money(b.price_usd,cur(b))} each${hasLimit(b)?' · max '+rem(b):''}</div><div class="sub"><span class="st"><button data-d="-1" aria-label="Less">&minus;</button><span>${q}</span><button data-d="1" aria-label="More"${q>=rem(b)?' disabled':''}>+</button></span><button class="rm" data-rm="1">Remove</button></div></div><div class="lp">${money(b.price_usd*q,cur(b))}</div></div>`}
function itemTable(L,title){const T=totals(L);if(!T.items.length&&!T.unknown)return '';return `<div class="h4">${title}</div><table class="ct">${T.items.map(([i,q])=>`<tr><td>${esc(i)}</td><td>${num(q)}</td></tr>`).join('')}</table>${T.unknown?`<div class="info" style="margin-top:6px">${T.unknown} box${T.unknown==1?'':'es'} in the cart ${T.unknown==1?'has':'have'} contents not captured yet, so ${T.unknown==1?'it is':'they are'} not counted here.</div>`:''}`}
function cartView(){const L=cartList();if(!L.length)return `<div class="em">Your cart is empty. Open a box in the Shop tab and tap Add to cart.</div>`;
 const n=L.reduce((a,[,q])=>a+q,0);
 return `<div class="two"><div>${L.map(([b,q])=>lineRow(b,q)).join('')}<div class="act"><button class="btn g" id="clr">Clear cart</button><button class="btn g" id="cpy">Copy list</button></div></div><div><div class="sum"><div class="mt">${n} box${n==1?'':'es'} in cart</div><div class="big">${costTxt(costs(L))}</div>${budgetLine(L)}</div>${itemTable(L,'Everything you get')}</div></div>`}
function budgetLine(L){const c=costs(L);const ks=Object.keys(budget).filter(k=>budget[k]!==''&&budget[k]!=null&&!isNaN(budget[k]));if(!ks.length)return '';return ks.map(k=>{const r=Math.round((budget[k]-(c[k]||0))*100)/100;return `<div class="mt ${r<0?'bad':'ok'}">${r<0?'Over budget by '+money(-r,k):money(r,k)+' left of '+money(budget[k],k)}</div>`}).join('')}
function budgetView(){const L=cartList();const c=costs(L);const curs=[...new Set(BX.map(cur))];
 let h=`<div class="two"><div><div class="info">Enter what you have to spend. Add boxes in the Shop tab and the planner shows what is left.</div>`;
 h+=curs.map(k=>`<div class="row2"><label for="bg-${k}">Available ${k==='USD'?'cash (USD)':esc(k)}</label><input class="fin" id="bg-${k}" data-cur="${k}" inputmode="decimal" placeholder="0.00" value="${budget[k]==null?'':esc(budget[k])}"></div>`).join('');
 h+=curs.map(k=>{const b=budget[k];const spent=c[k]||0;const has=b!==''&&b!=null&&!isNaN(b)&&+b>0;const r=has?Math.round((b-spent)*100)/100:null;const pct=has?Math.min(100,spent/b*100):0;
  return `<div class="sum"><div class="mt">${k} planner</div><div class="mt">Cart total ${money(spent,k)}</div>${has?`<div class="big ${r<0?'bad':'ok'}">${r<0?'Over by '+money(-r,k):money(r,k)+' left'}</div><div class="pbar${r<0?' over':''}"><i style="width:${pct}%"></i></div><div class="mt">${Math.round(spent/b*100)}% of ${money(b,k)} used</div>`:'<div class="mt">Enter an amount above to see what is left.</div>'}</div>`}).join('');
 h+=`</div><div><div class="h4" style="margin-top:0">In your plan (${L.length})</div>${L.length?L.map(([b,q])=>lineRow(b,q)).join(''):'<div class="em">Nothing added yet. Go to the Shop tab.</div>'}</div></div>`;return h}
/* sheet */
let openId=null,sq=1;
function sheet(id){const b=BY[id];if(!b)return;openId=id;const mx=rem(b);sq=cart[id]||(mx>0?(hasLimit(b)?mx:1):1);if(mx>0)sq=Math.min(sq,mx);drawSheet();$('#sh').classList.add('show');document.body.style.overflow='hidden'}
function drawSheet(){const b=BY[openId],mx=rem(b),L=lines(b);const q=Math.min(sq,Math.max(mx,1));sq=q;const inC=cart[b.id];
 const tags=(b.badge?`<span class="tg ${b.badge.toLowerCase()}">${esc(b.badge)}</span> `:'')+(b.one_plus_one?`<span class="tg opo">1+1${b.one_plus_one_inferred?'*':''}</span> `:'')+(b.sold_out?'<span class="tg sold">SOLD OUT</span>':'');
 let h=`<div class="sp"><div class="pic">${pic(b)}</div><div><h3>${esc(b.name)}</h3><div>${tags}</div><div class="pr" style="margin-top:4px">${money(b.price_usd,cur(b))}</div></div></div>`;
 h+=`<div class="kv"><span>Section <b>${esc(b.tab)}</b></span><span>${esc(limTxt(b))}</span>${b.purchased!=null&&hasLimit(b)?`<span>Juan bought <b>${b.purchased}</b></span>`:''}${lvl(b)?`<span><b>${lvl(b)}</b> needed</span>`:''}</div>`;
 h+=`<div class="kv"><span>${esc(b.time_left||'End date not captured')}</span></div>`;
 if(b.one_plus_one_inferred)h+=`<div class="info">* 1+1 inferred from the doubled Gold line. The badge was not seen.</div>`;
 if(b.price_greyed)h+=`<div class="info">The price shows grey in game.</div>`;
 h+=`<div class="h4">Contents per box</div>`;
 if(!L)h+=`<div class="unk">Contents not captured yet.${b.note&&/partly off/.test(b.note)?' This tile was partly off screen in the screenshot.':''}</div>`;
 else h+=`<table class="ct">${L.map((l,i)=>`<tr${l.parts.length>1?' class="m"':''}><td>${esc(l.item)}${l.parts.length>1?`<small>${l.parts.map(num).join(' + ')} (2nd line is the 1+1 bonus)</small>`:''}</td><td>${num(l.qty)}</td></tr>`).join('')}</table>`;
 h+=`<div class="h4">Buy</div><div class="act"><span class="st"><button id="sm" aria-label="Less"${q<=1?' disabled':''}>&minus;</button><span id="sqv">${q}x</span><button id="sp" aria-label="More"${q>=mx?' disabled':''}>+</button></span>`;
 if(hasLimit(b)&&mx>1)h+=`<button class="btn g" id="smax">Max (${mx}x)</button>`;
 h+=mx<=0?'<button class="btn" disabled>Sold out</button>':`<button class="btn" id="sadd">${inC?'Update cart ('+q+'x)':'Add to cart'}</button>`;
 if(inC)h+=`<button class="btn g" id="srm">Remove</button>`;h+=`</div>`;
 if(mx<=0)h+=`<div class="info">Sold out for Juan's character. Tick "Ignore Juan's purchase counts" in the Shop tab to plan with the full limit.</div>`;
 else if(!hasLimit(b))h+=`<div class="info">Purchase limit not read, so the stepper allows up to ${mx}.</div>`;
 h+=`<div class="sum"><div class="mt">Total for ${q}x${hasLimit(b)&&q===mx?' (the max you can still buy)':''}</div><div class="big">${money(b.price_usd*q,cur(b))}</div></div>`;
 if(L)h+=itemTable([[b,q]],`Items for ${q}x`);
 const C=cartList();if(C.length){const cc=costs(C);h+=`<div class="info" style="margin-top:10px;border-top:1px solid #3a1a3c;padding-top:8px">Cart: <b>${C.reduce((a,[,x])=>a+x,0)}</b> boxes, <b>${costTxt(cc)}</b>${budgetBits(cc)}</div>`}
 $('#shc').innerHTML=h;
 const g=id=>$('#'+id);g('sm').onclick=()=>{sq=Math.max(1,sq-1);drawSheet()};g('sp').onclick=()=>{sq=Math.min(mx,sq+1);drawSheet()};
 if(g('smax'))g('smax').onclick=()=>{sq=mx;drawSheet()};
 if(g('sadd'))g('sadd').onclick=()=>{setCart(b.id,sq);closeSheet();render()};
 if(g('srm'))g('srm').onclick=()=>{setCart(b.id,0);closeSheet();render()}}
function budgetBits(cc){const ks=Object.keys(budget).filter(k=>budget[k]!==''&&budget[k]!=null&&!isNaN(budget[k])&&+budget[k]>0);return ks.map(k=>{const r=Math.round((budget[k]-(cc[k]||0))*100)/100;return ` · <span class="${r<0?'bad':'ok'}">${r<0?'over budget by '+money(-r,k):money(r,k)+' left'}</span>`}).join('')}
function closeSheet(){$('#sh').classList.remove('show');document.body.style.overflow='';openId=null}
/* bar */
function bar(){const L=cartList();const b=$('#bar');document.body.classList.toggle('hb',L.length>0&&S.view==='shop');if(!L.length||S.view!=='shop'){b.classList.remove('show');return}const cc=costs(L);$('#bart').innerHTML=`<b>${L.reduce((a,[,q])=>a+q,0)}</b> in cart · <b>${costTxt(cc)}</b>${budgetBits(cc)}`;b.classList.add('show')}
function render(){const L=cartList();
 document.querySelectorAll('#seg button').forEach(x=>{x.classList.toggle('on',x.dataset.v===S.view);if(x.dataset.v==='cart')x.textContent='Cart'+(L.length?' ('+L.reduce((a,[,q])=>a+q,0)+')':'')});
 const v=$('#v');const keep=document.activeElement&&document.activeElement.id;const pos=document.activeElement&&document.activeElement.selectionStart;
 v.innerHTML=S.view==='shop'?shopView():S.view==='cart'?cartView():budgetView();wire();bar();
 if(keep&&$('#'+keep)){const e=$('#'+keep);e.focus();try{e.setSelectionRange(pos,pos)}catch(x){}}}
function wire(){const v=$('#v');
 v.querySelectorAll('.bx').forEach(x=>x.onclick=()=>sheet(x.dataset.id));
 v.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>sheet(x.dataset.open));
 v.querySelectorAll('#tabs button').forEach(x=>x.onclick=()=>{S.tab=+x.dataset.t;S.q='';render();scrollTo(0,0)});
 const q=$('#q');if(q){q.oninput=()=>{S.q=q.value;render()};$('#qx').onclick=()=>{S.q='';render();$('#q').focus()}}
 v.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{const f=x.dataset.f;if(f==='opo')S.opo=!S.opo;else S.avail=f.slice(3);render()});
 [['pmin'],['pmax']].forEach(([k])=>{const e=$('#'+k);if(e)e.oninput=()=>{S[k]=e.value.replace(/[^0-9.]/g,'');render()}});
 const so=$('#sort');if(so)so.onchange=()=>{S.sort=so.value;render()};
 const ig=$('#ign');if(ig)ig.onchange=()=>{ign=ig.checked;SV('mir4shop_ign',ign);render()};
 v.querySelectorAll('.ln').forEach(r=>{const id=r.dataset.id;r.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{setCart(id,(cart[id]||0)+ +b.dataset.d);render()});const rm=r.querySelector('[data-rm]');if(rm)rm.onclick=()=>{setCart(id,0);render()}});
 const cl=$('#clr');if(cl)cl.onclick=()=>{cart={};SV('mir4shop_cart',cart);render()};
 const cp=$('#cpy');if(cp)cp.onclick=()=>{const L=cartList();const T=totals(L);const t='MIR4 shop plan\n'+L.map(([b,q])=>q+'x '+b.name+' ('+money(b.price_usd*q,cur(b))+')').join('\n')+'\nTotal: '+costTxt(costs(L))+'\nItems:\n'+T.items.map(([i,n])=>i+' x'+num(n)).join('\n');try{navigator.clipboard.writeText(t);cp.textContent='Copied'}catch(e){cp.textContent='Copy not allowed'}};
 v.querySelectorAll('[data-cur]').forEach(i=>i.oninput=()=>{const k=i.dataset.cur;const s=i.value.replace(/[^0-9.]/g,'');if(s==='')delete budget[k];else budget[k]=s;SV('mir4shop_budget',budget);const kp=i.id,pos=i.selectionStart;render()})}
function capText(){const d=new Date(CAT.captured);const f=isNaN(d)?'':d.toLocaleString('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' PST';
 return `Data captured ${f||'date not recorded'}, from Juan's in-game MIR4 Global shop (${esc(CAT.currency||'USD')} prices). Purchase counts are Juan's character.`}
function init(){
 $('#cap').innerHTML=capText();
 $('#foot').innerHTML=`${capText()} Tab sizes: ${CAT.tabs.map(t=>esc(t)+' '+BX.filter(b=>b.tab===t).length).join(', ')}. * = 1+1 inferred from the doubled Gold line, badge not seen. Boxes marked "Contents not captured yet" are shown without contents on purpose. Limits and counts change, so recheck in game before you buy.`;
 document.querySelectorAll('#seg button').forEach(x=>x.onclick=()=>{S.view=x.dataset.v;render();scrollTo(0,0)});
 $('#barb').onclick=()=>{S.view='cart';render();scrollTo(0,0)};
 $('#sh .bg').onclick=closeSheet;$('#sh .x').onclick=closeSheet;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
 const p=new URLSearchParams(location.search);if(p.get('q'))S.q=p.get('q');
 render();if(p.get('box')&&BY[p.get('box')]){const b=BY[p.get('box')];S.tab=Math.max(0,CAT.tabs.indexOf(b.tab));render();sheet(b.id)}}
fetch('data/shop_catalog.json').then(r=>r.json()).then(d=>{CAT=d;BX=d.boxes||[];BX.forEach(b=>BY[b.id]=b);init()}).catch(()=>{$('#cap').textContent='Could not load the shop data. Check your connection and try again.'});
window.SHOP={sheet,S,render};
})();
