/* Journey map: dotted region map, signal arcs, click a city to see its details */
(()=>{
// EDIT YOUR JOURNEY HERE
const CITIES=[
 {name:'Abu Dhabi',lon:54.37,lat:24.45,dx:0,dy:-36,items:[
  ['2021','Class 10','St. Joseph School, Abu Dhabi','March 2021','92%'],
  ['2023','Class 12','St. Joseph School, Abu Dhabi','Commerce · March 2023','80%']]},
 {name:'Thrissur',lon:76.21,lat:10.52,dx:52,dy:-36,items:[
  ['2023–2026','BCA, Artificial Intelligence','Sahrdaya College of Advanced Studies','Where I started exploring programming, AI, and software development.','CGPA 8.9/10']]},
 {name:'Ernakulam',lon:76.28,lat:9.98,dx:52,dy:40,items:[
  ['2026 onward','MCA','Rajagiri College of Social Sciences','Continuing to learn, build, and explore where technology and creativity meet.','Present']]}
];
// Simplified coastlines [longitude, latitude], enough for a dotted map
const LAND=[
 [[34.9,29.5],[36,26],[39,21],[42.7,16.5],[43.5,12.7],[45,12.8],[48.7,14],[52.2,16],[55,17],[57.8,19],[59.8,22.4],[58.5,23.6],[56.4,24.9],[56.4,26.3],[55.3,25.3],[54.4,24.4],[51.8,24],[51.5,26],[50.8,24.8],[50,26.5],[48.5,28.5],[48,30],[44,32],[36,32]],
 [[48,30],[50,30],[51.5,27.9],[54,26.7],[56.3,27.2],[57.3,25.8],[61.6,25.2],[66.5,25.4],[67.5,23.8],[68.8,22.8],[70.2,22.9],[69,22.3],[70,20.9],[72,21],[72.6,22.2],[72.8,19],[73.5,16],[74.8,12.9],[75.8,11.2],[76.1,9.8],[77.5,8],[78.2,8.9],[79.9,10.3],[80.3,13],[80.1,15.8],[82.3,16.6],[85,19.5],[87,21.5],[89,21.7],[92,22],[94,18],[97,17],[97,36],[44,36],[44,32]],
 [[79.8,9.8],[81.9,7.5],[81.2,6],[79.9,6.6]],
 [[30,31],[34,28],[37,22],[39.5,15.5],[43.2,11.5],[51.3,11.8],[49,6],[45,2],[30,0]]
];
const VIEW={x:200,y:60,w:700,h:500};
const xy=(lon,lat)=>[(lon-40)*20,(33-lat)*20];
const inside=(lon,lat,poly)=>{
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>lat)!==(d>lat)&&lon<(c-a)*(lat-b)/(d-b)+a)hit=!hit;
  }
  return hit;
};
const build=root=>{
  let dots='';
  for(let lat=35;lat>0;lat-=.6)for(let lon=49;lon<86;lon+=.6){
    if(LAND.some(p=>inside(lon,lat,p))){const [x,y]=xy(lon,lat);dots+=`M${x.toFixed(1)} ${y.toFixed(1)}h0`}
  }
  const [ad,tc,ek]=CITIES.map(c=>xy(c.lon,c.lat));
  const arc=(a,b,lift)=>`M${a} Q${(a[0]+b[0])/2+lift*.3} ${(a[1]+b[1])/2-lift} ${b}`;
  const pct=(v,from,size)=>(v-from)/size*100+'%';
  root.innerHTML=`<p class="jmap-hint">Click on the dot to know more</p><div class="jmap-view">
   <svg viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" aria-hidden="true">
    <path class="dots" d="${dots}"/>
    ${[arc(ad,tc,130),arc(tc,ek,-4)].map(d=>`<path class="arc" d="${d}"/><path class="signal" pathLength="100" d="${d}"/>`).join('')}
   </svg></div>
   <div class="jmap-panel"><div><div class="jmap-body" aria-live="polite"></div></div></div>`;
  const view=root.querySelector('.jmap-view'),panel=root.querySelector('.jmap-panel'),body=root.querySelector('.jmap-body');
  let open=null;
  CITIES.forEach(c=>{
    const [x,y]=xy(c.lon,c.lat);
    const pin=view.appendChild(document.createElement('div'));
    pin.className='pin';
    pin.style.left=pct(x,VIEW.x,VIEW.w);pin.style.top=pct(y,VIEW.y,VIEW.h);
    const len=Math.hypot(c.dx,c.dy),angle=Math.atan2(c.dy,c.dx);
    pin.innerHTML=`<i></i><s style="width:${len}px;rotate:${angle}rad"></s><button type="button" aria-expanded="false" style="left:${c.dx}px;top:${c.dy}px">${c.name}</button>`;
    const btn=pin.querySelector('button');
    const toggle=()=>{
      const next=open===c?null:c;
      open=next;
      view.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded',String(b===btn&&!!next)));
      panel.classList.toggle('open',!!next);
      if(!next)return;
      body.innerHTML=`<h3>${c.name}</h3>`+c.items.map(([year,title,place,note,score])=>
        `<article><time>${year}</time><h4>${title}</h4><p>${place}</p><p>${note}</p><b>${score}</b></article>`).join('');
      setTimeout(()=>panel.scrollIntoView({block:'nearest',behavior:'smooth'}),450);
    };
    btn.addEventListener('click',toggle);
    pin.querySelector('i').addEventListener('click',toggle);
  });
};
const start=()=>{
  const root=document.querySelector('.jmap');
  if(!root)return requestAnimationFrame(start);
  build(root);
};
start();
})();
