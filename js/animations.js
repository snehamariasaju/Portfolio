(()=>{

if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
const start=()=>{
if(!document.querySelector('.hero'))return requestAnimationFrame(start);
const kinds={
 'section:not(.hero)>h2':[{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 0% 0 0)'}],
 '.intro,.about>.q,.about>div p,.board,#contact .actions':[{opacity:0,transform:'translateY(32px)'},{opacity:1,transform:'none'}],
 '.project':[{opacity:0,transform:'translateY(70px) scale(.96)'},{opacity:1,transform:'none'}],
 '.moment':[{opacity:0,transform:'translateY(60px) rotate(6deg)'},{opacity:1,transform:'none'}],
 '.columns>div':[{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],
 '.job':[{opacity:0,transform:'translateX(-60px)'},{opacity:1,transform:'none'}],
 '.tags li,.keys button':[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}]
};
const frames=new Map();
const io=new IntersectionObserver(es=>{let n=0;es.forEach(e=>{
 if(!e.isIntersecting)return;
 const el=e.target;io.unobserve(el);el.removeAttribute('data-r');
 el.animate(frames.get(el),{duration:750,delay:Math.min(n++*70,560),easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
})},{rootMargin:'0px 0px -6% 0px'});
for(const [sel,f] of Object.entries(kinds))document.querySelectorAll(sel).forEach(el=>{frames.set(el,f);el.setAttribute('data-r','');io.observe(el)});
const bar=document.body.appendChild(document.createElement('div'));bar.id='progress';
const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${max>0?scrollY/max:0})`};
addEventListener('scroll',update,{passive:true});update();
document.querySelectorAll('.btn').forEach(b=>{
 b.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.translate=`${(e.clientX-r.left-r.width/2)*.18}px ${(e.clientY-r.top-r.height/2)*.3}px`});
 b.addEventListener('pointerleave',()=>b.style.translate='');
});
};
start();
}

})();
