/*
 * "Moments That Made Me": skewed 3D carousel.
 * Reads the cards React already rendered in #moments, hides that grid, and shows a carousel instead:
 *   - cards tilt in 3D as they slide (drag, swipe, arrows, dots, keyboard)
 *   - hover the centre card: its text slides up over the image
 *   - click a side card: bring it to the centre; click the centre card: enlarge it
 * Settings are in OPTIONS below.
 */
(()=>{
const OPTIONS={
  rotation:48,        // degrees each card turns per step away from the centre
  maxRotation:68,     // cap on that turn
  inactiveScale:.86,  // scale of every card that isn't centred
  spacing:.74,        // distance between cards, as a share of card width
  gap:.16,           // extra room around the centre card, share of card width
  speed:1             // slide speed multiplier
};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const ARROW=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

const start=()=>{
const sec=document.querySelector('#moments'),gal=sec&&sec.querySelector('.gallery');
if(!gal||!gal.querySelector('.moment'))return requestAnimationFrame(start);
if(sec.classList.contains('sk-on'))return;

// ---- data from the cards React rendered ----
const data=[...gal.querySelectorAll('.moment')].map(b=>{
  const img=b.querySelector('.face:not(.back) img'),back=b.querySelector('.back');
  return{src:img?img.getAttribute('src'):'',
    title:back.querySelector('strong').textContent,
    sub:back.querySelector(':scope > span').textContent,
    tag:back.querySelector('small').textContent};
});
const n=data.length;
const pad=i=>String(i+1).padStart(2,'0');

// ---- build ----
const root=h('div','sk');
root.setAttribute('role','group');root.setAttribute('aria-roledescription','carousel');root.setAttribute('aria-label','Moments that made me');
const stage=h('div','sk-stage');
const cards=data.map((m,i)=>{
  const b=h('button','sk-card');b.type='button';
  b.setAttribute('aria-label',`${m.title}. Open larger view`);
  const paper=h('span','sk-paper'),box=h('span','sk-img');
  if(m.src){
    const bg=h('img','bg'),fg=h('img','fg');
    bg.src=fg.src=m.src;bg.alt='';fg.alt=m.title;bg.decoding=fg.decoding='async';bg.draggable=fg.draggable=false;
    box.append(bg,fg);
  }
  const over=h('span','sk-over');
  over.append(h('small','',m.tag),h('strong','',m.title),h('span','',m.sub));
  box.append(over);
  paper.append(box,h('span','sk-no',`${pad(i)} · ${m.tag}`));
  b.append(paper);stage.append(b);
  return b;
});
const cap=h('div','sk-cap');cap.setAttribute('aria-live','polite');
const capNo=h('small'),capTitle=h('strong','t'),capSub=h('span','s');
cap.append(capNo,capTitle,capSub);
const ctl=h('div','sk-ctl');
const prev=h('button','sk-btn');prev.type='button';prev.setAttribute('aria-label','Previous moment');prev.innerHTML=ARROW('M15 5l-7 7 7 7');
const next=h('button','sk-btn');next.type='button';next.setAttribute('aria-label','Next moment');next.innerHTML=ARROW('M9 5l7 7-7 7');
const dotsEl=h('div','sk-dots');
const dots=data.map((m,i)=>{const d=h('button');d.type='button';d.setAttribute('aria-label',`Go to moment ${i+1}: ${m.title}`);dotsEl.append(d);return d});
ctl.append(prev,dotsEl,next);
root.append(stage,cap,ctl);
gal.after(root);
sec.classList.add('sk-on');

// ---- state + rendering ----
let pos=Math.floor(n/2),target=pos,active=-1,raf=0,last=0,w=0,dragging=false;
const step=()=>w*OPTIONS.spacing;

const render=()=>{
  cards.forEach((c,i)=>{
    const d=i-pos,ad=Math.abs(d);
    const x=d*step()+Math.sign(d)*Math.min(ad,1)*w*OPTIONS.gap;
    const rot=clamp(d*OPTIONS.rotation,-OPTIONS.maxRotation,OPTIONS.maxRotation);
    const sc=1-(1-OPTIONS.inactiveScale)*Math.min(ad,1);
    c.style.transform=`translate3d(${x.toFixed(1)}px,0,${(-Math.min(ad,2.5)*50).toFixed(1)}px) rotateY(${(-rot).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    c.style.zIndex=100-Math.round(ad*10);
    c.style.filter=ad<.02?'':`brightness(${(1-Math.min(ad,2.5)*.16).toFixed(3)})`;
    c.style.opacity=clamp(3.6-ad,0,1).toFixed(3);
    c.style.visibility=ad>3.6?'hidden':'';
  });
  const a=clamp(Math.round(pos),0,n-1);
  if(a!==active){
    active=a;
    cards.forEach((c,i)=>{c.classList.toggle('is-active',i===a);c.tabIndex=i===a?0:-1;c.setAttribute('aria-current',i===a?'true':'false')});
    dots.forEach((d,i)=>{d.classList.toggle('on',i===a);d.setAttribute('aria-current',i===a?'true':'false')});
    capNo.textContent=`${pad(a)} / ${pad(n-1)} · ${data[a].tag}`;
    capTitle.textContent=data[a].title;capSub.textContent=data[a].sub;
    prev.disabled=a===0;next.disabled=a===n-1;
  }
};
const frame=now=>{
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!dragging)pos+=(target-pos)*(1-Math.exp(-dt*7.5*OPTIONS.speed));
  if(!dragging&&Math.abs(target-pos)<.0006)pos=target;
  render();
  raf=(dragging||pos!==target)?requestAnimationFrame(frame):0;
};
const kick=()=>{
  if(calm){pos=target;render();return}
  if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}
};
const goTo=i=>{target=clamp(Math.round(i),0,n-1);kick()};

const measure=()=>{w=cards[0].offsetWidth;render()};
new ResizeObserver(measure).observe(stage);
measure();

// ---- input: buttons, dots, keys ----
prev.onclick=()=>goTo(active-1);
next.onclick=()=>goTo(active+1);
dots.forEach((d,i)=>d.onclick=()=>goTo(i));
root.addEventListener('keydown',e=>{
  const k={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:n-1}[e.key];
  if(k===undefined)return;
  e.preventDefault();goTo(k);
  cards[clamp(k,0,n-1)].focus({preventScroll:true});
});

// ---- input: drag / swipe ----
let down=null,moved=false;
stage.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  down={x:e.clientX,pos,id:e.pointerId,p:pos,t:performance.now(),v:0};moved=false;
});
addEventListener('pointermove',e=>{
  if(!down||e.pointerId!==down.id)return;
  const dx=e.clientX-down.x;
  if(!moved&&Math.abs(dx)>6){moved=true;dragging=true;stage.classList.add('dragging');try{stage.setPointerCapture(e.pointerId)}catch(_){}}
  if(!moved)return;
  const now=performance.now();
  pos=clamp(down.pos-dx/step(),-.4,n-.6);
  const dt=now-down.t;if(dt>0)down.v=.8*down.v+.2*((pos-down.p)/dt);
  down.p=pos;down.t=now;
  kick();if(calm)render();
});
const release=e=>{
  if(!down||(e&&e.pointerId!==down.id))return;
  if(moved){
    dragging=false;stage.classList.remove('dragging');
    goTo(clamp(pos+down.v*220,pos-2,pos+2));
    setTimeout(()=>moved=false,0);   // swallow the click that follows a drag
  }
  down=null;
};
addEventListener('pointerup',release);addEventListener('pointercancel',release);

// sideways trackpad / shift-wheel
let wheelAcc=0,wheelAt=0;
stage.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
  e.preventDefault();
  const now=performance.now();if(now-wheelAt<380)return;
  wheelAcc+=e.deltaX;
  if(Math.abs(wheelAcc)>50){goTo(active+Math.sign(wheelAcc));wheelAcc=0;wheelAt=now}
},{passive:false});

cards.forEach((c,i)=>c.addEventListener('click',()=>{
  if(moved)return;
  if(i!==active)goTo(i);else openLb(i);
}));

// ---- enlarge (lightbox) ----
let lb=null,lbI=0,closing=false,lastFocus=null;
const lock=()=>{const r=document.documentElement,sb=innerWidth-r.clientWidth;r.style.overflow='hidden';if(sb)r.style.paddingRight=sb+'px'};
const unlock=()=>{const r=document.documentElement;r.style.overflow='';r.style.paddingRight=''};
const lbFill=i=>{
  lbI=i;const m=data[i];
  lb.img.src=m.src;lb.img.alt=m.title;
  lb.tag.textContent=`${pad(i)} · ${m.tag}`;lb.title.textContent=m.title;lb.sub.textContent=m.sub;
};
function openLb(i){
  if(lb)return;
  const from=cards[i].querySelector('.sk-img').getBoundingClientRect();
  lastFocus=document.activeElement;
  const el=h('div','sk-lb');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Enlarged moment');
  const wrap=h('div','sk-lb-img'),img=h('img');wrap.append(img);
  const capEl=h('div','sk-lb-cap'),tag=h('small'),title=h('strong'),sub=h('span');
  capEl.append(tag,title,sub);
  const x=h('button','sk-lb-x');x.type='button';x.setAttribute('aria-label','Close');x.innerHTML=ARROW('M6 6l12 12M18 6L6 18');
  el.append(wrap,capEl,x);
  lb={el,wrap,img,cap:capEl,tag,title,sub,x,from};
  lbFill(i);document.body.append(el);lock();
  let shown=false;
  const go=()=>{
    if(shown||!lb)return;shown=true;
    el.classList.add('on');
    if(!calm){
      const to=wrap.getBoundingClientRect();
      const s=from.width/to.width;
      wrap.animate([{transformOrigin:'0 0',transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${s})`},{transformOrigin:'0 0',transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});
      capEl.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,delay:200,easing:'ease-out',fill:'backwards'});
    }
    x.focus({preventScroll:true});
  };
  img.complete&&img.naturalWidth?go():img.addEventListener('load',go,{once:true});
  setTimeout(go,700);
  el.addEventListener('click',closeLb);
}
function closeLb(){
  if(!lb||closing)return;closing=true;
  const L=lb;L.el.classList.remove('on');
  const done=()=>{L.el.remove();unlock();lb=null;closing=false;if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true})};
  const card=cards[lbI].querySelector('.sk-img');
  if(calm||!card){done();return}
  const to=L.wrap.getBoundingClientRect(),f=card.getBoundingClientRect();
  L.cap.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});
  L.wrap.animate([{transformOrigin:'0 0',transform:'none'},{transformOrigin:'0 0',transform:`translate(${f.left-to.left}px,${f.top-to.top}px) scale(${f.width/to.width})`}],{duration:380,easing:'cubic-bezier(.5,0,.2,1)',fill:'forwards'}).onfinish=done;
}
addEventListener('keydown',e=>{
  if(!lb||closing)return;
  if(e.key==='Escape'){e.preventDefault();closeLb()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    const j=clamp(lbI+(e.key==='ArrowRight'?1:-1),0,n-1);
    if(j!==lbI){lbFill(j);goTo(j)}
  }else if(e.key==='Tab'){e.preventDefault();lb.x.focus()}
});

// ---- doodles ----
[['✦','4%','12%'],['✿','92%','9%'],['★','97%','55%'],['♥','0','70%']].forEach(([t,x,y],i)=>{const d=sec.appendChild(document.createElement('span'));d.className='doodle';d.setAttribute('aria-hidden','true');d.textContent=t;d.style.cssText=`left:${x};top:${y};animation-delay:-${i*1.3}s`});
};
start();
})();
