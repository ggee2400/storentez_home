// Native motion replay. The HTML remains readable even without JS.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const entranceNodes=[...document.querySelectorAll('[data-stz-enter]')];
const loopNodes=[...document.querySelectorAll('[data-stz-loop]')];
const loops=new Map();
const wordIndex=new WeakMap();
for(const word of document.querySelectorAll('[data-stz-word]')){
  const parent=word.parentElement;
  const count=wordIndex.get(parent)||0;wordIndex.set(parent,count+1);
  word.dataset.stzDelay=String(Math.min(count*34,270));
}
const activeEntrances=new Set();
function enter(node,initialViewport){
  if(reduced.matches||!node.animate||node.dataset.stzEntered)return;
  node.dataset.stzEntered='1';
  const start=node.dataset.stzEnter||'translateY(10px)';
  const blur=Math.min(5,Number(node.dataset.stzBlur)||0);
  const first={transform:start,opacity:initialViewport?.55:.06};
  const last={transform:'none',opacity:1};
  if(blur){first.filter='blur('+blur+'px)';last.filter='none'}
  const animation=node.animate([first,last],{
    duration:node.hasAttribute('data-stz-word')?500:560,
    delay:Number(node.dataset.stzDelay)||0,
    easing:'cubic-bezier(.22,.68,.21,1)',fill:'backwards'
  });
  activeEntrances.add(animation);
  animation.finished.catch(()=>{}).finally(()=>activeEntrances.delete(animation));
}
function floating(node){
  if(!node.animate||reduced.matches)return;
  try{
    const m=JSON.parse(node.dataset.stzLoop), base=getComputedStyle(node).transform;
    const start=base==='none'?'none':base;
    const target='translate('+ (m.x||0)+'px,'+(m.y||0)+'px) rotate('+(m.rotate||0)+'deg) rotateX('+(m.rotateX||0)+'deg) rotateY('+(m.rotateY||0)+'deg) skew('+(m.skewX||0)+'deg,'+(m.skewY||0)+'deg) scale('+(m.scale??1)+')';
    const a=node.animate([{transform:start,opacity:Number(getComputedStyle(node).opacity)},{transform:target,opacity:m.opacity??1}],{
      duration:Math.max(300,(m.seconds||4)*1000+(m.delay||0)*1000),
      iterations:Infinity,direction:m.alternate?'alternate':'normal',
      easing:m.alternate?'ease-in-out':'linear'
    });
    loops.set(node,a);
  }catch{}
}
const initial=new WeakSet();
for(const node of entranceNodes){
  const rect=node.getBoundingClientRect();
  if(rect.height>0&&rect.width>0&&rect.top<innerHeight&&rect.bottom>0)initial.add(node);
}
if('IntersectionObserver' in window){
  const appearance=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(!item.isIntersecting)continue;
      enter(item.target,initial.has(item.target));
      appearance.unobserve(item.target);
    }
  },{threshold:.08});
  entranceNodes.forEach(node=>appearance.observe(node));
  const floatingObserver=new IntersectionObserver(entries=>{
    for(const item of entries){
      const a=loops.get(item.target);
      if(item.isIntersecting&&!document.hidden&&!reduced.matches){if(a)a.play();else floating(item.target)}
      else if(a)a.pause();
    }
  },{threshold:0});
  loopNodes.forEach(node=>floatingObserver.observe(node));
  document.addEventListener('visibilitychange',()=>{
    for(const [node,a] of loops){
      if(document.hidden)a.pause();
      else{
        const r=node.getBoundingClientRect();
        if(!reduced.matches&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight)a.play();
      }
    }
  });
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches){for(const a of activeEntrances)a.cancel();for(const a of loops.values())a.cancel();loops.clear()}
    else for(const node of loopNodes){floatingObserver.unobserve(node);floatingObserver.observe(node)}
  });
}


// CSS SVG shimmer stays independent of the Framer renderer on phones.
const veinGroups=[...document.querySelectorAll('[data-stz-veins]')];
const visibleVeins=new Set();
function syncVeins(){
  for(const group of veinGroups){
    group.toggleAttribute('data-stz-veins-playing',visibleVeins.has(group)&&!document.hidden&&!reduced.matches);
  }
}
if('IntersectionObserver' in window){
  const veinObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting)visibleVeins.add(entry.target);else visibleVeins.delete(entry.target);
    }
    syncVeins();
  },{threshold:0});
  veinGroups.forEach(group=>veinObserver.observe(group));
}else{veinGroups.forEach(group=>visibleVeins.add(group));syncVeins()}
document.addEventListener('visibilitychange',syncVeins);
reduced.addEventListener?.('change',syncVeins);


// Morph the two captured mobile menu bars into the close X.
const navMotion=document.createElement('style');
navMotion.textContent='[data-framer-name="Navigation Close - Phone"] [aria-controls][data-framer-name="Icon"]>div[data-framer-name="Top"],[data-framer-name="Navigation Close - Phone"] [aria-controls][data-framer-name="Icon"]>div[data-framer-name="Bottom"]{transition:top .38s cubic-bezier(.22,1,.36,1),transform .38s cubic-bezier(.22,1,.36,1)!important;transform-origin:center!important}[data-framer-name="Navigation Close - Phone"] [aria-expanded="true"][data-framer-name="Icon"]>div[data-framer-name="Top"]{top:calc(50% - 1px)!important;transform:rotate(45deg)!important}[data-framer-name="Navigation Close - Phone"] [aria-expanded="true"][data-framer-name="Icon"]>div[data-framer-name="Bottom"]{top:calc(50% - 1px)!important;transform:rotate(-45deg)!important}@media(prefers-reduced-motion:no-preference){.stz-fast-menu[data-open],.stz-blog-mobile-menu[data-open]{animation:stz-nav-drop .38s cubic-bezier(.22,1,.36,1) both;transform-origin:top center}@keyframes stz-nav-drop{from{opacity:0;transform:translateY(-9px) scaleY(.93)}to{opacity:1;transform:none}}}@media(prefers-reduced-motion:reduce){[data-framer-name="Navigation Close - Phone"] [aria-controls][data-framer-name="Icon"]>div{transition:none!important}}';
document.head.append(navMotion);


// Restore the five-avatar orbit on the Business automation card, including its
// phone variant (the original Framer component disabled the parent transform there).
const orbitStyle=document.createElement('style');
orbitStyle.textContent='@media(prefers-reduced-motion:no-preference){.framer-5ilYf [data-stz-avatar-orbit]{animation:stz-avatar-orbit 6s ease-in-out infinite alternate;animation-play-state:paused;transform-origin:50% 50%}.framer-5ilYf [data-stz-avatar-orbit]>[data-framer-name="Avatar"]{animation:stz-avatar-counterorbit 6s ease-in-out infinite alternate;animation-play-state:paused}.framer-5ilYf [data-stz-avatar-orbit][data-playing],.framer-5ilYf [data-stz-avatar-orbit][data-playing]>[data-framer-name="Avatar"]{animation-play-state:running}@keyframes stz-avatar-orbit{from{transform:rotate(0deg) scale(.9)}to{transform:rotate(190deg) scale(.9)}}@keyframes stz-avatar-counterorbit{from{transform:rotate(0deg)}to{transform:rotate(-190deg)}}}';
document.head.append(orbitStyle);
const orbits=[...document.querySelectorAll('.framer-5ilYf [data-framer-name="Avatar Hover"]')];
const orbitVisible=new Set();
const syncOrbits=()=>orbits.forEach(el=>el.toggleAttribute('data-playing',orbitVisible.has(el)&&!document.hidden&&!reduced.matches));
orbits.forEach(el=>el.setAttribute('data-stz-avatar-orbit',''));
if('IntersectionObserver' in window){
  const orbitObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&e.intersectionRect.width>0&&e.intersectionRect.height>0)orbitVisible.add(e.target);else orbitVisible.delete(e.target)}syncOrbits()},{threshold:.1});
  orbits.forEach(el=>orbitObserver.observe(el));
}else{orbits.forEach(el=>orbitVisible.add(el));syncOrbits()}
document.addEventListener('visibilitychange',syncOrbits);
reduced.addEventListener?.('change',syncOrbits);
