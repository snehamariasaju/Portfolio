/* About section: scroll reveal, ghost-completion lines, blur-in highlighted paragraphs */
(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHRASES=['beyond just writing code','technology and thoughtful design','meaningful experiences','learning by building','creating exciting'];
const mark=p=>{
  const parts=p.textContent.split(new RegExp(`(${PHRASES.join('|')})`));
  p.textContent='';
  let n=0;
  parts.forEach(part=>{
    const isKey=PHRASES.includes(part);
    const box=isKey?p.appendChild(document.createElement('mark')):p;
    part.split(/(\s+)/).forEach(word=>{
      if(!word.trim())return box.append(word);
      const w=box.appendChild(document.createElement('span'));
      w.textContent=word;
      w.style.setProperty('--d',`${n++*25}ms`);
    });
    if(isKey)box.style.setProperty('--mark-delay',`${n*25+300}ms`);
  });
};
const ghost=h=>{
  const text=h.textContent;
  h.setAttribute('aria-label',text);
  h.textContent='';
  const [typed,caret,hint,key,rest]=['span','span','span','kbd','span'].map(tag=>{
    const el=h.appendChild(document.createElement(tag));
    el.setAttribute('aria-hidden','true');
    return el;
  });
  caret.className='caret';hint.className='hint';rest.className='rest';
  rest.textContent=text;

  let i=0;
  const show=ghost=>{
    typed.textContent=text.slice(0,i);
    hint.textContent=text.slice(i,i+ghost);
    rest.textContent=text.slice(i+ghost);
    key.textContent=ghost?' Tab':'';
  };
  const type=left=>{
    if(i>=text.length){show(0);setTimeout(()=>{caret.remove();key.remove()},2000);return}
    if(left>0){i++;show(0);setTimeout(()=>type(left-1),45+Math.random()*45);return}
    // suggest up to the next comma (or the end), then accept it
    const stop=text.slice(i+4).search(/[,.]/);
    const end=stop<0?text.length:i+4+stop+1;
    show(end-i);
    setTimeout(()=>{i=end;show(0);setTimeout(()=>type(7),250)},800);
  };

  return ()=>type(8);
};
const start=()=>{
  if(!document.querySelector('.me-ghost'))return requestAnimationFrame(start);
  const story=[...document.querySelectorAll('.me-story p:not(.me-pull)')];
  story.forEach(mark);
  if(still)return;
  const typers=new Map([...document.querySelectorAll('.me-ghost,.me-sign')].map(el=>{el.classList.add('ghost');return [el,ghost(el)]}));
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    io.unobserve(e.target);
    if(typers.has(e.target))typers.get(e.target)();else e.target.classList.remove('wait');
  }),{threshold:.15});
  document.querySelectorAll('.me-in').forEach(el=>{el.classList.add('wait');io.observe(el)});
  story.forEach(p=>{p.classList.add('blur','wait');io.observe(p)});
  typers.forEach((_,el)=>io.observe(el));
};
start();
})();

/* About photo: pixelated canvas that scatters under the pointer; click for the real photo */
(()=>{
const start=()=>{
  const box=document.querySelector('.me-photo');
  if(!box)return requestAnimationFrame(start);
  const img=box.querySelector('img');
  const COLS=80,ROWS=100,CELL=10;
  const small=document.createElement('canvas');small.width=COLS;small.height=ROWS;
  const canvas=document.createElement('canvas');canvas.width=COLS*CELL;canvas.height=ROWS*CELL;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px=0,py=0,power=0,target=0,frame=0;

  const draw=()=>{
    ctx.fillStyle='#111';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
      let cx=x*CELL+CELL/2,cy=y*CELL+CELL/2;
      const dx=cx-px,dy=cy-py,d=Math.hypot(dx,dy);
      if(power&&d<140&&d>0){const push=(1-d/140)**2*60*power;cx+=dx/d*push;cy+=dy/d*push}
      ctx.drawImage(small,x,y,1,1,cx-4.5,cy-4.5,9,9);
    }
  };
  const tick=()=>{
    power+=(target-power)*.15;
    if(Math.abs(target-power)<.01)power=target;
    draw();
    frame=power!==target?requestAnimationFrame(tick):0;
  };
  const wake=()=>{if(!frame)frame=requestAnimationFrame(tick)};

  const ready=()=>{
    // crop like object-fit: cover
    const w=img.naturalWidth,h=img.naturalHeight,ratio=COLS/ROWS;
    const sw=Math.min(w,h*ratio),sh=sw/ratio;
    small.getContext('2d').drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh,0,0,COLS,ROWS);
    draw();
    box.appendChild(canvas);
    box.classList.add('pixel');
    box.tabIndex=0;
    box.setAttribute('role','button');
    box.setAttribute('aria-label','Show the real photo');
    box.setAttribute('aria-pressed','false');
    const toggle=()=>box.setAttribute('aria-pressed',String(box.classList.toggle('real')));
    box.addEventListener('click',toggle);
    box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}});
    if(still)return;
    box.addEventListener('pointermove',e=>{
      const r=canvas.getBoundingClientRect();
      px=(e.clientX-r.left)/r.width*canvas.width;py=(e.clientY-r.top)/r.height*canvas.height;
      target=1;power=Math.max(power,.02);draw();wake();
    });
    ['pointerleave','pointercancel'].forEach(n=>box.addEventListener(n,()=>{target=0;wake()}));
  };
  img.loading='eager';
  if(img.complete&&img.naturalWidth)ready();else img.addEventListener('load',ready,{once:true});
};
start();
})();
