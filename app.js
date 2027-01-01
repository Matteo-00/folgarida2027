'use strict';
const {N,E,R,W,H,T}=window.SKI, $=s=>document.querySelector(s), body=$('#body'), svg=$('#svg');
const COL={b:'#1769d2',r:'#d11f2d',n:'#15181a',l:'#6a2c9c',w:'#8a9ba4',p:'#e8730c'}, CN={b:'blu',r:'rossa',n:'nera',p:'snowpark'}, CD={b:'facile',r:'media',n:'difficile',p:'salti e strutture'};
const KIND={g:'cabinovia',c:'seggiovia',s:'sciovia',t:'tapis roulant'};
E.forEach((e,i)=>e.i=i);
// ---------- stato
const mem=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}}, save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let S={from:null,to:null,lev:mem('lev','m'),max:mem('max','n'),shut:new Set(mem('shut',[])),all:false}, routes=[], picking=null, gps=null;
const SPEED={p:{b:3,r:2.2,n:1.5},m:{b:5,r:4.2,n:3},e:{b:8,r:7.5,n:6}}; // metri al secondo, soste comprese
const QUEUE=120;
const keyOf=e=>e.k+e.num+e.n;
const secs=e=>e.k==='r'?e.l/SPEED[S.lev][e.c==='p'?'r':e.c]:e.k==='l'?e.s+QUEUE:e.s;
const km=m=>m>=1000?(m/1000).toLocaleString('it',{maximumFractionDigits:1})+' km':m+' m';
const min=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+' min':Math.floor(m/60)+' h '+(m%60?m%60+' min':'')};
const place=id=>N[id].n;
// luogo scelto: {t:'h',i} rifugio oppure {t:'n',i} punto
const nodeOf=p=>p.t==='h'?R[p.i].at:p.i, nameOf=p=>p.t==='h'?R[p.i].n:(p.label||place(p.i)||'Punto sulla pista');
// ---------- percorsi
function graph(){const ad={};for(const id in N)ad[id]=[];E.forEach(e=>{if(S.shut.has(keyOf(e))||e.c==='p')return;ad[e.a].push([e,e.b]);if(e.two)ad[e.b].push([e,e.a])});return ad}
function dijkstra(ad,s,t,ok,banE,banN){
  const d={[s]:0},prev={},done=new Set(banN);
  for(;;){let u=null;for(const k in d)if(!done.has(k)&&(u===null||d[k]<d[u]))u=k;
    if(u===null)return null;if(u===t)break;done.add(u);
    for(const [e,v] of ad[u]){if(done.has(v)||!ok(e)||(u===s&&banE.has(e.i)))continue;const nd=d[u]+secs(e);if(!(v in d)||nd<d[v]){d[v]=nd;prev[v]=[u,e]}}}
  const p=[];for(let v=t;v!==s;){const [u,e]=prev[v];p.unshift({e,a:u,b:v});v=u}return p}
const cost=p=>p.reduce((x,q)=>x+secs(q.e),0), sig=p=>p.map(q=>q.e.i).join();
function yen(ad,s,t,ok,K){ // le K strade più brevi senza ripassare dallo stesso punto
  const first=dijkstra(ad,s,t,ok,new Set(),[]);if(!first)return[];
  const A=[first],B=[],seen=new Set([sig(first)]);
  while(A.length<K){const last=A[A.length-1];
    for(let i=0;i<last.length;i++){const root=last.slice(0,i),rs=sig(root),ban=new Set();
      A.forEach(p=>{if(p.length>i&&sig(p.slice(0,i))===rs)ban.add(p[i].e.i)});
      const sp=dijkstra(ad,last[i].a,t,ok,ban,root.map(q=>q.a));
      if(sp){const p=root.concat(sp),g=sig(p);if(!seen.has(g)){seen.add(g);B.push([cost(p),p])}}}
    if(!B.length)break;B.sort((x,y)=>x[0]-y[0]);A.push(B.shift()[1])}
  return A}
const RK={b:1,r:2,n:3};
function describe(p){const m={b:0,r:0,n:0};let t=0,up=0,lifts=0;p.forEach(({e})=>{t+=secs(e);if(e.k==='r')m[e.c]+=e.l;if(e.k==='l'){lifts++;up+=e.l}});
  return{p,t,m,lifts,len:m.b+m.r+m.n,lv:m.n?3:m.r?2:m.b?1:0}}
function compute(){routes=[];if(!S.from||!S.to)return;const s=nodeOf(S.from),t=nodeOf(S.to);if(s===t)return;
  const ad=graph(),seen=new Set();
  for(const lim of [1,2,3]){if(lim>RK[S.max])break;
    const c=yen(ad,s,t,e=>e.k!=='r'||RK[e.c]<=lim,16).map(describe);if(!c.length)continue;const cap=c[0].t*1.8+420;
    c.forEach(r=>{const g=sig(r.p);if(r.t<=cap&&!seen.has(g)){seen.add(g);routes.push(r)}})}
  routes.sort((x,y)=>x.lv-y.lv||x.m.n-y.m.n||x.m.r-y.m.r||x.t-y.t);
  const fast=routes.reduce((a,b)=>!a||b.t<a.t?b:a,null);
  if(routes.length>1){routes[0].tag='La più facile';fast.tag=fast===routes[0]?'Più facile e veloce':'La più veloce'}}
function steps(r){const o=[];r.p.forEach(q=>{const l=o[o.length-1];if(l&&q.e.k!=='l'&&l.k===q.e.k&&l.num===q.e.num){l.len+=q.e.l;l.t+=secs(q.e);l.b=q.b}
  else o.push({k:q.e.k,num:q.e.num,n:q.e.n,c:q.e.c,len:q.e.l,t:secs(q.e),a:q.a,b:q.b})});return o}
const ICO={g:'<rect x="-6" y="-2" width="12" height="9" rx="2.5"/><path d="M-8,-8L8,-5M0,-6.4V-2M0,-2V7M-6,2.2H6"/>',c:'<path d="M-8,-8L8,-5M-3,-7V4H5M-3,0H4M5,4V8"/>',s:'<path d="M-8,-8L8,-5M1,-6L-4,5M-7,3L-1,7"/>'};ICO.t=ICO.s;
const pic=c=>`<svg viewBox="-11 -11 22 22" style="background:#6a2c9c;border-radius:5px;color:#fff;width:26px;height:26px;padding:2px;flex:none"><g fill="none" stroke="#fff" stroke-width="1.7">${ICO[c]}</g></svg>`;
// ---------- viste
const bd=(s,x='')=>`<span class="bd ${s.k==='r'?s.c:s.k} ${x}">${s.k==='w'?'→':s.num}</span>`;
const seg=(id,opts,v)=>`<div class="seg" data-seg="${id}">${opts.map(([k,l])=>`<button data-v="${k}" aria-pressed="${k===v}">${l}</button>`).join('')}</div>`;
function controls(){return `<div class="lab">Come scii</div>${seg('lev',[['p','Principiante'],['m','Medio'],['e','Esperto']],S.lev)}<div class="lab">Piste che vuoi fare</div>${seg('max',[['b','Solo blu'],['r','Blu e rosse'],['n','Tutte']],S.max)}`}
const shutNote=()=>S.shut.size?`<p class="warn">Stai evitando ${S.shut.size} ${S.shut.size===1?'pista o impianto':'tra piste e impianti'}. <button class="back" data-act="reopen">Riattiva tutto</button></p>`:'';
const NOTE=`<p class="note">I tempi sono stime: comprendono 2 minuti di attesa per ogni impianto. Prima di partire controlla cosa è aperto su <a href="https://www.ski.it" target="_blank" rel="noopener">ski.it</a>. La mappa è ricalcata dalla cartina e non sostituisce i cartelli in pista. Soccorso piste: <a href="tel:112">112</a>.</p>`;
function home(){clearHl();sheet('');
  body.innerHTML=(S.from||S.to?`<h2>${S.to?'Da dove parti?':'Dove vuoi arrivare?'}</h2>`:`<h2>Scegli da dove parti e dove vuoi arrivare</h2>`)+
  `<p class="mut">Ti mostro tutte le strade, dalla più facile alla più difficile.</p>
  ${!S.from?`<div class="row"><button class="big" data-act="gps">Usa la mia posizione</button><button class="big alt" data-act="from">Scegli un punto</button></div>`:''}
  ${!S.to?`<button class="big ${S.from?'':'alt'}" data-act="to">Scegli il rifugio</button>`:''}${shutNote()}
  <div class="grp">Leggere la mappa</div><div class="leg"><div><i style="background:var(--b)"></i>Blu, facile</div><div><i style="background:var(--r)"></i>Rossa, media</div><div><i style="background:var(--n)"></i>Nera, difficile</div><div><i style="background:#e8730c"></i>Snowpark</div><div>${pic('g')}Cabinovia</div><div>${pic('c')}Seggiovia</div><div>${pic('s')}Sciovia o tapis</div></div><button class="big alt" data-act="all2">Elenco di piste e impianti</button>
  <p class="mut">Tocca una pista, un impianto o un rifugio per vedere i dettagli.</p>${controls()}${NOTE}`}
function results(){clearHl();drawEnds();
  const s=nodeOf(S.from),t=nodeOf(S.to);
  if(s===t){body.innerHTML=`<h2>Ci sei già</h2><p>${nameOf(S.to)} è proprio qui${S.to.t==='h'?': '+R[S.to.i].d.toLowerCase():''}.</p><button class="big" data-act="to">Scegli un'altra destinazione</button>`;return}
  if(!routes.length){body.innerHTML=`<h2>Nessuna strada con queste scelte</h2><p>${S.max!=='n'?`Per arrivare a ${nameOf(S.to)} serve almeno una pista più difficile.`:'Le piste o gli impianti che stai evitando chiudono il passaggio.'}</p>${shutNote()}${controls()}`;return}
  const show=S.all?routes:pick(routes),G=['Solo impianti','Solo piste blu','Anche piste rosse','Anche piste nere'],gc=[COL.l,COL.b,COL.r,COL.n];let g=-1,h='';
  if(routes[0].lv>1&&S.max!=='b')h+=`<p class="warn">Solo con piste blu non ci si arriva: serve almeno una pista ${routes[0].lv===2?'rossa':'nera'}.</p>`;
  show.forEach(r=>{if(r.lv!==g){g=r.lv;h+=`<div class="grp"><i style="background:${gc[g]}"></i>${G[g]}</div>`}
    h+=`<button class="route" data-r="${routes.indexOf(r)}"><div class="rt"><b>${min(r.t)}</b><span>${r.len?km(r.len)+' di piste':'in cabinovia'}${r.lifts?', '+r.lifts+(r.lifts>1?' impianti':' impianto'):''}</span>${r.tag?`<em>${r.tag}</em>`:''}</div><div class="seq">${steps(r).map(s=>bd(s)).join('')}</div>${bar(r)}</button>`});
  body.innerHTML=`<h2>${routes.length} ${routes.length===1?'strada':'strade'} per ${nameOf(S.to)}</h2>${shutNote()}${h}${show.length<routes.length?`<button class="big alt" data-act="all">Mostra tutte le ${routes.length} strade</button>`:''}<div class="grp">Cambia le scelte</div>${controls()}${NOTE}`;body.scrollTop=0}
const pick=a=>{const c={};return a.filter(r=>r.tag||(c[r.lv]=(c[r.lv]||0)+1)<=4)};
const bar=r=>r.len?`<div class="bar">${['b','r','n'].filter(c=>r.m[c]).map(c=>`<i style="background:${COL[c]};flex:${r.m[c]}"></i>`).join('')}</div>`:'';
function detail(i){const r=routes[i],st=steps(r);highlight(r.p);sheet('');
  body.innerHTML=`<button class="back" data-act="list">‹ Tutte le strade</button><h2>${nameOf(S.from)} → ${nameOf(S.to)}</h2>
  <div class="stats"><div><b>${min(r.t)}</b>tempo totale</div><div><b>${km(r.len)}</b>di piste</div><div><b>${r.lifts}</b>${r.lifts===1?'impianto':'impianti'}</div></div>
  <ol class="steps">${st.map((s,j)=>{const nx=st[j+1],dz=N[s.b].e-N[s.a].e;
    if(s.k==='w')return `<li style="--c:#8a9ba4">${bd(s)}<strong>Attraversa il paese a piedi</strong><div class="m">${km(s.len)}, ${min(s.t)}. Arrivi a <b>${place(s.b)}</b></div></li>`;
    if(s.k==='l')return `<li class="l">${bd(s)}<strong>${dz<0?'Scendi':'Sali'} con la ${KIND[s.c]} ${s.num} ${s.n}</strong><div class="m">${km(s.len)}, ${min(s.t)} con l'attesa. Arrivi a <b>${place(s.b)}</b></div></li>`.replace('la tapis','il tapis');
    return `<li style="--c:${COL[s.c]}">${bd(s)}<strong>Scendi sulla ${s.num} ${s.n}</strong><div class="m"><b class="c${s.c}">Pista ${CN[s.c]}, ${CD[s.c]}.</b> ${km(s.len)}, ${min(s.t)}, ${Math.abs(dz)} m di dislivello. ${place(s.b)?`Arrivi a <b>${place(s.b)}</b>`:nx&&nx.k==='r'?`Al bivio prendi la <b class="c${nx.c}">${nx.num} ${CN[nx.c]}</b>`:''}</div></li>`}).join('')}
  <li class="end"><span class="bd pin">★</span><strong>Sei a ${nameOf(S.to)}</strong><div class="m">${S.to.t==='h'?R[S.to.i].d:''} ${N[nodeOf(S.to)].e} m di quota</div></li></ol>${NOTE}`;body.scrollTop=0}
function edgeInfo(e){const k=keyOf(e),all=E.filter(x=>keyOf(x)===k),len=all.reduce((a,x)=>a+x.l,0),shut=S.shut.has(k);clearHl();highlight(all.map(x=>({e:x})),1);sheet('');
  const solo=e.a==='CMB'||e.c==='p';
  body.innerHTML=`<button class="back" data-act="close">‹ Indietro</button><h2>${e.k==='r'?'Pista':KIND[e.c][0].toUpperCase()+KIND[e.c].slice(1)} ${e.num} ${e.n}</h2>
  <p>${e.k==='r'?`<b class="c${e.c}">Pista ${CN[e.c]}, ${CD[e.c]}.</b> `:''}${e.k==='l'?`Da <b>${place(e.a)||'campo scuola'}</b> a <b>${place(e.b)||'campo scuola'}</b>. `:''}${km(len)}${e.k==='r'?', circa '+min(all.reduce((a,x)=>a+secs(x),0)):', '+min(e.s)+' di salita'}.</p>
  ${solo?'':'<button class="big" data-act="here" data-n="'+e.b+'">'+(e.k==='r'?'Sono su questa pista: parto da qui':'Sono su questo impianto: parto dall\'arrivo')+'</button>'}
  <button class="big alt" data-act="shut" data-k="${e.i}">${shut?'Riattiva':e.k==='r'?'È chiusa o non mi va: evitala':'È chiuso: evitalo'}</button>`}
function placeInfo(p){clearHl();const n=nodeOf(p),near=R.filter(r=>r.at===n);sheet('');
  body.innerHTML=`<button class="back" data-act="close">‹ Indietro</button><h2>${nameOf(p)}</h2><p class="mut">${p.t==='h'?R[p.i].d+', ':''}${N[n].e} m</p>${p.t==='n'&&near.length?`<p>Qui trovi: ${near.map(r=>r.n).join(', ')}.</p>`:''}
  <div class="row"><button class="big" data-set="to">Arrivo qui</button><button class="big alt" data-set="from">Parto da qui</button></div>`;
  body.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>set(b.dataset.set,p));pulse(n)}
// ---------- mappa
const NS='http://www.w3.org/2000/svg',esc=s=>s.replace(/&/g,'&amp;');let hlG,ptG,fix=[];
function drawMap(){
  let r=5;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  const ridge=(y,a,st)=>{let s=`M-400,${H}L-400,${y}`;for(let x=-400;x<=W+400;x+=st)s+=`L${(x+rnd()*st*.5).toFixed(0)},${(y-rnd()*a).toFixed(0)}`;return s+`L${W+400},${y}L${W+400},${H}z`};
  const order={p:-1,b:0,r:1,n:2},runs=E.filter(e=>e.k==='r').sort((a,b)=>order[a.c]-order[b.c]),lifts=E.filter(e=>e.k==='l');
  svg.innerHTML=`<defs><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef5"/><stop offset=".4" stop-color="#f6fafc"/><stop offset="1" stop-color="#e6eff3"/></linearGradient></defs>
  <g class="bg"><rect x="-1200" y="-1200" width="4000" height="3700" fill="#a9d3ea"/><path d="${ridge(30,110,46)}" fill="#c3b3a8"/><path d="${ridge(48,85,38)}" fill="#dfe6ea"/><path d="${ridge(78,50,70)}" fill="url(#sn)"/><rect x="-1200" y="${H-2}" width="4000" height="1300" fill="#e6eff3"/><rect x="-1200" y="76" width="801" height="1200" fill="#eaf2f6"/><rect x="${W+399}" y="76" width="801" height="1200" fill="#eaf2f6"/><path d="${T}" fill="#8fb0ab" opacity=".55"/></g>
  <g class="net"><g id="lifts"></g><g id="runs"></g></g><g id="hl"></g><g id="pts"></g><g id="top"></g>`;
  $('#lifts').innerHTML=E.filter(e=>e.k==='w').map(e=>`<path class="wk" d="${e.d}"/>`).join('')+lifts.map(e=>`<path class="lfc" d="${e.d}"/><path class="lf ${e.c}" data-k="${e.i}" d="${e.d}"/>`).join('');
  $('#runs').innerHTML=runs.map(e=>`<path class="case" d="${e.d}"/>`).join('')+runs.map(e=>`<path class="run ${e.c}" data-k="${e.i}" d="${e.d}"/>`).join('')+lifts.concat(runs).map(e=>`<path class="hit" data-e="${e.i}" d="${e.d}"/>`).join('');
  hlG=$('#hl');ptG=$('#pts');
  const put=(x,y,cls,html,data='')=>`<g class="fx ${cls}" data-x="${x}" data-y="${y}" ${data}>${html}</g>`;let h='';
  // numeri piste: uno per pista, sul tratto più lungo
  const best={};runs.concat(lifts).forEach(e=>{const k=keyOf(e);if(!best[k]||e.l>best[k].l)best[k]=e});
  const taken=R.map(u=>({x:u.p[0],y:u.p[1]}));[['NAM',38,0],['COL',26,10],['CCM',-60,14],['M14',36,16],['DAI',50,0]].forEach(([i,x,y])=>taken.push({x:N[i].p[0]+x,y:N[i].p[1]+y}));
  Object.values(best).forEach(e=>{const p=svg.querySelector(`[data-k="${e.i}"]`),L=p.getTotalLength();let q,bs=-1;
    for(const f of [.5,.42,.58,.33,.67,.25,.75]){const c=p.getPointAtLength(L*f),d=Math.min(60,...taken.map(t=>Math.hypot(t.x-c.x,t.y-c.y)));if(d>bs+6){bs=d;q=c}}
    taken.push(q);const w=e.num.length>2?23:18;
    h+=e.k==='r'?put(q.x,q.y,'bdg',`<rect x="${-w/2}" y="-9" width="${w}" height="18" rx="9" fill="${COL[e.c]}" stroke="#fff" stroke-width="1.5"/><text y="4.6" text-anchor="middle" fill="#fff" font-size="13">${e.num}</text>`)
      :put(q.x,q.y,'lbd '+e.c,`<rect x="-20" y="-10" width="40" height="20" rx="5" fill="${COL.l}" stroke="#fff" stroke-width="1.5"/><g transform="translate(-9,.5) scale(.82)" fill="none" stroke="#fff" stroke-width="1.7">${ICO[e.c]}</g><text x="8" y="5" text-anchor="middle" fill="#fff" font-size="14">${e.num}</text>`)});
  for(const id in N)if(N[id].n)h+=put(...N[id].p,'nd',`<circle r="13" fill="transparent"/><circle r="${N[id].t==='v'?5.5:3.6}" fill="${N[id].t==='v'?'#12303a':'#fff'}" stroke="${N[id].t==='v'?'#fff':'#12303a'}" stroke-width="1.8"/>`,`data-n="${id}"`);
  R.forEach((u,i)=>h+=put(...u.p,'hut',`<circle r="15" fill="transparent"/><path d="M-8.5,-.5L0,-8.5L8.5,-.5V8H-8.5z" fill="#ffb81c" stroke="#12303a" stroke-width="1.5" stroke-linejoin="round"/><path d="M-2.3,8V2.2H2.3V8z" fill="#12303a"/>`,`data-h="${i}"`));
  const big=[['FOL','Folgarida',0,24],['BEL','Belvedere 1400',-2,24],['DAO','Daolasa',0,24],['DAI','Intermedia Daolasa',68,6],['M9','Marilleva 900',0,24],['M14','Marilleva 1400',42,24],['SPB','Madonna di Campiglio',0,-16],['CCM','Campo Carlo Magno',-70,22],['PIN','Pinzolo',-4,24],['TUL','Tulot',0,24],['COL','Colarin',30,16],['NAM','Nambino',40,4],['PAT','Patascoss',46,10]];
  const sm=[['MAL','Malghet Aut',-42,-24],['SPO','Spolverino',0,-26],['VIGO','Monte Vigo',4,-12],['SOL','Solander',48,2],['PAN','Malga Panciana',-4,36],['ORT','Orti',48,4],['DOS','Doss della Pesa',46,-10],['PRD','Pradalago',50,2],['GEN','Genziana',34,2],['SPI','Spinale',-2,-32],['GRO','Grostè',-38,-8],['GRA','Graffer',-44,4],['GR1','Boch',-38,8],['LAG','5 Laghi',46,0],['SAB','Doss del Sabion',0,-26],['ZAP','Zapel',0,-10],['MOG','Monte Grual',-10,-12],['PRR','Prà Rodont',50,-10],['PUZ','Puza dai Fò',-44,4],['PLA','Plaza',26,6],['MON','Montagnoli',-46,8],['P57','Pancugolo',34,-8],['MGR','Malga Grual',0,18],['CIO','Malga Cioca',-8,24],['MGT','Malghette',44,12]];
  const tx=(t,dx,dy,s)=>`<text x="${dx}" y="${dy}" text-anchor="middle" font-size="${s}" fill="#12303a" stroke="#f6fafc" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
  big.forEach(([i,t,x,y])=>h+=put(...N[i].p,'bt',tx(t,x,y,16)));sm.forEach(([i,t,x,y])=>h+=put(...N[i].p,'nn',tx(t,x,y,13)));
  $('#top').innerHTML=h;fix=[...svg.querySelectorAll('.fx')].map(g=>[g,+g.dataset.x,+g.dataset.y]);paintShut()}
function paintShut(){svg.querySelectorAll('[data-k]').forEach(p=>p.classList.toggle('off',S.shut.has(keyOf(E[p.dataset.k]))))}
let V={x:0,y:0,s:1},raf=0;const box=()=>$('#map').getBoundingClientRect();
function view(){raf||(raf=requestAnimationFrame(()=>{raf=0;const b=box();if(!b.width)return;
  V.s=Math.min(6,Math.max(Math.min(b.width/W,b.height/H)*.95,V.s));const w=b.width/V.s,h=b.height/V.s;
  const cl=(v,l,T,o)=>l>T?(T-l)/2:Math.min(T-l+o,Math.max(-o,v));V.x=cl(V.x,w,W,60);V.y=cl(V.y,h,H,60);
  svg.setAttribute('viewBox',`${V.x} ${V.y} ${w} ${h}`);const z=V.s<.55?0:V.s<1.1?1:2;svg.setAttribute('class','z'+z+(hlG.childElementCount?' sel':''));
  const k=(V.s<.55?.72:V.s<1.1?.85:1)/V.s;fix.forEach(([g,x,y])=>g.setAttribute('transform',`translate(${x},${y}) scale(${k})`))}))}
function fit(x0,y0,x1,y1,pad=50){const b=box();V.s=Math.min(2.6,b.width/(x1-x0+2*pad),b.height/(y1-y0+2*pad));V.x=(x0+x1)/2-b.width/V.s/2;V.y=(y0+y1)/2-b.height/V.s/2;view()}
function zoom(f,cx,cy){const b=box();cx??=b.width/2;cy??=b.height/2;const px=V.x+cx/V.s,py=V.y+cy/V.s;V.s=Math.min(6,Math.max(Math.min(b.width/W,b.height/H)*.95,V.s*f));V.x=px-cx/V.s;V.y=py-cy/V.s;view()}
function clearHl(){hlG.innerHTML='';drawEnds();view()}
function mark(id,c,t){const [x,y]=N[id].p;return `<g class="fx2" data-x="${x}" data-y="${y}"><path d="M0,0C-4,-10 -13,-14 -13,-25A13,13 0 1 1 13,-25C13,-14 4,-10 0,0z" fill="${c}" stroke="#fff" stroke-width="2"/><text y="-20" text-anchor="middle" font-size="16" fill="${c==='#ffb81c'?'#12303a':'#fff'}">${t}</text></g>`}
function drawEnds(){ptG.innerHTML='';const top=$('#top');svg.querySelectorAll('.fx2').forEach(g=>g.remove());let h='';
  if(S.from)h+=mark(nodeOf(S.from),'#12303a','A');if(S.to)h+=mark(nodeOf(S.to),'#ffb81c','B');
  const g=document.createElementNS(NS,'g');g.innerHTML=h;top.append(...g.children);fix=[...svg.querySelectorAll('.fx,.fx2')].map(g=>[g,+g.dataset.x,+g.dataset.y]);view()}
function highlight(p,only){const P0=p;hlG.innerHTML=p.map(({e})=>`<path class="hl" d="${e.d}" stroke="#fff" stroke-width="13"/>`).join('')+p.map(({e})=>`<path class="hl" d="${e.d}" stroke="${e.k==='r'?COL[e.c]:COL[e.k]}" stroke-width="${e.k==='r'?7:5}" ${e.k!=='r'?'stroke-dasharray="9 9" stroke-linecap="butt"':''}/>`).join('');
  drawEnds();const sn={};let bh='';P0.forEach(({e})=>{const k=keyOf(e);if(e.k==='w'||(sn[k]&&sn[k].l>=e.l))return;sn[k]=e});
  Object.values(sn).forEach(e=>{const q=svg.querySelector(`[data-k="${e.i}"]`),c=q.getPointAtLength(q.getTotalLength()/2),r=e.k==='r',w=e.num.length>2?28:22;bh+=`<g class="fx2" data-x="${c.x}" data-y="${c.y}"><rect x="${-w/2}" y="-11" width="${w}" height="22" rx="${r?11:4}" fill="${r?COL[e.c]:COL.l}" stroke="#fff" stroke-width="1.8"/><text y="5.5" text-anchor="middle" fill="#fff" font-size="16">${e.num}</text></g>`});
  {const g=document.createElementNS(NS,'g');g.innerHTML=bh;const t=$('#top');t.insertBefore(g,t.querySelector('.fx2'));while(g.firstChild)t.insertBefore(g.firstChild,g);g.remove();fix=[...svg.querySelectorAll('.fx,.fx2')].map(g=>[g,+g.dataset.x,+g.dataset.y])}
  let b=[1e9,1e9,-1e9,-1e9];hlG.querySelectorAll('path').forEach(q=>{const r=q.getBBox();b=[Math.min(b[0],r.x),Math.min(b[1],r.y),Math.max(b[2],r.x+r.width),Math.max(b[3],r.y+r.height)]});setTimeout(()=>fit(...b),sheetMoved?240:0);view()}
function pulse(id){const [x,y]=N[id].p;hlG.innerHTML='';ptG.innerHTML=`<circle cx="${x}" cy="${y}" r="16" fill="#ffb81c" opacity=".45"/>`;const b=box();V.s=Math.max(V.s,1.1);V.x=x-b.width/V.s/2;V.y=y-b.height/V.s/2;view()}
// gesti
const P=new Map();let moved=0,dist=0,down=null;const map=$('#map');
map.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;map.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){moved=0;down=[e.clientX,e.clientY]}else moved=99;dist=0});
map.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
  if(P.size===1){if(moved>6){V.x-=dx/V.s;V.y-=dy/V.s;view()}}else if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=box();V.x-=dx/2/V.s;V.y-=dy/2/V.s;if(dist)zoom(d/dist,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);dist=d}});
const up=e=>{if(!P.delete(e.pointerId))return;dist=0;if(e.type==='pointerup'&&moved<=6&&!P.size)tap(...down)};
map.addEventListener('pointerup',up);map.addEventListener('pointercancel',up);
map.addEventListener('wheel',e=>{e.preventDefault();const r=box();zoom(Math.exp(-e.deltaY*.0016),e.clientX-r.left,e.clientY-r.top)},{passive:false});
function tap(x,y){const r=box(),sx=V.x+(x-r.left)/V.s,sy=V.y+(y-r.top)/V.s;
  const near=(list,lim)=>{let b=null,bd=lim/V.s;list.forEach(([v,p])=>{const d=Math.hypot(p[0]-sx,p[1]-sy);if(d<bd){bd=d;b=v}});return b};
  const nodes=Object.keys(N).filter(i=>N[i].n).map(i=>[i,N[i].p]);
  if(picking){const n=near(nodes,70);if(n){const w=picking;stopPick();set(w,{t:'n',i:n})}return}
  const h=near(R.map((u,i)=>[i,u.p]),17);if(h!==null)return placeInfo({t:'h',i:h});
  const n=near(nodes,13);if(n)return placeInfo({t:'n',i:n});
  const el=document.elementsFromPoint(x,y).find(q=>q.dataset&&q.dataset.e);if(el)edgeInfo(E[el.dataset.e])}
$('#zin').onclick=()=>zoom(1.5);$('#zout').onclick=()=>zoom(1/1.5);$('#zfit').onclick=()=>{V.s=.01;view()};
// ---------- pannello
let sheetMoved=false;const sh=$('#sheet');
function sheet(c){sheetMoved=sh.className!==c;sh.className=c;setTimeout(()=>{sheetMoved=false;view()},240)}
$('#grip').onclick=()=>sheet(sh.className===''?'up':sh.className==='up'?'down':'');
let gy=null;$('#grip').addEventListener('touchstart',e=>gy=e.touches[0].clientY,{passive:true});
$('#grip').addEventListener('touchend',e=>{const d=e.changedTouches[0].clientY-gy;if(Math.abs(d)>24){e.preventDefault();sheet(d<0?(sh.className==='down'?'':'up'):(sh.className==='up'?'':'down'))}});
body.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const sg=b.closest('[data-seg]');
  if(sg){S[sg.dataset.seg]=b.dataset.v;save(sg.dataset.seg,b.dataset.v);return refresh()}
  if(b.dataset.r)return detail(+b.dataset.r);
  const a=b.dataset.act;if(a==='gps')locate();else if(a==='from'||a==='to')openPicker(a);else if(a==='all2')openPicker('all');else if(a==='all'){S.all=true;results()}else if(a==='list'){results()}else if(a==='close')refresh();
  else if(a==='here')set('from',{t:'n',i:b.dataset.n});
  else if(a==='shut'){const k=keyOf(E[b.dataset.k]);S.shut.has(k)?S.shut.delete(k):S.shut.add(k);save('shut',[...S.shut]);paintShut();refresh()}
  else if(a==='reopen'){S.shut.clear();save('shut',[]);paintShut();refresh()}
  else if(a==='near')set('from',{t:'n',i:b.dataset.n})});
function fields(){for(const k of ['from','to']){const f=$('#'+k);f.classList.toggle('empty',!S[k]);f.querySelector('span').textContent=S[k]?nameOf(S[k]):k==='from'?'Scegli la partenza':'Scegli il rifugio'}}
const enc=p=>p?(p.t==='h'?'h'+p.i:'n-'+p.i):'';
function refresh(){fields();S.all=false;compute();try{history.replaceState(null,'','#'+enc(S.from)+'/'+enc(S.to))}catch{}
  if(S.from&&S.to){results();const a=N[nodeOf(S.from)].p,b=N[nodeOf(S.to)].p;fit(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),90)}else home()}
function set(k,p){S[k]=p;refresh()}
$('#from').onclick=()=>openPicker('from');$('#to').onclick=()=>openPicker('to');$('#swap').onclick=()=>{[S.from,S.to]=[S.to,S.from];refresh()};
// ---------- scelta
const dlg=$('#picker');let pk='to';const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function openPicker(k){pk=k;dlg.querySelector('h2').textContent=k==='from'?'Da dove parti?':k==='all'?'Piste e impianti':'Dove vuoi arrivare?';$('#q').placeholder=k==='all'?'Cerca un numero o un nome':'Cerca un rifugio o un punto';$('#q').value='';list();dlg.showModal();$('#plist').scrollTop=0;$('#q').blur()}
function list(){const q=norm($('#q').value.trim()),ok=(...t)=>!q||norm(t.join(' ')).includes(q);let h='';
  const it=(v,b,s)=>`<button class="it" data-v="${v}"><b>${b}</b><span>${s}</span></button>`;
  if(pk==='all'){const u={};E.forEach(e=>{if(e.k!=='w'){const k=keyOf(e);(u[k]=u[k]||{e,l:0}).l+=e.l}});const a=Object.values(u).filter(({e})=>!q||(/^\d+$/.test(q)?e.num===q:ok(e.n,e.k==='l'?KIND[e.c]:CN[e.c]))).sort((x,y)=>x.e.num-y.e.num);
    const row=({e,l})=>`<button class="it row" data-e="${e.i}" style="align-items:center">${bd({k:e.k,c:e.c,num:e.num})}<div><b>${e.n}</b><span>${e.k==='l'?KIND[e.c]+', '+(place(e.a)||'campo scuola')+' → '+(place(e.b)||'campo scuola'):CN[e.c]}, ${km(l)}</span></div></button>`;
    const L=a.filter(x=>x.e.k==='l'),Q=a.filter(x=>x.e.k==='r');$('#plist').innerHTML=(L.length?`<h3>Impianti (${L.length})</h3>`+L.map(row).join(''):'')+(Q.length?`<h3>Piste (${Q.length})</h3>`+Q.map(row).join(''):'')||'<p>Nessun risultato. Prova con un altro numero o nome.</p>';return}
  if(!q)h+=(pk==='from'?`<button class="big" data-do="gps">Usa la mia posizione</button>`:'')+`<button class="big alt" data-do="map">Tocca un punto sulla mappa</button>`;
  const v=Object.keys(N).filter(i=>N[i].t==='v'&&ok(N[i].n)),vs=v.length?`<h3>Paesi e parcheggi</h3>`+v.map(i=>it('n-'+i,N[i].n,N[i].e+' m')).join(''):'';
  let hs='';[...new Set(R.map(r=>r.z))].forEach(z=>{const l=R.map((r,i)=>[r,i]).filter(([r])=>r.z===z&&ok(r.n,r.z,r.d,N[r.at].n||''));if(l.length)hs+=`<h3>Rifugi: ${z}</h3>`+l.map(([r,i])=>it('h'+i,r.n,`${r.d}, ${N[r.at].e} m`)).join('')});
  const s=Object.keys(N).filter(i=>N[i].n&&N[i].t==='s'&&ok(N[i].n)).sort((a,b)=>N[a].n.localeCompare(N[b].n)),ss=s.length?`<h3>Altri punti sulle piste</h3>`+s.map(i=>it('n-'+i,N[i].n,N[i].e+' m')).join(''):'';
  h+=pk==='from'?vs+hs+ss:hs+vs+ss;$('#plist').innerHTML=h||'<p>Nessun risultato. Prova con un altro nome.</p>'}
const dec=s=>{if(/^h\d+$/.test(s)&&R[+s.slice(1)])return{t:'h',i:+s.slice(1)};if(s.startsWith('n-')&&Object.hasOwn(N,s.slice(2)))return{t:'n',i:s.slice(2)};return null};
$('#q').oninput=list;$('#pclose').onclick=()=>dlg.close();
$('#plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;dlg.close();if(b.dataset.e)return edgeInfo(E[b.dataset.e]);if(b.dataset.do==='gps')locate();else if(b.dataset.do==='map')startPick(pk);else set(pk,dec(b.dataset.v))};
function startPick(k){picking=k;$('#pickbar').hidden=false;sheet('down');clearHl()}function stopPick(){picking=null;$('#pickbar').hidden=true;sheet('')}
$('#pickbar button').onclick=()=>{stopPick();refresh()};
// ---------- posizione
const metres=(a,b)=>{const k=Math.PI/180,x=(b[1]-a[1])*k*Math.cos((a[0]+b[0])/2*k),y=(b[0]-a[0])*k;return Math.hypot(x,y)*6371000};
function locate(){const fail=t=>{S.from=null;fields();home();body.insertAdjacentHTML('afterbegin',`<p class="warn">${t}</p>`)};
  if(!navigator.geolocation)return fail('Questo telefono non mi dà la posizione. Scegli un punto dalla lista o sulla mappa.');
  body.innerHTML='<h2>Cerco la tua posizione…</h2><p class="mut">Se il telefono te lo chiede, tocca Consenti.</p>';sheet('');
  navigator.geolocation.getCurrentPosition(p=>{const me=[p.coords.latitude,p.coords.longitude],l=Object.keys(N).filter(i=>N[i].n).map(i=>[i,metres(me,N[i].g)]).sort((a,b)=>a[1]-b[1]);
    if(l[0][1]>4000)return fail(`Sei a circa ${km(Math.round(l[0][1]/1000)*1000)} dalle piste. Scegli tu il punto di partenza.`);
    clearHl();pulse(l[0][0]);body.innerHTML=`<h2>Dove sei di preciso?</h2><p class="mut">Questi sono i punti più vicini a te. Se stai scendendo, scegli quello più in basso.</p>${l.slice(0,5).map(([i,d])=>`<button class="route" data-act="near" data-n="${i}"><div class="rt"><b>${place(i)}</b><span>a ${km(Math.round(d/10)*10)}, quota ${N[i].e} m</span></div></button>`).join('')}`},
   e=>fail(e.code===1?'La posizione è bloccata. Attivala per questo sito nelle impostazioni del telefono, oppure scegli un punto.':'Non riesco a trovare la posizione. Spostati all\'aperto e riprova, oppure scegli un punto.'),{enableHighAccuracy:true,timeout:15000,maximumAge:20000})}
// ---------- avvio
drawMap();{const [a,b]=location.hash.slice(1).split('/');S.from=dec(a||'');S.to=dec(b||'')}
document.fonts&&document.fonts.ready.then(view);new ResizeObserver(view).observe($('#map'));
refresh();if(!S.from||!S.to){const b=box();V.s=b.width<700?Math.max(b.height/H*1.05,.42):.01;V.x=40;V.y=H+45-b.height/V.s;view()}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
