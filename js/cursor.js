(()=>{
// Mouse / trackpad only; touch devices keep their normal behaviour.
if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk=(cls,html)=>{const d=document.body.appendChild(document.createElement('div'));d.className=cls;d.setAttribute('aria-hidden','true');if(html)d.innerHTML=html;return d};
const dot=mk('cursor-dot'),ring=mk('cursor-ring','<span class="cursor-label"></span>');
const label=ring.firstChild,root=document.documentElement;
root.classList.add('has-cursor');

// [selector, word shown in the ring]
const LABELS=[['.sk-lb','close'],['.sk-card.is-active','open'],['.sk-card','go'],['.sk-stage','drag'],['.lanyard-canvas','drag /\nflip']];
const LINKS='a,button,[role=button],label,summary,select,input,textarea';
const GLYPHS=['✦','★','✿','♥','●'],COLORS=['#a8c5a5','#c8694f','#e0b44c','#647c68'];

let x=-100,y=-100,rx=x,ry=y,px=x,py=y,travel=0,raf=0,seen=false;

const set=(state,text)=>{
  if(ring.dataset.state!==state)state?ring.dataset.state=state:delete ring.dataset.state;
  if(text!==undefined&&label.textContent!==text)label.textContent=text;
};
const show=on=>root.classList.toggle('cursor-on',on);

const trail=()=>{
  if(calm)return;
  const s=document.body.appendChild(document.createElement('span'));
  s.className='cursor-trail';s.setAttribute('aria-hidden','true');
  s.textContent=GLYPHS[Math.random()*GLYPHS.length|0];
  s.style.cssText=`left:${x}px;top:${y}px;color:${COLORS[Math.random()*COLORS.length|0]};font-size:${10+Math.random()*9}px`;
  const dx=(Math.random()-.5)*36,dy=14+Math.random()*30,r=(Math.random()-.5)*200;
  s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:.9},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${r}deg) scale(.2)`,opacity:0}],
    {duration:650+Math.random()*350,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>s.remove();
};

const tick=()=>{
  const k=calm?1:.17;
  rx+=(x-rx)*k;ry+=(y-ry)*k;
  dot.style.transform=`translate3d(${x}px,${y}px,0)`;
  ring.style.transform=`translate3d(${rx}px,${ry}px,0)`;
  raf=Math.abs(x-rx)+Math.abs(y-ry)>.1?requestAnimationFrame(tick):0;
};

addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  x=e.clientX;y=e.clientY;
  if(!seen){seen=true;rx=x;ry=y;px=x;py=y}
  show(true);
  const t=e.target instanceof Element?e.target:null;
  if(t&&t.tagName==='IFRAME'){show(false)}
  else if(t){
    const hit=LABELS.find(([sel])=>t.closest(sel));
    if(hit)set('label',hit[1]);
    else if(t.closest(LINKS))set('link','');
    else set('');
  }
  travel+=Math.hypot(x-px,y-py);px=x;py=y;
  if(travel>70){travel=0;trail()}
  if(!raf)raf=requestAnimationFrame(tick);
},{passive:true});

// pointer left the page or entered an embedded video: hide our cursor
document.addEventListener('pointerover',e=>{if(e.target.tagName==='IFRAME')show(false)});
root.addEventListener('mouseleave',()=>show(false));
root.addEventListener('mouseenter',()=>seen&&show(true));
addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')ring.classList.add('down')},{passive:true});
addEventListener('pointerup',()=>ring.classList.remove('down'),{passive:true});
addEventListener('blur',()=>show(false));
})();
