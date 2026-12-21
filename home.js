/* Filme: Reihenfolge hier = Reihenfolge auf der Seite.
   v = youtube:ID oder vimeo:ID[:HASH] (weglassen = noch nicht fertig), s = Länge in Sekunden, loop = Vorschau, c = Credits */
/* Handy: kleinere Bilder und Loops */
const M='media/', PH=matchMedia('(max-width:760px)').matches, T=M+(PH?'thumbs/m/':'thumbs/'), LP=n=>M+'preview-'+n+(PH&&n!=='denali'?'-m':'')+'.mp4';
const FILMS=[
{id:'denali',t:'Denali auf die harte Tour',role:'Senior editor',kind:'Short documentary',client:'Tobias Renggli',year:2026,v:'youtube:qEK9n64dlRE',s:1430,loop:LP('denali'),c:'Director: Theresa Berenz; Senior editor: Timothé Kimmel; Camera: Heli Hoffmann, Tobias Renggli; Color grading: Miranda Malu; VFX: Nico Dörle'},
{id:'gipfeli',t:'Gipfeli of Switzerland',role:'Junior editor',kind:'Documentary',client:'Tobias Renggli',year:2024,v:'youtube:c_zBys_uTHk',s:58,img:T+'gipfeli.jpg',award:'Official selection EOFT 2025, second place in the audience award',c:'Production: Simon Straetker; Director: Simon Straetker; Camera: Simon Straetker, Theresa Berenz, Janika Kamm, Janis Klinkenberg, Sammy Theurer, Heli Hoffmann, Milo Zanecchia; Drone: Janis Klinkenberg, Simon Straetker; Edit: Janika Kamm; Junior editor: Timothé Kimmel; Animation: Nico Dörle; Color grading: Silvia Lombardo; Sound design: Bony Stoev'},
{id:'fehl',t:'Fehl am Platz',role:'Director and editor',kind:'Short film',year:2026,v:'vimeo:1159707051',s:95,loop:LP('fehl'),c:'Director, writer, lighting: Timothé Kimmel; Camera, lighting: Christian Thiele; Sound, production assistant: Émile Tiemann, Tim Helgers; Set runner: Noelle Schubert; Edit: Timothé Kimmel; Grading, sound design: Christian Thiele; Cast: Dirk Baier (coach), Johannes Oeljeklaus (player)'},
{id:'night',t:'Why I needed a night outside. Solo.',role:'Editor and VFX',kind:'Travel vlog',client:'Wiebke Lühmann',year:2025,v:'youtube:lmGJY6_9Zt0',s:607,img:T+'night-outside.jpg',c:'Filmed by: Wiebke Lühmann; Edit, VFX: Timothé Kimmel'},
{id:'autumn',t:'Autumn',role:'Camera and editor',kind:'Mountain bike film',year:2024,v:'youtube:7GFW0JM0Wo0',s:19,loop:LP('autumn'),c:'Camera: Timothé Kimmel, Jonas Vogel; Edit: Timothé Kimmel; Rider: Julius Kowaltschik'},
{id:'fujifilm',t:'Visual Storytelling with Sarah Ziegler',role:'Editor and VFX',kind:'Trailer',client:'Fujifilm, Black Forest Collective',year:2023,v:'vimeo:836962035:14b866cf9f',s:60,img:T+'fujifilm.jpg',c:'Production: Simon Straetker; Director: Chris Keller; Camera: Chris Keller; Drone: Tim Henn; Edit (full version): Janika Kamm; Edit (short version): Timothé Kimmel; Text, narrator: Sarah Ziegler; Color grading: Chris Keller; VFX: Timothé Kimmel; Sound design: Lukas Krüger'},
{id:'enliven',t:'enliven',role:'',kind:'Mountain bike film',note:'In post-production',s:180,img:T+'enliven.jpg',c:''}];
const len=s=>s<60?s+' sec':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min';
const line=f=>[f.kind,f.client&&'for '+f.client,f.year].filter(Boolean).join(', ').replace(', for',' for');
const $=q=>document.querySelector(q);
function embed(f){const[k,id,h]=f.v.split(':');return k==='youtube'?`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&loop=1&playlist=${id}`:`https://player.vimeo.com/video/${id}?${h?`h=${h}&`:''}autoplay=1&loop=1&dnt=1&title=0&byline=0&portrait=0`}

/* Der Filmstreifen ist die Seite: Scrollen schiebt ihn unter dem Abspielkopf durch. Erst Titelbild, dann Vorschau-Loop. */
/* Ein Clip pro Film: Loop, sonst das Titelbild. */
const CUTS=Object.fromEntries(FILMS.map(f=>[f.id,[[f.id==='denali'?'':f.loop?'loop':f.img,1.78]]]));
const THUMB={fehl:T+'fehl-am-platz.jpg?v=2',autumn:T+'autumn.jpg?v=2'};
const SHORT={denali:'Denali',gipfeli:'Gipfeli',fehl:'Fehl am Platz',night:'A night outside',autumn:'Autumn',fujifilm:'Fujifilm',enliven:'enliven'};
const reel=$('#reel'),pin=$('.pin'),track=$('.track'),open7=$('.open'),name7=$('h1'),now7=$('.now'),tc=$('.tc'),idx=$('.index'),hero7=$('.open video'),css=document.documentElement.style;
/* Name: schwarz auf Weiß, weiß im Bild (zweite Ebene im Video, an dessen Kante beschnitten) */
const inv=document.createElement('div');inv.className='inv';inv.setAttribute('aria-hidden','true');const name2=name7.cloneNode(true);inv.append(name2);open7.append(inv);
const dThumb=new Image();dThumb.src=T+'denali.jpg?v=2';dThumb.alt='';dThumb.className='dthumb';open7.append(dThumb);
const MAIL='timothe@kimmel24.de',RATIO=PH?1:1.6,/* Handy: etwas mehr Scrollweg pro Film */WAIT=700,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
FILMS.forEach(f=>{const a=document.createElement(f.v?'a':'div');a.className='film';if(f.v){a.dataset.film='#film/'+f.id;a.tabIndex=0;a.setAttribute('role','link')}a.setAttribute('aria-label',f.t);
 a.innerHTML=CUTS[f.id].map(([s,r])=>!s?`<i class="gap" data-r="${r}"></i>`:s==='loop'?`<span class="cell" data-r="${r}"><img src="${THUMB[f.id]}" alt="" draggable="false"><video src="${f.loop}" muted loop playsinline preload="metadata"></video></span>`:`<span class="cell push" data-r="${r}"><img src="${s}" alt="" draggable="false"></span>`).join('');a.insertAdjacentHTML('beforeend',f.v?'<i class="tri"></i>':'<span class="post">In post-production</span>');if(!f.v)a.classList.add('wip');track.append(a)});open7.insertAdjacentHTML('beforeend','<i class="tri"></i>');
const slot=$('.slot'),last=$('#contact'),LASTF=FILMS.length-1;if(matchMedia('(pointer:coarse)').matches){$('.how').textContent='Tell me about your film:'}
idx.innerHTML=[...FILMS.map(f=>SHORT[f.id]),'Your film'].map((t,i)=>`<li><a href="#" data-i="${i}">${t}</a></li>`).join('');
const items=[...track.children];let filmOpen=false,timer=0,live=false,shown=false,W,H,AX,TOP,SH,LEAD,geo=[],max=0,cur=null,sy=null,act=-1,raf=0,small;
const mix=(a,b,e)=>a+(b-a)*e,cl=x=>Math.min(Math.max(x,0),1);
/* Nur schreiben, was sich geändert hat (schont das Handy beim Scrollen) */
const put=(el,k,v)=>{const c=el._c||(el._c={});if(c[k]!==v){c[k]=v;el.style[k]=v}},vars={},cv=(k,v)=>{if(vars[k]!==v){vars[k]=v;css.setProperty(k,v)}};let W0=0,WO=58,FS=16,NH=0,WS=null,TCH='';const DK=matchMedia('(prefers-color-scheme:dark)');DK.addEventListener?.('change',()=>draw(true));
/* Name genau so breit wie der Satz darunter (bündig links und rechts), nur Desktop; Handy: fester Wert im CSS */
function fitName(){const who=$('.who');name7.style.fontSize=name2.style.fontSize='';name7.style.whiteSpace='nowrap';const r=document.createRange();r.selectNodeContents(who);const ww=r.getBoundingClientRect().width,nw=name7.scrollWidth,f=parseFloat(getComputedStyle(name7).fontSize);name7.style.whiteSpace='';if(!small&&ww>0&&nw>0)name7.style.fontSize=name2.style.fontSize=(f*ww/nw).toFixed(2)+'px'}
function layout(){const cs=getComputedStyle(document.documentElement);W=document.documentElement.clientWidth;H=pin.offsetHeight;TOP=track.offsetTop;SH=track.offsetHeight;small=W<=760;AX=small?18:innerWidth*.3;LEAD=H*.9;
 track.querySelectorAll('[data-r]').forEach(c=>c.style.width=Math.round(Math.min(c.dataset.r*SH,small?W*1.1:1e9))+'px');
 geo=items.map(i=>({x:i.offsetLeft,w:i.offsetWidth}));max=geo.at(-1).x+geo.at(-1).w*.5;reel.style.height=LEAD+max/RATIO+H*1.2+'px';W0=track.querySelector('.gap').offsetWidth;name2.style.whiteSpace=name7.style.whiteSpace='';fitName();{const w=$('.who');WO=pin.getBoundingClientRect().bottom-w.getBoundingClientRect().top+(small?-2:3)}FS=parseFloat(getComputedStyle(name7).fontSize);WS=null;open7._c={};name7._c={};name2._c={};draw(true)}
const yOf=i=>reel.offsetTop+LEAD+geo[i].x/RATIO+1;
function target(){return Math.min(Math.max((getY()-reel.offsetTop-LEAD)*RATIO,0),max)}
function sync(e){if(e!==undefined)shown=e>.95;pin.classList.toggle('ready',live&&shown);pin.classList.toggle('shown',shown)}
function start(i){if(filmOpen)return;live=true;items[i].classList.add('live');if(i===0)open7.classList.remove('back');const v=items[i].querySelector('video');if(v){v.currentTime=0;v.play().catch(()=>{})}sync()}
/* Touch: Streifen folgt dem Finger direkt (kein Nachlaufen) */
const TOUCH=matchMedia('(pointer:coarse)').matches;
/* Handy wie auf der alten Seite: <body> ist der Scrollbereich (CSS), sonst klappt Safari die Adressleiste
   ständig auf und zu und meldet die Position nur stockend → Ruckeln. Desktop: unverändert das Fenster. */
const SCR=TOUCH?document.body:null,SC=SCR||window,getY=()=>SCR?SCR.scrollTop:scrollY,toY=(y,b)=>SC.scrollTo({top:y,behavior:b});
function draw(now){const t=target(),y=getY();if(cur===null||now||still||TOUCH)cur=t;else cur+=Math.abs(t-cur)<.4?t-cur:(t-cur)*.16;
 /* Desktop: Startbild folgt dem Mausrad weich statt in Rastschritten */if(sy===null||now||still||TOUCH)sy=y;else sy+=Math.abs(y-sy)<.4?y-sy:(y-sy)*.18;
 const p=cl((sy-reel.offsetTop)/LEAD),e=p*p*(3-2*p),w0=W0;
 track.style.transform=`translate3d(${AX-cur+(1-e)*W}px,0,0)`;
 const s=open7.style,ox=mix(0,AX-cur,e),oy=mix(0,TOP,e);put(open7,'transform',`translate3d(${ox}px,${oy}px,0)`);put(inv,'transform',`translate3d(${-ox}px,${-oy}px,0)`);put(open7,'width',mix(W,w0,e)+'px');put(open7,'height',mix(H,SH,e)+'px');put(open7,'visibility',cur>w0+AX?'hidden':'');
 const fs=FS,k=mix(1,(small?24:30)/fs,e),g=small?18:Math.min(Math.max(innerWidth*.026,18),40),ws='nowrap';
 if(ws!==WS){WS=ws;name2.style.whiteSpace=name7.style.whiteSpace=ws;NH=name7.offsetHeight}const nh=NH,op='1',tf=`translate(${g}px,${mix(H-nh-WO,(TOP-fs*k*.92)/2,e)}px) scale(${k})`;
 put(name7,'opacity',op);put(name2,'opacity',op);put(name7,'transform',tf);put(name2,'transform',tf);
 const c=Math.round(mix(255,DK.matches?236:20,cl((e-.4)/.12)));cv('--nav',`rgb(${c},${c},${c})`);cv('--txt',String(cl(1-e*3)));cv('--line',String(cl((e-.7)/.3)));
 now7.classList.toggle('off',e<.9);idx.classList.toggle('off',e<.9);
 sync(e);let i=geo.findIndex(g=>cur<g.x+(PH?g.w*.75:g.w+14));/* Handy: nächster Film startet, wenn der Strich drei Viertel des aktuellen Films erreicht */if(cur>=max-2||i<0)i=geo.length-1;if(i!==act)show(i);
 const f=FILMS[i];if(f){const q=cl((cur-geo[i].x)/geo[i].w)*f.s,m=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(Math.floor(x%60)).padStart(2,'0');const h=f.v?`<b>${m(q)}</b>of ${m(f.s)}`:'';if(h!==TCH){TCH=h;tc.innerHTML=h}}else if(TCH!=='0'){TCH='0';tc.innerHTML='<b>00:00</b>'}
 raf=Math.abs(target()-cur)>.4||Math.abs(getY()-sy)>.4?requestAnimationFrame(()=>draw()):0}
function show(i){act=i;const f=FILMS[i],q=s=>now7.querySelector(s);
 q('h2').textContent=f?f.t:'Your film';now7.classList.toggle('long',!!f&&f.t.length>28);
 q('.l1').textContent=f?line(f)+(f.role?'. '+f.role+'.':''):(matchMedia('(pointer:coarse)').matches?'Tell me about it:':'Drag a file onto the timeline or write to');
 if(f)q('.l2').textContent=f.award||(f.v?f.note||'':'Not out yet');else q('.l2').textContent=MAIL;
 const b=q('.play');b.hidden=f&&!f.v;b.classList.toggle('txt',!!f);b.href=f?'#film/'+f.id:'mailto:'+MAIL;b.textContent=f?'Play film, '+len(f.s):'Write an email';
 idx.querySelectorAll('a').forEach((a,j)=>j===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 if(small){const a=idx.children[i].firstChild;idx.scrollTo({left:a.offsetLeft-(idx.clientWidth-a.offsetWidth)/2,behavior:still?'auto':'smooth'})}
 clearTimeout(timer);live=false;items.forEach((it,j)=>{it.classList.toggle('on',j===i);if(j!==i){it.classList.remove('live');it.querySelector('video')?.pause()}});pin.classList.toggle('first',i===0);if(i>0)open7.classList.add('back');
 if(f){timer=setTimeout(()=>start(i),WAIT)}sync();
 i===0&&!filmOpen?hero7.play().catch(()=>{}):hero7.pause()}
/* Schluss: der leere Clip fährt von rechts an den Abspielkopf */
function slide(){const r=last.getBoundingClientRect(),p=still?1:cl((innerHeight-r.top)/(innerHeight*.75));put(slot,'transform',`translate3d(${(1-p)*(1-p)*70}%,0,0)`)}
SC.addEventListener('scroll',slide,{passive:true});addEventListener('resize',slide);
const go=y=>toY(y,still?'auto':'smooth');
/* Handy: in jedem Bild die Scrollposition direkt lesen (wie die alte Seite), solange sich etwas bewegt */
let poll=0,idle=0,lastY=-1;function tick(){const y=getY();if(y!==lastY){lastY=y;idle=0;draw();slide()}else idle++;poll=idle<30?requestAnimationFrame(tick):0}
const kick=()=>{idle=0;if(!poll)poll=requestAnimationFrame(tick)};
if(TOUCH){SC.addEventListener('scroll',kick,{passive:true});['touchstart','touchmove','touchend'].forEach(t=>document.addEventListener(t,kick,{passive:true}))}
else addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>draw())},{passive:true});
let lw=0;addEventListener('resize',()=>{if(innerWidth!==lw||!small){lw=innerWidth;layout()}});addEventListener('load',layout);document.fonts?.ready.then(layout);layout();slide();
idx.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go(+a.dataset.i>LASTF?last.offsetTop:yOf(+a.dataset.i))}});
$('nav').addEventListener('click',e=>{const h=e.target.getAttribute('href');if(!h)return;e.preventDefault();go(h==='#films'?yOf(0):$(h).offsetTop)});
items.forEach((it,i)=>it.addEventListener('focus',()=>{if(it.matches(':focus-visible'))toY(yOf(i),'instant')}));
/* Handy: seitlich wischen bewegt den Streifen */
['touchstart','touchmove'].forEach(t=>idx.addEventListener(t,e=>e.stopPropagation(),{passive:true}));/* Filmliste wischt für sich */
/* Handy: im Filmbereich folgt der Streifen dem Finger direkt, seitlich wie nach unten, mit kurzem Nachgleiten */
let tx=null,ty=0,lock=0,v=0,lt=0,glide=0,nat=false;const pinEnd=()=>reel.offsetTop+reel.offsetHeight-innerHeight;/* hier endet der Filmbereich */const stopGlide=()=>{cancelAnimationFrame(glide);glide=0};
pin.addEventListener('touchstart',e=>{stopGlide();tx=e.touches[0].clientX;ty=e.touches[0].clientY;lock=0;v=0;nat=getY()>=pinEnd()-2;/* nach den Filmen: ganz normales Scrollen */lt=performance.now()},{passive:true});
pin.addEventListener('touchmove',e=>{if(nat||e.touches.length>1)return;const x=e.touches[0].clientX,y=e.touches[0].clientY;
 if(!lock){const dx=Math.abs(x-tx),dy=Math.abs(y-ty);if(getY()<=0&&y>ty&&dy>=dx){nat=true;return}/* ganz oben nach unten ziehen: normales Neuladen bleibt */
  e.preventDefault();if(dx<10&&dy<10)return;lock=dx>dy*2?1:2}
 e.preventDefault();const d=lock===1?(tx-x)/RATIO:(ty-y)*(getY()<pinEnd()-1?1.4:1),/* nach unten: im Filmbereich zählt jeder Fingerweg etwas mehr, danach normal */n=performance.now(),dt=Math.max(n-lt,1);v=v*.4+(d/dt)*.6;lt=n;SC.scrollBy({top:d,behavior:'instant'});tx=x;ty=y},{passive:false});
pin.addEventListener('touchend',()=>{if(nat||!lock||performance.now()-lt>80||Math.abs(v)<.15)return;const vert=lock===2,cap=vert?7:4,dk=vert?.955:.93;let s=Math.max(Math.min(v,cap),-cap)*16,last=performance.now();
 const step=n=>{const f=Math.min((n-last)/16,3);last=n;s*=Math.pow(dk,f);if(Math.abs(s)<.5){glide=0;return}const y=getY(),e2=pinEnd();if(s>0&&y+s*f>=e2){if(y<e2)SC.scrollBy({top:e2-y,behavior:'instant'});glide=0;return}/* Schwung stoppt am Ende der Filme */SC.scrollBy({top:s*f,behavior:'instant'});glide=requestAnimationFrame(step)};glide=requestAnimationFrame(step)},{passive:true});
/* Datei ablegen: kurzer Hinweis, dann öffnet sich die Mail mit den Dateinamen (kein Upload) */
const files=e=>[...(e.dataTransfer?.types||[])].includes('Files');let depth=0;const drag=v=>document.body.classList.toggle('dragging',v);
addEventListener('dragenter',e=>{if(files(e)&&depth++===0)drag(true)});addEventListener('dragleave',()=>{if(--depth<=0){depth=0;drag(false)}});
addEventListener('dragover',e=>{if(files(e)){e.preventDefault();e.dataTransfer.dropEffect=slot.contains(e.target)?'copy':'none';slot.classList.toggle('over',slot.contains(e.target))}});
addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();depth=0;drag(false);slot.classList.remove('over');if(!slot.contains(e.target))return;
 const l=[...e.dataTransfer.files],sz=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e6?Math.round(n/1e6)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
 const hint=slot.querySelector('.hint');hint.textContent='Opening your email. Nothing is uploaded.';slot.classList.add('got');
 const body='Hi Timothé,\n\nI would like to work with you on my film. Footage:\n'+l.map(f=>'- '+f.name+' ('+sz(f.size)+')').join('\n')+'\n\n';
 setTimeout(()=>location.href=slot.href+'?subject='+encodeURIComponent('Footage for my film')+'&body='+encodeURIComponent(body),1100);setTimeout(()=>{slot.classList.remove('got');hint.textContent='Drop to email me. Nothing is uploaded.'},6000)});

/* Film-Fenster wie auf der Online-Seite: liegt über der Seite, Pfeile zum vorigen/nächsten Film */
const LAUREL = (() => {
  const R = 34, CX = 40, CY = 42, A0 = 100, A1 = 238, rad = d => d * Math.PI / 180;
  const pt = d => [CX + R * Math.cos(rad(d)), CY + R * Math.sin(rad(d))];
  const leaf = ([x, y], len, w, deg) =>
    `<path d="M0 0C${(len * .25).toFixed(1)} ${-w} ${(len * .75).toFixed(1)} ${-w * .9} ${len} 0C${(len * .7).toFixed(1)} ${w * .55} ${(len * .25).toFixed(1)} ${w * .6} 0 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(0)})"/>`;
  let l = '';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), d = A0 + 10 + t * (A1 - A0 - 22), tan = d + 90;
    const len = 17 - t * 5, w = 6.4 - t * 1.6;
    l += leaf(pt(d), len, w, tan - 38);            // außen
    l += leaf(pt(d + 6), len * .82, w * .8, tan + 30); // innen
  }
  l += leaf(pt(A1 - 4), 12, 4.6, A1 + 90 - 6);      // Spitze
  const [x0, y0] = pt(A0), [x1, y1] = pt(A1 - 4);
  return `<svg class="lb-laurel-b" viewBox="0 0 50 80" aria-hidden="true"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>${l}</svg>`;
})();
const LAURELS={gipfeli:'Official Selection: EOFT 2025; Audience Award: 2nd Place'};
const lb=document.createElement('div');lb.id='lb';lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');
lb.innerHTML='<button class="x">Close</button><button class="step prev" aria-label="Previous film"></button><button class="step next" aria-label="Next film"></button><div class="in"><div class="fr"></div><div class="mob"><button class="prev">Previous</button><button class="next">Next</button></div><div class="tx"></div></div>';
document.body.append(lb);
const LIST=FILMS.filter(f=>f.v);let on=null,from=null,tabbed=false;/* tabbed: Film wurde per Tab+Enter geöffnet, dann geht der Fokus danach zurück */
function showFilm(f,step){on=f;lb.setAttribute('aria-label',f.t);
 lb.querySelector('.fr').innerHTML=`<iframe src="${embed(f)}" title="${f.t}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
 const facts=[['Role',f.role],['Format',f.kind],['Client',f.client],['Year',f.year]].filter(x=>x[1]),cr=f.c.split('; ').map(x=>{const[a,...b]=x.split(': ');return[a,b.join(': ')]}),dl=(c,a)=>`<dl class="${c}">${a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
 const la=(LAURELS[f.id]||'').split(';').filter(Boolean).map(t=>{const[a,b]=t.split(':').map(x=>x.trim());return`<span class="la">${LAUREL}<span><small>${a}</small><b>${b||''}</b></span>${LAUREL.replace('<svg','<svg style="transform:scaleX(-1)"')}</span>`}).join('');
 lb.querySelector('.tx').innerHTML=`<div class="hd"><h2>${f.t}</h2>${la}</div>`+dl('facts',facts)+dl('cr',cr);lb.scrollTop=0;
 if(step)toY(yOf(FILMS.indexOf(f)),'instant')}
function openLb(f,el){from=el;tabbed=!!document.querySelector(':focus-visible');filmOpen=true;clearTimeout(timer);document.querySelectorAll('video').forEach(v=>v.pause());lb.hidden=false;(SCR||document.documentElement).style.overflow='hidden';showFilm(f,false);lb.querySelector('.x').focus({preventScroll:true})}
function closeLb(){lb.hidden=true;lb.querySelector('.fr').innerHTML='';(SCR||document.documentElement).style.overflow='';filmOpen=false;cur=target();draw(true);start(act);if(act===0)hero7.play().catch(()=>{});
 if(!tabbed||matchMedia('(pointer:coarse)').matches)document.activeElement?.blur();else now7.querySelector('.play').focus({preventScroll:true})}
const stepLb=d=>showFilm(LIST[(LIST.indexOf(on)+d+LIST.length)%LIST.length],true);
/* Filme ohne href: sonst zeigt der Browser beim Drüberfahren unten links die Adresse an */
{const h=open7.getAttribute('href');open7.dataset.film=h;open7.removeAttribute('href');open7.tabIndex=0;open7.setAttribute('role','link')}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#film/"],[data-film]');if(!a)return;e.preventDefault();e.stopPropagation();const h=a.dataset.film||a.getAttribute('href');openLb(FILMS.find(f=>'#film/'+f.id===h),a)},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('[data-film]')){e.preventDefault();e.target.click()}});
lb.addEventListener('click',e=>{if(e.target.closest('.x')||e.target===lb)closeLb();else if(e.target.closest('.prev'))stepLb(-1);else if(e.target.closest('.next'))stepLb(1)});
addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft'){e.preventDefault();stepLb(-1)}if(e.key==='ArrowRight'){e.preventDefault();stepLb(1)}
 if(e.key==='Tab'){const a=[...lb.querySelectorAll('button,iframe')].filter(x=>x.offsetParent!==null||getComputedStyle(x).position==='fixed'),i=a.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&i===a.length-1){e.preventDefault();a[0].focus()}}});
{const m=location.hash.match(/^#film\/(\w+)/),f=m&&LIST.find(x=>x.id===m[1]);if(f){history.replaceState(null,'',location.pathname);addEventListener('load',()=>openLb(f,null))}}
/* Sprung von anderen Seiten: #films (früher #work), #about, #contact */
if(/^#(films|work|about|contact)$/.test(location.hash)){const h=location.hash;addEventListener('load',()=>setTimeout(()=>toY(/films|work/.test(h)?yOf(0):$(h).offsetTop,'instant'),60))}
/* Easter Egg wie in Resolve/Premiere: F öffnet den Film unter dem Abspielkopf; im Filmfenster: Vollbild. Cmd+F/Strg+F bleibt die normale Suche */
addEventListener('keydown',e=>{if(e.key!=='f'&&e.key!=='F')return;if(e.altKey||e.shiftKey||e.metaKey||e.ctrlKey||e.repeat)return;
 if(!lb.hidden){const fr=lb.querySelector('.fr');if(!document.fullscreenElement&&fr.requestFullscreen){e.preventDefault();fr.requestFullscreen().catch(()=>{})}return}
 const inFilms=getY()<reel.offsetTop+reel.offsetHeight-innerHeight*.6;if(!inFilms)return;
 const a=act===0?open7:items[act];if(!a||!a.dataset.film)return;e.preventDefault();a.click()});
/* Klick auf "Let's cut your film.": der Abspielkopf fährt an die Schnittstelle, schneidet, dann öffnet sich die E-Mail */
slot.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||slot.classList.contains('cutting'))return;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;e.preventDefault();const href=slot.href,b=slot.querySelector(':scope>b');
 const fx=document.createElement('div');fx.className='cutfx';const ln=document.createElement('i');
 const L=b.offsetLeft,T=b.offsetTop,w=b.offsetWidth,h=b.offsetHeight,rg=document.createRange();rg.selectNodeContents(b);const tw=Math.min(rg.getBoundingClientRect().width,w),cx=Math.round(tw*.5);
 const half=side=>{const c=b.cloneNode(true);Object.assign(c.style,{left:L+'px',top:T+'px',width:w+'px',height:h+'px',clipPath:side?`inset(0 0 0 ${cx}px)`:`inset(0 ${w-cx}px 0 0)`});return c};
 const a=half(0),z=half(1);fx.append(a,z,ln);slot.append(fx);slot.classList.add('cutting');
 const at=(ms,f)=>setTimeout(f,ms);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{ln.style.transform=`translateX(${L+cx}px)`}));
 at(240,()=>{a.style.transform='translate(-10px,2px) rotate(-1.2deg)';z.style.transform='translate(10px,-2px) rotate(1.2deg)'});
 at(430,()=>{a.style.transform=z.style.transform=''});
 at(560,()=>{ln.style.transform='';location.href=href});
 at(820,()=>{fx.remove();slot.classList.remove('cutting')})});
/* Trackpad: links/rechts wischen bewegt die Timeline (wie auf der alten Seite) */
let wAx=0,wT=0;/* pro Geste einmal entscheiden: seitlich oder hoch/runter */
pin.addEventListener('wheel',e=>{if(e.ctrlKey)return;const n=performance.now();if(n-wT>200)wAx=0;wT=n;const ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY);if(!wAx){if(!ax&&!ay)return;wAx=ax>ay?1:2}if(wAx!==1)return;/* Safari: die Geste schon beim ersten Signal übernehmen */const k=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;e.preventDefault();SC.scrollBy({top:(ay>ax*3?e.deltaY:e.deltaX/RATIO)*k,behavior:'instant'})},{passive:false});
/* Easter Eggs wie im Schnittprogramm (nur mit Tastatur, nur bei den Filmen) */
{const inFilms=()=>getY()<reel.offsetTop+reel.offsetHeight-innerHeight*.6,end=()=>reel.offsetTop+reel.offsetHeight-innerHeight,typing=e=>e.target.closest&&e.target.closest('input,textarea,[contenteditable]');
 /* J/K/L: L spielt vorwärts durch die Filme, nochmal L = schneller, J rückwärts, K hält an */
 let sp=0,run=0,lastT=0,aY=0,aT=0;const stop=()=>{sp=0;cancelAnimationFrame(run);run=0};
 const roll=n=>{const dt=Math.min(n-lastT,50);lastT=n;const y=getY(),t=y+sp*dt*.3;if((sp>0&&y>=end()-1)||(sp<0&&y<=0)){stop();return}toY(Math.max(0,Math.min(t,end())),'instant');run=requestAnimationFrame(roll)};
 addEventListener('keydown',e=>{if(!lb.hidden||typing(e)||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='k'&&sp){stop();e.preventDefault();return}
  if((k==='l'||k==='j')&&inFilms()){e.preventDefault();const d=k==='l'?1:-1;sp=Math.sign(sp)===d?Math.max(-4,Math.min(4,sp*2)):d;if(!run){lastT=performance.now();run=requestAnimationFrame(roll)}return}
  /* Pfeiltasten hoch/runter: genau einen Film weiter oder zurück, wie von Schnitt zu Schnitt */
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!e.shiftKey&&inFilms()){const Y=i=>i===0?0:yOf(i)+14/RATIO,y=performance.now()-aT<700?aY:getY(),n=FILMS.length;/* schnell hintereinander: vom letzten Ziel aus weiter */let i=-1;/* nach der Position suchen, nicht nach dem gerade gezeigten Film */
   if(e.key==='ArrowDown'){for(let j=0;j<n;j++)if(Y(j)>y+2){i=j;break}}else{for(let j=n-1;j>=0;j--)if(Y(j)<y-2){i=j;break}}
   if(i<0)return;e.preventDefault();stop();aY=Y(i);aT=performance.now();go(aY)}});
 ['wheel','touchstart','mousedown'].forEach(t=>addEventListener(t,()=>{if(sp)stop()},{passive:true}));
 /* Cmd+K / Strg+K: Schnitt an der Stelle, wo die Maus gerade über einem Film ist */
 let mx=-1,my=-1;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY},{passive:true});
 addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='k'||!(e.metaKey||e.ctrlKey)||e.shiftKey||e.altKey||!lb.hidden||mx<0)return;
  const cell=document.elementFromPoint(mx,my)?.closest('.film,.open'),i=cell?(cell===open7?0:items.indexOf(cell)):-1,f=FILMS[i];e.preventDefault();
  if(!f||!f.s){const b=document.createElement('div');b.className='blade free';b.style.left=mx+'px';b.innerHTML='<span>Cut</span>';document.body.append(b);{const seen=new Set();for(let y=4;y<innerHeight;y+=10){const t=document.elementFromPoint(mx,y),el=t&&t.closest&&t.closest('h1,h2,h3,p,li,.slot b,.how,.links,.tc2');if(el&&!seen.has(el)){seen.add(el);slice(el,mx)}}}/* alles, was der Strich von oben bis unten trifft */setTimeout(()=>b.classList.add('go'),1100);setTimeout(()=>b.remove(),1500);return}/* außerhalb der Filme: Schnitt über die ganze Seite */
  const r=cell.getBoundingClientRect(),x=Math.round(mx-r.left),q=f.s*Math.min(Math.max(x/r.width,0),1),tc=String(Math.floor(q/60)).padStart(2,'0')+':'+String(Math.floor(q%60)).padStart(2,'0');
  const b=document.createElement('div');b.className='blade';b.style.left=x+'px';b.innerHTML='<span>Cut at '+tc+'</span>';cell.append(b);setTimeout(()=>b.classList.add('go'),1100);setTimeout(()=>b.remove(),1500)});
 /* Spät nachts ein kleiner Gruß beim letzten Feld */
 const h=new Date().getHours();if(h>=22||h<5){const n=document.createElement('span');n.className='night';n.setAttribute('aria-hidden','true');n.textContent='Late night edit?';slot.prepend(n)}}
/* Cmd+K außerhalb der Filme: der Textblock unter der Maus wird an der Schnittstelle kurz auseinandergeschnitten */
function slice(t,x){const el=t&&t.closest&&t.closest('h1,h2,h3,p,li,.slot b,.how,.links,.tc2');if(!el||el.dataset.cut||!el.parentElement)return;const r=el.getBoundingClientRect(),cx=x-r.left;if(cx<4||cx>r.width-4)return;
 el.dataset.cut=1;const cs=getComputedStyle(el),mk=side=>{const c=el.cloneNode(true);c.removeAttribute('id');c.setAttribute('aria-hidden','true');Object.assign(c.style,{position:'absolute',left:el.offsetLeft+'px',top:el.offsetTop+'px',width:r.width+'px',margin:'0',boxSizing:'border-box',pointerEvents:'none',transition:'transform .16s cubic-bezier(.2,.8,.2,1)',clipPath:side?`inset(-20px -20px -20px ${cx}px)`:`inset(-20px ${r.width-cx}px -20px -20px)`});return c};
 if(cs.position==='absolute'||cs.position==='fixed'){delete el.dataset.cut;return}
 const a=mk(0),z=mk(1);el.after(a,z);el.style.visibility='hidden';
 requestAnimationFrame(()=>requestAnimationFrame(()=>{a.style.transform='translate(-8px,2px) rotate(-.8deg)';z.style.transform='translate(8px,-2px) rotate(.8deg)'}));
 setTimeout(()=>{a.style.transform=z.style.transform=''},380);setTimeout(()=>{a.remove();z.remove();el.style.visibility='';delete el.dataset.cut},620)}
