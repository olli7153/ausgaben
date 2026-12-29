// Oberfläche der Ausgabenverwaltung. Enthält keine persönlichen Daten.
function __boot(){
const RID=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const DEF={cats:[['in','Gehalt'],['in','Kindergeld'],['out','Miete / Kredit'],['out','Haushaltsgeld'],['out','Versicherungen'],['out','Auto'],['out','Urlaub'],['out','Kleidung'],['out','Geschenke'],['out','Essen'],['out','Sonstiges']].map(([t,n])=>({n,t,m:Array.from({length:12},()=>({}))}))};
/* Werte aus Excel liegen nicht im Programm, sondern (falls eingelesen) verschlüsselt im Bereich */
const XL=()=>{try{return JSON.parse(STG.get('excel'))}catch(e){return null}};
function hiUi(){const x=XL(),d=x&&x[si===1?'olb':'gesamt'];$('hiD').style.display=d?'':'none';if(d){$('hiBt').textContent='Jahr '+x.year+' aus Excel übernehmen';$('hiNote').textContent='Ersetzt '+x.year+' in „'+shN(si)+'“ durch die Werte aus der Excel-Datei.'}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#hiBt');if(!t)return;
 const x=XL(),d=x&&x[si===1?'olb':'gesamt'];if(!d)return;
 if(!confirm('Das Jahr '+x.year+' in „'+shN(si)+'“ wird durch die Werte aus der Excel-Datei ersetzt. Bereits eingetragene Beträge für '+x.year+' gehen dabei verloren. Fortfahren?'))return;
 S.years[x.year]={cats:clone(d)};fix(S,Y);save();render();$('hiNote').textContent=x.year+' wurde für „'+shN(si)+'“ aus Excel übernommen.'});
/* Feste Kennung je Posten, damit gleichzeitige Änderungen zweier Handys zusammengeführt werden können */
function ids(o){Object.values(o.years).forEach(y=>{const used=new Set(y.cats.map(c=>c.id).filter(Boolean));y.cats.forEach(c=>{if(c.id)return;const b='p-'+c.t+'-'+c.n;let k=b,i=2;while(used.has(k))k=b+'-'+i++;c.id=k;used.add(k)})})}
const SH=[['Ausgaben gesamt','ausgaben2026-v2'],['Ausgaben OLB','ausgaben2026-olb']];let si=0,K=SH[0][1];const BK_K='ausgaben2026-bank',bank=()=>{const v=STG.get(BK_K);return v===null?'OLB':v},shN=i=>i===1?('Ausgaben '+bank()).trim():SH[i][0];const MN0=null,MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));const def=()=>{let o;try{o=JSON.parse(STG.get('vorlage'))}catch(e){}o=o||clone(DEF);if(si!==1)o.persons=PROF.persons();o.title=shN(si);if(si===1)o.persons=[{id:'o',n:'Betrag'}];return o};
const RY=new Date().getFullYear();let Y=RY,archSum=false;
const blank=src=>src.map(c=>({id:c.id,n:c.n,t:c.t,...(c.h?{h:c.h}:{}),...(c.lk&&c.lk.length?{lk:clone(c.lk)}:{}),m:Array.from({length:12},()=>({}))}));
function fix(o,y0){if(!o.persons)o.persons=PROF.persons();
 o.title=(o.title||shN(si)).replace(/\s*\d{4}\s*$/,'')||shN(si);
 if(!o.years){o.years={[o.year||RY]:{cats:o.cats}};delete o.cats;delete o.year}
 if(!o.years[RY]){const ks=Object.keys(o.years).map(Number);o.years[RY]={cats:blank(o.years[Math.max(...ks)].cats)}}
 Object.values(o.years).forEach(y=>y.cats.forEach(c=>(c.lk||[]).forEach(l=>{const u=String(l.u||''),i=u.indexOf('https://',8);if(i>30&&u.slice(i).startsWith(u.slice(0,30)))l.u=u.slice(i)})));
 Object.defineProperty(o,'cats',{get(){return o.years[Y].cats},enumerable:false,configurable:true});Y=y0&&o.years[y0]?y0:RY;if(si===1)migO(o);ids(o);return o}
function load(){let o;try{const j=STG.get(K);if(j)o=JSON.parse(j)}catch(e){}return fix(o||def(),Y)}
let S=load(),cur=new Date().getMonth(),tgt=null,armT;
function save(){STG.set(K,JSON.stringify(S))}
const num=x=>typeof x==='number'?x:0;
const f=n=>Math.abs(n)<0.005?'–':n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const dv=v=>typeof v==='number'?String(v).replace('.',','):'';
const months=mi=>mi===12?[...Array(12).keys()]:[mi];
const xs=(x,p)=>p==='g'?S.persons.reduce((a,q)=>a+num(x[q.id]),0):num(x[p]);
function tot(t,mi,p){let a=0;S.cats.forEach(c=>{if(c.t===t)months(mi).forEach(m=>a+=xs(c.m[m],p))});return a}
function ctot(c,mi,p){let a=0;months(mi).forEach(m=>a+=xs(c.m[m],p));return a}
function setT(id,v,sg){const e=$(id);if(!e)return;e.textContent=f(v);if(sg)e.className=(v<-0.005?'neg':v>0.005?'pos':'')}
const cols=()=>['g',...S.persons.map(q=>q.id)];
function calc(){
 S.cats.forEach((c,i)=>setT('g'+i,ctot(c,cur,'g')));
 cols().forEach(p=>{const a=tot('in',cur,p),b=tot('out',cur,p);setT('in-'+p,a);setT('out-'+p,b);setT('rest-'+p,a-b,1)})}
function yrs(){$('sheets').innerHTML=SH.map((x,i)=>`<button data-sh=${i} class="${i===si?'on':''}">${shN(i)}</button>`).join('');const ys=Object.keys(S.years).map(Number).sort((a,b)=>a-b),past=ys.filter(y=>y<RY),act=ys.filter(y=>y>=RY),inArch=Y<RY;
 $('yrs').innerHTML=(past.length?`<button data-arch=1 class="${inArch?'on':''}">Archiv (${past.length})</button>`:'')+act.map(y=>`<button data-y=${y} class="${y===Y?'on':''}">${y}</button>`).join('')+`<button data-addy=1>+ Jahr</button>`;
 const sumOn=archSum&&inArch;$('yrs2').innerHTML=(inArch?`<button data-asum=1 class="${sumOn?'on':''}">Zusammenfassung</button>`+past.map(y=>`<button data-y=${y} class="${y===Y&&!sumOn?'on':''}">${y}</button>`).join(''):'')+(Y!==RY&&ys.length>1&&!sumOn?`<button class="x" data-dely=${Y} title="Jahr ${Y} löschen" style="flex:none;opacity:1;border:1px solid var(--bd);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--neg)">Jahr ${Y} löschen</button>`:'');
 $('yrs2').style.display=$('yrs2').innerHTML?'flex':'none'}
function tabs(){yrs();$('tabs').innerHTML=(archSum&&Y<RY)?'':MN.map((m,i)=>`<button data-m=${i} class="${i===cur?'on':''}">${m.slice(0,3)}</button>`).join('')+`<button data-m=12 class="${cur===12?'on':''}">Jahr</button><button data-m=13 class="${cur===13?'on':''}">Alle Monate</button>`}
function cellH(c,i,p){const x=c.m[cur],has=x[p+'n']||x[p+'a'];
 return `<td class="in"><input class="vin" inputmode="decimal" data-i=${i} data-p="${p}" value="${dv(x[p])}"><button class="nb ${has?'has':''}" data-nb data-i=${i} data-p="${p}" title="${esc(x[p+'n']||'Notiz / Markierung')}">${x[p+'a']?'a':'✎'}</button></td>`}
function rowH(c,i){return `<tr><td class="nm"><input class="nin" data-i=${i} value="${esc(c.n)}" title="${esc(c.h||'Name ändern')}"><button class="x" data-del=${i} title="Position löschen">×</button><button class="mv" data-mv=${i} data-d="-1" title="Nach oben">▲</button><button class="mv" data-mv=${i} data-d="1" title="Nach unten">▼</button></td><td class="g" id="g${i}"></td>${S.persons.map(q=>cellH(c,i,q.id)).join('')}</tr>`}
function sumH(id,l,cl){return `<tr class="${cl}"><td>${l}</td>${cols().map(p=>`<td id="${id}-${p}"></td>`).join('')}</tr>`}
function render(){
 tabs();hiUi();closePop();$('bankrow').style.display=OL()?'flex':'none';if(OL())$('bnk').value=bank();$('ttl').value=S.title;$('ttl').size=Math.max(8,S.title.length);
 document.querySelector('.w').style.maxWidth=(cur===13||(archSum&&Y<RY))?'1300px':'';
 if(archSum&&Y<RY){archView();return}
 if(cur===13){gridView();return}
 if(cur===12){yearView();return}
 if(OL()){renderO();return}
 const n=S.persons.length+2;
 let h=`<div class="card"><table><tr><th>${MN[cur]} ${Y}</th><th>Gesamt</th>${S.persons.map(q=>`<th><div class="ph"><input class="pin" data-pid="${q.id}" value="${esc(q.n)}" title="Name ändern"><button class="x" data-delp="${q.id}" title="Person löschen">×</button></div></th>`).join('')}</tr><tr class="sec"><td colspan=${n}>Einnahmen</td></tr>`;
 S.cats.forEach((c,i)=>{if(c.t==='in')h+=rowH(c,i)});
 h+=sumH('in','Summe Einnahmen','sum')+`<tr class="sec"><td colspan=${n}>Ausgaben</td></tr>`;
 S.cats.forEach((c,i)=>{if(c.t==='out')h+=rowH(c,i)});
 h+=sumH('out','Summe Ausgaben','sum')+sumH('rest','Rest','rest')+`</table><div class="add"><button data-add=in>+ Einnahme</button><button data-add=out>+ Ausgabe</button><button data-addp=1>+ Person</button><span style="flex:1"></span><select id="cpt" style="font:inherit;font-size:13px;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:8px;padding:6px">${MN.map((m,i)=>i===cur?'':`<option value=${i} ${i===(cur+1)%12?'selected':''}>${m}</option>`).join('')}</select><button data-cp=1>Beträge kopieren nach</button></div></div>`;
 $('app').innerHTML=h;calc()}
function archView(){const ys=Object.keys(S.years).map(Number).filter(y=>y<RY).sort((a,b)=>a-b),R=n=>`<td class="${n<-0.005?'neg':n>0.005?'pos':''}">${f(n)}</td>`;
 const yt=(y,c)=>c.m.reduce((a,x)=>a+S.persons.reduce((b,q)=>b+num(x[q.id]),0),0);
 const sec=(t,l)=>{const names=[];ys.forEach(y=>S.years[y].cats.forEach(c=>{if(c.t===t&&!names.includes(c.n))names.push(c.n)}));
  return {names,rows:names.map(n=>ys.map(y=>S.years[y].cats.filter(c=>c.t===t&&c.n===n).reduce((a,c)=>a+yt(y,c),0))),l}};
 const A=sec('in','Einnahmen'),B=sec('out','Ausgaben');
 const colSum=sc=>ys.map((y,j)=>sc.rows.reduce((a,r)=>a+r[j],0));
 const ai=colSum(A),bo=colSum(B),sm=a=>a.reduce((x,y)=>x+y,0);
 let h=`<h2>Archiv – Zusammenfassung ${ys[0]}${ys.length>1?' bis '+ys[ys.length-1]:''}</h2><div class="card"><table class="grid" style="min-width:${Math.max(420,160+ys.length*100)}px"><tr><th>Position</th>${ys.map(y=>`<th data-y=${y} title="Jahr ${y} öffnen" style="cursor:pointer">${y}</th>`).join('')}<th>Gesamt</th></tr>`;
 [A,B].forEach(sc=>{h+=`<tr class="sec"><td colspan=${ys.length+2}>${sc.l}</td></tr>`;sc.names.forEach((n,i)=>{h+=`<tr><td>${esc(n)}</td>${sc.rows[i].map(v=>`<td>${f(v)}</td>`).join('')}<td class="g">${f(sm(sc.rows[i]))}</td></tr>`});
  const cs=sc===A?ai:bo;h+=`<tr class="sum"><td>Summe ${sc.l}</td>${cs.map(v=>`<td>${f(v)}</td>`).join('')}<td>${f(sm(cs))}</td></tr>`});
 h+=`<tr class="rest"><td>Rest</td>${ai.map((v,j)=>R(v-bo[j])).join('')}${R(sm(ai)-sm(bo))}</tr></table></div>`;
 $('app').innerHTML=h}
function yearView(){if(OL()){yearO();return}
 const R=n=>`<td class="${n<-0.005?'neg':n>0.005?'pos':''}">${f(n)}</td>`,rest=(m,p)=>tot('in',m,p)-tot('out',m,p);
 let h=`<h2>Monatsübersicht</h2><div class="card"><table><tr><th>Monat</th><th>Einnahmen</th><th>Ausgaben</th><th>Rest</th>${S.persons.map(q=>`<th>Rest ${esc(q.n)}</th>`).join('')}</tr>`;
 for(let m=0;m<13;m++){h+=`<tr class="${m===12?'sum':''}"><td>${m===12?'Jahr':MN[m]}</td><td>${f(tot('in',m,'g'))}</td><td>${f(tot('out',m,'g'))}</td>${R(rest(m,'g'))}${S.persons.map(q=>R(rest(m,q.id))).join('')}</tr>`}
 h+=`</table></div><h2>Summe pro Position</h2><div class="card"><table><tr><th>Position</th><th>Gesamt</th>${S.persons.map(q=>`<th>${esc(q.n)}</th>`).join('')}</tr>`;
 ['in','out'].forEach(t=>{h+=`<tr class="sec"><td colspan=${S.persons.length+2}>${t==='in'?'Einnahmen':'Ausgaben'}</td></tr>`;S.cats.forEach(c=>{if(c.t===t)h+=`<tr><td>${esc(c.n)}</td>${cols().map(p=>`<td>${f(ctot(c,12,p))}</td>`).join('')}</tr>`})});
 $('app').innerHTML=h+`</table></div>`}
function closePop(){$('pop').style.display='none';tgt=null}
const OL=()=>si===1;
const UK='ausgaben2026-ui',UD={th:'auto',ac:'',z:100,py:4,ff:'sys',bg:'anim',mo:'coins',ck:1,cz:20,cf:'sys',cc:'',cb:1,cs:1,cd:'long',ca:'right',uk:1,uz:16,uf:'sys',uc:'',ub:1,ut:'name',ua:'right',up:1,bt:'std',b1:'#2f6f5e',b2:'#6cc4ab',ba:160};let U={...UD};try{Object.assign(U,JSON.parse(STG.get(UK)||'{}'))}catch(e){}
const FF={sys:'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'ui-monospace,Menlo,Consolas,monospace'};
function saveU(){try{STG.set(UK,JSON.stringify(U))}catch(e){}}
function applyU(){const r=document.documentElement;if(U.th==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',U.th);
 if(U.ac){r.style.setProperty('--ac',U.ac);r.style.setProperty('--acb','color-mix(in srgb,'+U.ac+' 16%,var(--card))')}else{r.style.removeProperty('--ac');r.style.removeProperty('--acb')}
 r.style.setProperty('--py',U.py+'px');r.style.setProperty('--z',U.z/100);document.body.style.fontFamily=FF[U.ff]||FF.sys;document.body.dataset.bg=U.bg;if(fxK!==U.mo){fxK=U.mo;buildFx()}
 $('sTh').value=U.th;$('sAc').value=U.ac||'#2f6f5e';$('sZ').value=U.z;$('sZv').textContent=U.z+' %';$('sPy').value=U.py;$('sFf').value=U.ff;$('sBg').value=U.bg;$('sMo').value=U.mo;clkApply();usrApply();bgApply()}
let fxK='';const R=(a,b)=>a+Math.random()*(b-a);
const CO=[['1','CENT','m1',16.25],['2','CENT','m1',18.75],['5','CENT','m1',21.25],['10','CENT','m2',19.75],['20','CENT','m2',22.25],['50','CENT','m2',24.25],['1','EURO','m3',23.25],['2','EURO','m4',25.75]];
const NC=[['5','#9aa3a0'],['10','#d9534f'],['20','#4a7fd0'],['50','#e8903a'],['100','#4f9a5b'],['200','#c9a43a'],['500','#8a5ab0']],CF=['#ff6b6b','#ffd166','#06d6a0','#4cc9f0','#b388ff','#ff9f1c'],EM=['💰','💶','🐷','💸','💳'];
const MO={
coins:{dir:'up',n:16,an:'rise',cl:'coin',d:[16,32],s:i=>CO[i%8][3]*1.8,h:i=>{const c=CO[i%8];return '<span class=cw><span class="cf '+c[2]+'"><em class=ci>'+c[0]+'<small>'+c[1]+'</small></em></span><span class="cb '+c[2]+'"><em class=ci>★</em></span></span>'}},
notes:{dir:'dn',n:10,an:'fall',cl:'note',d:[14,26],s:()=>R(44,70),st:i=>';--nc:'+NC[i%7][1],h:i=>'<span class=nt>€'+NC[i%7][0]+'</span>'},
emoji:{dir:'up',n:14,an:'rise',cl:'em',d:[16,30],s:()=>R(22,40),h:i=>EM[i%5]},
stars:{dir:'st',n:30,an:'twinkle',cl:'sp',d:[3,7],s:()=>R(8,20),h:()=>'✦'},
bubbles:{dir:'up',n:20,an:'rise',cl:'bub',d:[12,26],s:()=>R(14,48),h:()=>'<span></span>'},
snow:{dir:'dn',n:34,an:'drop',cl:'sn',d:[14,28],s:()=>R(10,22),h:i=>['❄','❅','❆'][i%3]},
confetti:{dir:'dn',n:30,an:'fall',cl:'conf',d:[8,16],s:()=>R(7,12),h:i=>'<span class=cn style=background:'+CF[i%6]+'></span>'},
rain:{dir:'dn',n:22,an:'drop',cl:'rn',d:[7,14],s:()=>R(14,26),h:()=>'€'},
balloons:{dir:'up',n:10,an:'rise',cl:'bl',d:[18,34],s:()=>R(28,48),h:()=>'🎈'}};
function buildFx(){const f=$('fx');f.innerHTML='';const m=MO[U.mo]||MO.coins;f.className=m.dir;const k=innerWidth<600?.5:1;for(let i=0;i<Math.round(m.n*k);i++){const b=document.createElement('b'),s=Math.round(m.s(i)*(k<1?.75:1)),d=R(m.d[0],m.d[1]);b.className=m.cl;b.style.cssText='--x:'+R(0,96).toFixed(1)+'%;--y:'+R(0,96).toFixed(1)+'%;--s:'+s+'px;--d:'+d.toFixed(1)+'s;--dl:-'+R(0,d).toFixed(1)+'s;--sp:'+R(2.5,5.5).toFixed(1)+'s;--sx:'+R(20,70).toFixed(0)+'px;--an:'+m.an+(m.st?m.st(i):'');b.innerHTML=m.h(i);f.appendChild(b)}}
$('stb').onclick=()=>{const p=$('st');p.style.display=p.style.display==='block'?'none':'block'};
$('st').addEventListener('input',e=>{const t=e.target;if(t.id==='sAc')U.ac=t.value;else if(t.id==='sZ')U.z=+t.value;else if(t.id==='sTh')U.th=t.value;else if(t.id==='sPy')U.py=+t.value;else if(t.id==='sFf')U.ff=t.value;else if(t.id==='sBg')U.bg=t.value;else if(t.id==='sMo')U.mo=t.value;else return;saveU();applyU()});
$('sAcR').onclick=()=>{U.ac='';saveU();applyU()};$('sRs').onclick=()=>{U={...UD};saveU();applyU()};
let fitC='';function fit(){const w=innerWidth,z=w<360?.9:w<600?1:w<1024?1.05:w<1600?1.1:1.25,c=w<600?'s':w<1024?'m':'l';document.documentElement.style.setProperty('--az',z);if(fitC&&fitC!==c){fxK='';applyU()}fitC=c}
fit();let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(fit,150)});addEventListener('orientationchange',()=>setTimeout(fit,200));
const CFF={sys:FF.sys,serif:FF.serif,mono:FF.mono,round:'ui-rounded,"Trebuchet MS",Verdana,sans-serif',script:'"Brush Script MT","Segoe Script","Lucida Handwriting",cursive'};
function clkTick(){const d=new Date(),o=U.cd==='long'?{weekday:'long',day:'numeric',month:'long',year:'numeric'}:U.cd==='short'?{day:'2-digit',month:'2-digit',year:'numeric'}:{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'};
 const t=d.toLocaleTimeString('de-DE',U.cs?{hour:'2-digit',minute:'2-digit',second:'2-digit'}:{hour:'2-digit',minute:'2-digit'});
 $('clk').textContent=d.toLocaleDateString('de-DE',o)+' · '+t+' Uhr'}
function clkApply(){const e=$('clk');e.style.display=U.ck?'block':'none';e.style.fontSize=U.cz+'px';e.style.fontFamily=CFF[U.cf]||CFF.sys;e.style.color=U.cc||'';e.style.fontWeight=U.cb?'700':'400';e.style.textAlign=U.ca;
 $('cK').checked=!!U.ck;$('cZ').value=U.cz;$('cZv').textContent=U.cz+' px';$('cF').value=U.cf;$('cC').value=U.cc||'#2f6f5e';$('cB').checked=!!U.cb;$('cS').checked=!!U.cs;$('cD').value=U.cd;$('cA').value=U.ca;clkTick()}
$('st').addEventListener('input',e=>{const t=e.target,m={cK:['ck',x=>x.checked?1:0],cZ:['cz',x=>+x.value],cF:['cf',x=>x.value],cC:['cc',x=>x.value],cB:['cb',x=>x.checked?1:0],cS:['cs',x=>x.checked?1:0],cD:['cd',x=>x.value],cA:['ca',x=>x.value]}[t.id];if(!m)return;U[m[0]]=m[1](t);saveU();applyU()});
$('cCR').onclick=()=>{U.cc='';saveU();applyU()};
setInterval(clkTick,1000);
function usrApply(){const e=$('usr'),t=$('usrt'),n=window.CURN||'',f=CFF[U.uf]||CFF.sys;e.style.display=U.uk&&n?'block':'none';e.style.fontSize=U.uz+'px';e.style.fontFamily=f;e.style.color=U.uc||'';e.style.fontWeight=U.ub?'700':'400';e.style.textAlign=U.ua;
 t.textContent=U.ut==='angem'?'Angemeldet: '+n:U.ut==='hallo'?'Hallo, '+n+'!':n;
 t.style.padding=U.up?'3px 12px':'0';t.style.borderRadius=U.up?'999px':'0';t.style.background=U.up?'var(--acb)':'none';t.style.border=U.up?'1px solid var(--bd)':'0';
 $('uK').checked=!!U.uk;$('uZ').value=U.uz;$('uZv').textContent=U.uz+' px';$('uF').value=U.uf;$('uC').value=U.uc||'#2f6f5e';$('uB').checked=!!U.ub;$('uT').value=U.ut;$('uP').checked=!!U.up;$('uA').value=U.ua}
$('st').addEventListener('input',e=>{const t=e.target,m={uK:['uk',x=>x.checked?1:0],uZ:['uz',x=>+x.value],uF:['uf',x=>x.value],uC:['uc',x=>x.value],uB:['ub',x=>x.checked?1:0],uT:['ut',x=>x.value],uP:['up',x=>x.checked?1:0],uA:['ua',x=>x.value]}[t.id];if(!m)return;U[m[0]]=m[1](t);saveU();applyU()});
$('uCR').onclick=()=>{U.uc='';saveU();applyU()};
$('stc').onclick=()=>{$('st').style.display='none'};
const BP={sunset:['#ffb88c','#de6262',135],ocean:['#2193b0','#6dd5ed',160],forest:['#134e5e','#71b280',160],night:['#0f2027','#2c5364',160],rose:['#fbc2eb','#a6c1ee',135],mint:['#d4fc79','#96e6a1',135],gold:['#f7971e','#ffd200',135],lila:['#667eea','#764ba2',135]};
function lum(h){const n=parseInt(h.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function bgApply(){const b=document.body,r=document.documentElement,t=U.bt;
 if(t==='std'){b.style.background='';b.style.backgroundAttachment='';r.style.removeProperty('--otx')}
 else{b.style.background=t==='solid'?U.b1:t==='lin'?'linear-gradient('+U.ba+'deg,'+U.b1+','+U.b2+')':'radial-gradient(circle at 50% 30%,'+U.b1+','+U.b2+')';b.style.backgroundAttachment='fixed';b.style.backgroundRepeat='no-repeat';b.style.backgroundSize='cover';
  const L=t==='solid'?lum(U.b1):(lum(U.b1)+lum(U.b2))/2;r.style.setProperty('--otx',L<.2?'#f3f2ee':'#23221f')}
 $('bT').value=t;$('bC1').value=U.b1;$('bC2').value=U.b2;$('bW').value=U.ba;$('bWv').textContent=U.ba+'°';
 $('bC1').disabled=t==='std';$('bC2').disabled=t==='std'||t==='solid';$('bW').disabled=t!=='lin'}
$('st').addEventListener('input',e=>{const t=e.target;
 if(t.id==='bP'){const q=BP[t.value];if(!q)return;U.bt='lin';U.b1=q[0];U.b2=q[1];U.ba=q[2];t.value='';saveU();applyU();return}
 const m={bT:['bt',x=>x.value],bC1:['b1',x=>x.value],bC2:['b2',x=>x.value],bW:['ba',x=>+x.value]}[t.id];if(!m)return;
 U[m[0]]=m[1](t);if(U.bt==='std'&&t.id!=='bT')U.bt='lin';saveU();applyU()});
$('bR').onclick=()=>{U.bt='std';saveU();applyU()};
let gp='g';
function gridView(){const ps=OL()?[]:S.persons;if(gp!=='g'&&!ps.some(q=>q.id===gp))gp='g';const all=[...Array(12).keys(),12];const R=n=>'<td class='+(n<-0.005?'neg':n>0.005?'pos':'x0')+'>'+f(n)+'</td>';
 let h=(ps.length?'<div style=margin-bottom:8px><select id=gsel class=gs>'+['g',...ps.map(q=>q.id)].map(id=>'<option value='+id+(id===gp?' selected':'')+'>'+(id==='g'?'Gesamt':esc((ps.find(q=>q.id===id)||{}).n||''))+'</option>').join('')+'</select></div>':'')+'<div class=card><table class=grid><tr><th>'+Y+'</th>'+MN.map((m,i)=>'<th data-m='+i+' title="Monat öffnen">'+m.slice(0,3)+'</th>').join('')+'<th>Jahr</th></tr>';
 const sec=l=>'<tr class=sec><td colspan=14>'+l+'</td></tr>',row=c=>'<tr><td>'+esc(c.n)+'</td>'+all.map(m=>'<td'+(m===12?' class=yr':'')+'>'+f(ctot(c,m,gp))+'</td>').join('')+'</tr>',sm=(cl,l,fn)=>'<tr class='+cl+'><td>'+l+'</td>'+all.map(m=>fn(m)).join('')+'</tr>';
 h+=sec('Einnahmen');S.cats.forEach(c=>{if(c.t==='in')h+=row(c)});h+=sm('sum','Summe Einnahmen',m=>'<td>'+f(tot('in',m,gp))+'</td>');
 h+=sec('Ausgaben');S.cats.forEach(c=>{if(c.t==='out')h+=row(c)});h+=sm('sum','Summe Ausgaben',m=>'<td>'+f(tot('out',m,gp))+'</td>');h+=sm('rest','Rest',m=>R(tot('in',m,gp)-tot('out',m,gp)));
 $('app').innerHTML=h+'</table></div>'}
document.addEventListener('change',e=>{if(e.target.id==='gsel'){gp=e.target.value;render()}});
function migO(o){o.persons=[{id:'o',n:'Betrag'}];Object.values(o.years).forEach(y=>y.cats.forEach(c=>c.m.forEach(x=>{if(typeof x.s==='number')x.o=(typeof x.o==='number'?x.o:0)+x.s;delete x.s;delete x.sn;delete x.sa})))}
function rowO(c,i){return `<tr><td class="nm"><input class="nin" data-i=${i} value="${esc(c.n)}" title="Name ändern"><button class="lkb ${c.lk&&c.lk.length?'has':''}" data-lk=${i} title="Links (z. B. Rechnungsabfrage)">🔗${c.lk&&c.lk.length?'<sup>'+c.lk.length+'</sup>':''}</button><button class="x" data-del=${i} title="Position löschen">×</button><button class="mv" data-mv=${i} data-d="-1" title="Nach oben">▲</button><button class="mv" data-mv=${i} data-d="1" title="Nach unten">▼</button></td><td class="tot" id="g${i}" data-tot=${i} title="Klicken: Beträge eingeben"></td></tr>`}
function renderO(){let h=`<div class="card"><table style="min-width:300px"><tr><th>${MN[cur]} ${Y}</th><th>Betrag</th></tr><tr class="sec"><td colspan=2>Einnahmen</td></tr>`;S.cats.forEach((c,i)=>{if(c.t==='in')h+=rowO(c,i)});h+=`<tr class="sum"><td>Summe Einnahmen</td><td id="in-g"></td></tr><tr class="sec"><td colspan=2>Ausgaben</td></tr>`;S.cats.forEach((c,i)=>{if(c.t==='out')h+=rowO(c,i)});h+=`<tr class="sum"><td>Summe Ausgaben</td><td id="out-g"></td></tr><tr class="rest"><td>Rest</td><td id="rest-g"></td></tr></table><div class="add"><button data-add=in>+ Einnahme</button><button data-add=out>+ Ausgabe</button><span style="flex:1"></span><select id="cpt" style="font:inherit;font-size:13px;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:8px;padding:6px">${MN.map((m,i)=>i===cur?'':`<option value=${i} ${i===(cur+1)%12?'selected':''}>${m}</option>`).join('')}</select><button data-cp=1>Beträge kopieren nach</button></div></div>`;$('app').innerHTML=h;calc()}
function yearO(){const R=n=>`<td class="${n<-0.005?'neg':n>0.005?'pos':''}">${f(n)}</td>`;let h=`<h2>Monatsübersicht</h2><div class="card"><table><tr><th>Monat</th><th>Einnahmen</th><th>Ausgaben</th><th>Rest</th></tr>`;for(let m=0;m<13;m++){const a=tot('in',m,'g'),b=tot('out',m,'g');h+=`<tr class="${m===12?'sum':''}"><td>${m===12?'Jahr':MN[m]}</td><td>${f(a)}</td><td>${f(b)}</td>${R(a-b)}</tr>`}h+=`</table></div><h2>Summe pro Position</h2><div class="card"><table><tr><th>Position</th><th>Jahr</th></tr>`;[['in','Einnahmen'],['out','Ausgaben']].forEach(([t,l])=>{h+=`<tr class="sec"><td colspan=2>${l}</td></tr>`;S.cats.forEach(c=>{if(c.t===t)h+=`<tr><td>${esc(c.n)}</td><td>${f(ctot(c,12,'g'))}</td></tr>`})});$('app').innerHTML=h+`</table></div>`}
let dI=null,dL=[],dT=[],dK=[];
const pn=v=>{const s=String(v).trim().replace(',','.');return s===''?null:Number(s)};
function sumD(){return dL.reduce((a,v)=>{const n=pn(v);return a+(n===null||isNaN(n)?0:n)},0)}
function applyD(){if(dI===null)return;const x=S.cats[dI].m[cur],ks=dL.map((v,k)=>k).filter(k=>{const n=pn(dL[k]);return n!==null&&!isNaN(n)}),vals=ks.map(k=>pn(dL[k]));if(vals.length){x.l=vals;x.d=ks.map(k=>(dT[k]||'').trim());x.k=ks.map(k=>dK[k]);x.o=Math.round(vals.reduce((a,b)=>a+b,0)*100)/100}else{delete x.l;delete x.d;delete x.k;delete x.o}save();calc()}
function openD(i){dI=i;const x=S.cats[i].m[cur];dL=Array.isArray(x.l)&&x.l.length?x.l.map(dv):(typeof x.o==='number'&&x.o?[dv(x.o)]:['']);dT=dL.map((_,k)=>Array.isArray(x.d)&&x.d[k]?x.d[k]:'');dK=dL.map((v,k)=>Array.isArray(x.l)?(x.k&&x.k[k])||'i'+k:v===''?RID():'i0');drawD(dL.length-1);$('dlg').style.display='flex'}
let lI=null;
const safeU=u=>{u=String(u||'').trim();if(!u||/^(javascript|data|vbscript|file|blob):/i.test(u))return '';if(!/^https?:\/\//i.test(u))u='https://'+u.replace(/^[a-z][a-z0-9+.-]*:\/\//i,'');return u};
function openL(i){lI=i;const c=S.cats[i];if(!Array.isArray(c.lk))c.lk=[];if(!c.lk.length)c.lk.push({t:'',u:''});drawL(c.lk.length-1);$('dlg').style.display='flex'}
function drawL(foc){const c=S.cats[lI];
 $('dbody').innerHTML='<h3 style="margin:0 0 8px;font-size:16px">Links · '+esc(c.n)+'</h3>'+c.lk.map((x,k)=>{const h=safeU(x.u);
  return '<div class="lkr"><div class="dr"><input class="ltx" data-k='+k+' value="'+esc(x.t||'')+'" placeholder="Bezeichnung (z. B. Rechnungen online)"><a class="lgo" data-k='+k+(h?' href="'+esc(h)+'" target="_blank" rel="noopener noreferrer"':'')+' title="Link öffnen">↗</a><button class="x" data-lx='+k+' title="Link entfernen">×</button></div><div class="dr"><input class="lur" data-k='+k+' value="'+esc(x.u||'')+'" placeholder="https://…" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div>'}).join('')
  +'<div class="dr"><button data-ladd=1>+ Link</button></div><div class="dr"><button data-dok=1 style="width:100%">Fertig</button></div>';
 if(foc!==undefined){const e=document.querySelector('.ltx[data-k="'+foc+'"]');if(e)e.focus()}}
function closeD(){if(dI!==null)applyD();const wasL=lI!==null;
 if(wasL){const c=S.cats[lI];c.lk=(c.lk||[]).filter(x=>(x.t||'').trim()||(x.u||'').trim());if(!c.lk.length)delete c.lk;save()}
 $('dlg').style.display='none';dI=null;lI=null;if(wasL)render()}
function drawD(foc){const c=S.cats[dI];$('dbody').innerHTML='<h3 style="margin:0 0 8px;font-size:16px">'+esc(c.n)+' · '+MN[cur]+' '+Y+'</h3>'+dL.map((v,k)=>'<div class="dr"><input class="dtx" data-k='+k+' value="'+esc(dT[k]||'')+'" placeholder="Wofür? (z. B. Rate)" style="text-align:left;flex:1"><input class="din" style="width:90px;flex:none" inputmode="decimal" data-k='+k+' value="'+esc(v)+'" placeholder="Betrag"><button class="x" data-dx='+k+' title="Entfernen">×</button></div>').join('')+'<div class="dr"><button data-dadd=1>+ Betrag</button><b id="dsum" style="margin-left:auto">'+f(sumD())+' €</b></div><div class="dr"><button data-dok=1 style="width:100%">Fertig</button></div>';if(foc!==undefined){const e=document.querySelector('.dtx[data-k="'+foc+'"]');if(e)e.focus()}}
document.addEventListener('input',e=>{const t=e.target;if(t.classList.contains('dtx')){dT[+t.dataset.k]=t.value;applyD();return}if(t.classList.contains('din')){dL[+t.dataset.k]=t.value;applyD();$('dsum').textContent=f(sumD())+' €'}});
document.addEventListener('keydown',e=>{if(dI===null)return;if(e.key==='Escape')closeD();else if(e.key==='Enter'&&e.target.classList.contains('dtx')){e.preventDefault();const n=document.querySelector('.din[data-k="'+e.target.dataset.k+'"]');if(n)n.focus()}else if(e.key==='Enter'&&e.target.classList.contains('din')){e.preventDefault();dL.push('');dT.push('');dK.push(RID());drawD(dL.length-1)}});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.classList.contains('vin')){const c=S.cats[t.dataset.i],s=t.value.trim().replace(',','.');
  if(s==='')delete c.m[cur][t.dataset.p];else if(!isNaN(Number(s)))c.m[cur][t.dataset.p]=Number(s);else return;
  save();calc()}
 else if(t.classList.contains('nin')){S.cats[t.dataset.i].n=t.value;save()}
 else if(t.classList.contains('pin')){S.persons.find(q=>q.id===t.dataset.pid).n=t.value;save()}
 else if(t.classList.contains('ltx')&&lI!==null){S.cats[lI].lk[+t.dataset.k].t=t.value;save()}
 else if(t.classList.contains('lur')&&lI!==null){S.cats[lI].lk[+t.dataset.k].u=t.value;save();
  const a=document.querySelector('.lgo[data-k="'+t.dataset.k+'"]'),h=safeU(t.value);if(a){if(h){a.href=h;a.target='_blank';a.rel='noopener noreferrer'}else a.removeAttribute('href')}}
 else if(t.id==='ttl'){S.title=t.value;t.size=Math.max(8,t.value.length);save()}
 else if(t.id==='bnk'){const o='Ausgaben '+bank();STG.set(BK_K,t.value);if(S.title===o||S.title===o.trim()){S.title=('Ausgaben '+t.value).trim();$('ttl').value=S.title;$('ttl').size=Math.max(8,S.title.length||8)}save();yrs()}
 else if(t.id==='pt'&&tgt){S.cats[tgt.i].m[cur][tgt.p+'n']=t.value;upd()}
 else if(t.id==='pm'&&tgt){S.cats[tgt.i].m[cur][tgt.p+'a']=t.checked?1:0;upd()}});
function upd(){save();const x=S.cats[tgt.i].m[cur],b=document.querySelector(`[data-nb][data-i="${tgt.i}"][data-p="${tgt.p}"]`);
 if(b){const has=x[tgt.p+'n']||x[tgt.p+'a'];b.classList.toggle('has',!!has);b.textContent=x[tgt.p+'a']?'a':'✎';b.title=x[tgt.p+'n']||'Notiz / Markierung'}}
function arm(t,fn){if(t.classList.contains('arm')){fn();return}
 document.querySelectorAll('.x.arm').forEach(b=>{b.classList.remove('arm');b.textContent='×'});
 t.classList.add('arm');t.textContent='löschen?';clearTimeout(armT);armT=setTimeout(()=>{t.classList.remove('arm');t.textContent='×'},3000)}
document.addEventListener('click',e=>{
 const t=e.target;
 if(t.dataset.sh!==undefined){si=+t.dataset.sh;K=SH[si][1];S=load();archSum=false;$('bk').style.display='none';render();return}
 if(t.dataset.mv!==undefined){const i=+t.dataset.mv,d=+t.dataset.d,ty=S.cats[i].t;let j=i+d;while(j>=0&&j<S.cats.length&&S.cats[j].t!==ty)j+=d;if(j>=0&&j<S.cats.length){[S.cats[i],S.cats[j]]=[S.cats[j],S.cats[i]];save();render()}return}
 const lb=t.closest&&t.closest('[data-lk]');if(lb){openL(+lb.dataset.lk);return}
 if(t.dataset.ladd&&lI!==null){S.cats[lI].lk.push({t:'',u:''});drawL(S.cats[lI].lk.length-1);return}
 if(t.dataset.lx!==undefined&&lI!==null){S.cats[lI].lk.splice(+t.dataset.lx,1);if(!S.cats[lI].lk.length)S.cats[lI].lk.push({t:'',u:''});save();drawL();return}
 if(t.dataset.tot!==undefined){openD(+t.dataset.tot);return}
 if(t.dataset.dadd){dL.push('');dT.push('');dK.push(RID());drawD(dL.length-1);return}
 if(t.dataset.dx!==undefined){dL.splice(+t.dataset.dx,1);dT.splice(+t.dataset.dx,1);dK.splice(+t.dataset.dx,1);if(!dL.length){dL=[''];dT=[''];dK=[RID()]}applyD();drawD();return}
 if(t.dataset.dok||t.id==='dlg'){closeD();return}
 if(t.dataset.cp){const to=+$('cpt').value,has=S.cats.some(c=>S.persons.some(q=>num(c.m[to][q.id])));
  if(has&&!t.dataset.arm){t.dataset.arm=1;t.textContent=MN[to]+' hat Werte – überschreiben?';setTimeout(()=>{if(t.isConnected){t.textContent='Beträge kopieren nach';delete t.dataset.arm}},3000);return}
  S.cats.forEach(c=>S.persons.forEach(q=>{const v=c.m[cur][q.id];if(typeof v==='number')c.m[to][q.id]=v;else delete c.m[to][q.id]}));if(OL())S.cats.forEach(c=>{const l=c.m[cur].l,d=c.m[cur].d;if(l){c.m[to].l=l.slice();c.m[to].d=(d||[]).slice();c.m[to].k=(c.m[cur].k||l.map((_,i)=>'i'+i)).slice()}else{delete c.m[to].l;delete c.m[to].d;delete c.m[to].k}});save();cur=to;render();return}
 if(t.dataset.m!==undefined){cur=+t.dataset.m;render();return}
 if(t.dataset.asum){archSum=true;render();return}
 if(t.dataset.y){Y=+t.dataset.y;archSum=false;render();return}
 if(t.dataset.arch){const ps=Object.keys(S.years).map(Number).filter(y=>y<RY).sort((a,b)=>a-b);if(ps.length){if(Y>=RY)Y=ps[ps.length-1];archSum=true}render();return}
 if(t.dataset.dely){if(t.dataset.arm){const dy=+t.dataset.dely;delete S.years[dy];const ks=Object.keys(S.years).map(Number).sort((a,b)=>a-b),pp=ks.filter(y=>y<RY);Y=dy<RY&&pp.length?pp[pp.length-1]:RY;if(!S.years[Y])Y=ks[ks.length-1];archSum=dy<RY&&Y<RY;save();render();return}
  t.dataset.arm=1;const old=t.textContent;t.textContent='Wirklich löschen? Alle Beträge '+t.dataset.dely+' gehen verloren';t.style.background='var(--neg)';t.style.color='#fff';setTimeout(()=>{if(t.isConnected){t.textContent=old;delete t.dataset.arm;t.style.background='';t.style.color='var(--neg)'}},4000);return}
 if(t.dataset.addy){const ny=Math.max(...Object.keys(S.years).map(Number))+1;S.years[ny]={cats:blank(S.cats)};Y=ny;archSum=false;save();render();return}
 if(t.dataset.add){const ty=t.dataset.add;let at=S.cats.map(c=>c.t).lastIndexOf(ty)+1;
  S.cats.splice(at,0,{id:RID(),n:'Neue Position',t:ty,m:Array.from({length:12},()=>({}))});save();render();
  const el=document.querySelector(`.nin[data-i="${at}"]`);if(el){el.focus();el.select()}return}
 if(t.dataset.addp){const id='p'+Date.now();S.persons.push({id,n:'Neue Person'});save();if(cur===12)cur=new Date().getMonth();render();
  const el=document.querySelector(`.pin[data-pid="${id}"]`);if(el){el.focus();el.select()}return}
 if(t.dataset.del!==undefined){arm(t,()=>{S.cats.splice(+t.dataset.del,1);save();render()});return}
 if(t.dataset.delp){if(S.persons.length<2){t.title='Mindestens eine Person nötig';return}
  arm(t,()=>{const id=t.dataset.delp;S.persons=S.persons.filter(q=>q.id!==id);Object.values(S.years).forEach(y=>y.cats.forEach(c=>c.m.forEach(x=>{delete x[id];delete x[id+'n'];delete x[id+'a']})));save();render()});return}
 if('nb' in t.dataset){tgt={i:+t.dataset.i,p:t.dataset.p};const x=S.cats[tgt.i].m[cur],r=t.getBoundingClientRect(),p=$('pop');
  $('pt').value=x[tgt.p+'n']||'';$('pm').checked=!!x[tgt.p+'a'];p.style.display='block';
  p.style.top=(r.bottom+scrollY+4)+'px';p.style.left=Math.max(8,Math.min(r.right+scrollX-230,innerWidth-240))+'px';$('pt').focus();return}
 if(t.id==='pc'){closePop();return}
 if(!t.closest('#pop'))closePop();
 if(t.id==='bkb'){const b=$('bk');b.style.display=b.style.display==='block'?'none':'block';$('bkt').value=JSON.stringify(S)}
 if(t.id==='bfs')STG.backup();if(t.id==='bfl')$('bff').click();
 if(t.id==='bkc'){$('bkt').select();try{navigator.clipboard.writeText($('bkt').value)}catch(x){try{document.execCommand('copy')}catch(y){}}t.textContent='Kopiert ✓';setTimeout(()=>t.textContent='Kopieren',1500)}
 if(t.id==='bkl'){try{const o=JSON.parse($('bkt').value);if(!o.cats&&!o.years)throw 0;if((o.persons||[]).some(q=>q.n==='Betrag')!==OL()&&!confirm('Dieser Text scheint zur anderen Tabelle zu gehören. Trotzdem in „'+shN(si)+'“ laden?'))return;S=fix(o);save();render();t.textContent='Geladen ✓'}catch(x){t.textContent='Ungültig'}setTimeout(()=>t.textContent='Aus Feld laden',1500)}
 if(t.id==='zero'){if(t.dataset.arm){S.cats.forEach(c=>c.m=c.m.map(()=>Object.fromEntries(S.persons.map(q=>[q.id,0]))));save();render();t.textContent='Alle Beträge auf 0';delete t.dataset.arm}
  else{t.dataset.arm=1;t.textContent='Wirklich alles auf 0?';setTimeout(()=>{t.textContent='Alle Beträge auf 0';delete t.dataset.arm},3000)}}
 if(t.id==='rst'){if(t.dataset.arm){S=fix(def());save();render();t.textContent='Zurücksetzen';delete t.dataset.arm}
  else{t.dataset.arm=1;t.textContent='Wirklich? (Startzustand)';setTimeout(()=>{t.textContent='Zurücksetzen';delete t.dataset.arm},3000)}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePop();if(lI!==null)closeD()}});
applyU();render();
/* Solange jemand tippt oder ein Fenster offen ist, wird nichts von außen übernommen */
const typing=()=>{const a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest('.w,#dlg,#pop')&&!a.closest('#st')&&a.id!=='bkt')};
let last=Date.now();['input','pointerdown','keydown'].forEach(n=>document.addEventListener(n,()=>{last=Date.now()},true));
window.APP={
 busy:()=>dI!==null||lI!==null||tgt!==null||typing()||!!document.querySelector('.arm,[data-arm]'),
 idle:()=>Date.now()-last,
 finish(){if(dI!==null||lI!==null)closeD();closePop();if(typing())document.activeElement.blur()},
 reload(){const y=scrollY,x=[...document.querySelectorAll('#app .card,.tabs')].map(e=>e.scrollLeft);S=load();if(Y<RY&&!S.years[Y])archSum=false;render();[...document.querySelectorAll('#app .card,.tabs')].forEach((e,i)=>{e.scrollLeft=x[i]||0});scrollTo(0,y)}};
}
