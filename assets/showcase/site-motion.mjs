// Reuse the original captured spring generator instead of one generic easing.
import { animator } from './original-motion-engine.mjs';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const phone=matchMedia('(max-width:809.98px)');
const entranceNodes=[...document.querySelectorAll('[data-stz-enter]')];
const loopNodes=[...document.querySelectorAll('[data-stz-loop]')];
const loops=new Map(),activeEntrances=new Set();
const parsed=(value,fallback={})=>{try{return JSON.parse(value)||fallback}catch{return fallback}};
const source=parsed(document.querySelector('#stz-original-appear')?.textContent);
const springCache=new Map();
function easing(t={}){
  if(t.type!=='spring')return {duration:1000*(t.duration??.8),ease:Array.isArray(t.ease)?'cubic-bezier('+t.ease.join(',')+')':(t.ease||'linear')};
  const key=JSON.stringify(t);
  if(springCache.has(key))return springCache.get(key);
  let result={duration:1000*(t.duration??.8),ease:'cubic-bezier(.22,.8,.24,1)'};
  try{
    const config={...t,keyframes:[0,1]};
    if(config.duration!==undefined)config.duration*=1000;
    const generator=animator.spring(config),values=[];
    let sample,time=0;
    do{sample=generator.next(time);values.push(Number(sample.value.toFixed(5)));time+=10}while(!sample.done&&time<=10000);
    if(values.length>1&&values.every(Number.isFinite)){
      const css='linear('+values.join(',')+')';
      result={duration:Math.max(10,time-10),ease:CSS.supports('animation-timing-function',css)?css:result.ease};
    }
  }catch{}
  springCache.set(key,result);return result;
}
function track(a){activeEntrances.add(a);a.finished.catch(()=>{}).finally(()=>activeEntrances.delete(a))}
function originalAppear(node){
  const key=node.dataset.stzAppearKey;
  const configs=source.presets?.[key];if(!configs)return false;
  const variant=animator.getActiveVariantHash(source.breakpoints);
  const chosen=configs[variant]??configs.default;
  if(!chosen)return false;
  try{
    // Use the original animation engine's exact numeric spring keyframes.
    animator.animateAppearEffects({[key]:{default:JSON.parse(JSON.stringify(chosen))}},(_selector,frames,options)=>{
      for(const [property,values] of Object.entries(frames)){
        const opts=options[property]||{};
        track(node.animate({[property]:values},{...opts,easing:Array.isArray(opts.ease)?'cubic-bezier('+opts.ease.join(',')+')':(opts.ease||'linear'),fill:'backwards'}));
      }
    },'data-stz-appear-key','__Appear_Animation_Transform__',false);
    return true;
  }catch{return false}
}
const wordIndex=new Map(),wordDelays=new WeakMap();
for(const word of document.querySelectorAll('[data-stz-word]')){
  const parent=word.closest('h1,h2,h3,h4,h5,h6,p')||word.parentElement;
  const count=wordIndex.get(parent)||0;wordIndex.set(parent,count+1);wordDelays.set(word,count);
}
function enter(node){
  if(reduced.matches||!node.animate||node.dataset.stzEntered||!node.getClientRects().length)return;
  node.dataset.stzEntered='1';
  if(node.dataset.stzAppearKey&&originalAppear(node))return;
  const m=parsed(node.dataset.stzPreset),t=(phone.matches?m.phone:m.desktop)||{type:'spring',bounce:.2,delay:.4,duration:.8};
  const e=easing(t),blur=Number(node.dataset.stzBlur)||0;
  const first={transform:node.dataset.stzEnter||'translateY(10px)',opacity:node.hasAttribute('data-stz-word')?.001:0};
  const last={transform:'none',opacity:1};
  if(blur){first.filter='blur('+blur+'px)';last.filter='none'}
  const delay=1000*((t.delay||0)+(wordDelays.get(node)||0)*(m.stagger||0));
  try{track(node.animate([first,last],{duration:e.duration,delay,easing:e.ease,fill:'backwards'}))}catch{}
}
function floating(node){
  if(!node.animate||reduced.matches)return;
  try{
    const m=parsed(node.dataset.stzLoop), base=getComputedStyle(node).transform;
    const start=base==='none'?'none':base;
    const relative='translate('+(m.x||0)+'px,'+(m.y||0)+'px) rotate('+(m.rotate||0)+'deg) rotateX('+(m.rotateX||0)+'deg) rotateY('+(m.rotateY||0)+'deg) skew('+(m.skewX||0)+'deg,'+(m.skewY||0)+'deg) scale('+(m.scale??1)+')';
    const target=(base==='none'?'':base+' ')+relative;
    const transition=m.transition||{type:'tween',duration:m.seconds||4};
    const e=easing(transition),delay=(m.delay||0)*1000,total=e.duration+delay;
    const first={transform:start,opacity:Number(getComputedStyle(node).opacity),offset:0,easing:e.ease};
    const last={transform:target,opacity:m.opacity??1,offset:total?e.duration/total:1};
    const frames=delay?[first,last,{...last,offset:1}]:[first,last];
    const a=node.animate(frames,{duration:Math.max(50,total),iterations:Infinity,direction:m.alternate?'alternate':'normal',easing:'linear'});
    loops.set(node,a);
  }catch{}
}
if('IntersectionObserver' in window){
  const targets=new Map(),observers=new Map();
  function observeEntrance(node){
    const m=parsed(node.dataset.stzPreset);
    const target=m.word?(node.closest('h1,h2,h3,h4,h5,h6,p')||node):node;
    let threshold=phone.matches?(m.phoneThreshold??m.threshold??.5):(m.threshold??.5);
    if(m.mount||node.dataset.stzAppearKey)threshold=0;
    const rect=target.getBoundingClientRect();
    // Tall sections may never occupy half of the viewport; observe their visible edge.
    if(rect.height>innerHeight*1.8)threshold=Math.min(.1,threshold);
    if(!targets.has(target))targets.set(target,[]);
    targets.get(target).push(node);
    if(!observers.has(threshold))observers.set(threshold,new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||entry.intersectionRatio+0.0001<threshold)continue;
        for(const child of targets.get(entry.target)||[])enter(child);
        if((targets.get(entry.target)||[]).every(n=>n.dataset.stzEntered))observers.get(threshold).unobserve(entry.target);
      }
    },{threshold}));
    observers.get(threshold).observe(target);
  }
  entranceNodes.forEach(observeEntrance);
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
      else{const r=node.getBoundingClientRect();if(!reduced.matches&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight)a.play()}
    }
  });
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches){for(const a of activeEntrances)a.cancel();for(const a of loops.values())a.cancel();loops.clear()}
    else for(const node of loopNodes){floatingObserver.unobserve(node);floatingObserver.observe(node)}
  });
}else if(!reduced.matches){entranceNodes.forEach(enter);loopNodes.forEach(floating)}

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


// Native replay of the captured phone navigation variants.
document.querySelectorAll('[data-stz-native-nav]').forEach(header=>{
  const toggle=header.querySelector('.framer-gt18vs');
  const menu=header.querySelector('.framer-1eh9vfa-container');
  const overlay=header.querySelector('.framer-116ya7h');
  if(!toggle||!menu||!overlay)return;
  let timer;
  const open=()=>header.hasAttribute('data-stz-nav-open');
  const apply=value=>{
    header.toggleAttribute('data-stz-nav-open',value);
    header.classList.toggle('framer-v-mz5kpx',!value);
    header.classList.toggle('framer-v-1cml3ff',value);
    toggle.setAttribute('aria-expanded',String(value));
    toggle.setAttribute('aria-label',value?'Close navigation':'Open navigation');
    menu.setAttribute('aria-hidden',String(!value));
    menu.toggleAttribute('inert',!value);
  };
  const setOpen=value=>{clearTimeout(timer);timer=setTimeout(()=>apply(value),reduced.matches?0:100)};
  toggle.addEventListener('click',()=>setOpen(!open()));
  toggle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle.click()}});
  overlay.addEventListener('click',()=>setOpen(false));
  menu.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open()){setOpen(false);toggle.focus({preventScroll:true})}});
  matchMedia('(min-width:810px)').addEventListener?.('change',e=>{if(e.matches){clearTimeout(timer);apply(false)}});
});

// Original Business automation motion is scroll-driven, not a timed loop.
// Original targets: parent 0 -> 190 degrees, each avatar 0 -> -190 degrees;
// the companion pill translates -100px / 40px.
const orbits=[...document.querySelectorAll('.framer-5ilYf [data-framer-name="Avatar Hover"]')];
const orbitStyle=document.createElement('style');
orbitStyle.textContent='@media(prefers-reduced-motion:no-preference){.framer-5ilYf [data-stz-avatar-orbit],.framer-5ilYf [data-stz-avatar-orbit]>[data-framer-name="Avatar"],.framer-5ilYf .framer-nr2x7s{transform-origin:center;transition:transform .3s cubic-bezier(.44,0,.56,1)}}';
document.head.append(orbitStyle);
let scrollPending=false;
function updateScrollMotion(){
  scrollPending=false;
  for(const orbit of orbits){
    const card=orbit.closest('.framer-5ilYf');if(!card||!card.getClientRects().length)continue;
    const rect=card.getBoundingClientRect();
    const progress=reduced.matches?0:Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));
    // Match the captured range while retaining the requested visible phone motion.
    orbit.style.transform='translateX('+progress+'px) rotate('+(190*progress)+'deg) scale(.9)';
    for(const avatar of orbit.querySelectorAll('[data-framer-name="Avatar"]'))avatar.style.transform='translateX('+progress+'px) rotate('+(-190*progress)+'deg)';
    const pill=card.querySelector('.framer-nr2x7s');if(pill)pill.style.transform='translate('+(-100*progress)+'px,'+(40*progress)+'px)';
  }
}
function scheduleScrollMotion(){if(!scrollPending&&!document.hidden){scrollPending=true;requestAnimationFrame(updateScrollMotion)}}
orbits.forEach(el=>el.setAttribute('data-stz-avatar-orbit',''));
window.addEventListener('scroll',scheduleScrollMotion,{passive:true});
window.addEventListener('resize',scheduleScrollMotion,{passive:true});
document.addEventListener('visibilitychange',scheduleScrollMotion);
reduced.addEventListener?.('change',scheduleScrollMotion);
scheduleScrollMotion();


// Captured Button component W6y9wrJ3i: 500ms tween, [.93,.21,.42,.97],
// outgoing/incoming faces +60/-60 degrees and the original arrow offset.
const hoverStyle=document.createElement('style');hoverStyle.id='stz-original-button-motion';
hoverStyle.textContent='@media(prefers-reduced-motion:no-preference){.framer-6b5Cj.framer-bqz5sa{transition:box-shadow .5s cubic-bezier(.93,.21,.42,.97)}.framer-6b5Cj .framer-v4n5r8,.framer-6b5Cj .framer-c18nxt{transition:transform .5s cubic-bezier(.93,.21,.42,.97),opacity .5s cubic-bezier(.93,.21,.42,.97)!important;transform-origin:center}.framer-6b5Cj .framer-c18nxt{top:50%!important;bottom:auto!important;transform:translate(-50%,calc(-50% + 12px)) perspective(500px) rotateX(-60deg)!important;pointer-events:none}.framer-6b5Cj[data-stz-hover] .framer-v4n5r8{opacity:0!important;transform:perspective(500px) translateY(-12px) rotateX(60deg)!important}.framer-6b5Cj[data-stz-hover] .framer-c18nxt{opacity:1!important;transform:translate(-50%,-50%) perspective(500px) rotateX(0deg)!important}.framer-6b5Cj .framer-1fqvifk,.framer-6b5Cj .framer-11ocdt1{transition:opacity .5s cubic-bezier(.93,.21,.42,.97),transform .5s cubic-bezier(.93,.21,.42,.97)!important}.framer-6b5Cj[data-stz-hover] .framer-1fqvifk{opacity:0!important;transform:translateX(21px)}.framer-6b5Cj[data-stz-hover] .framer-11ocdt1{opacity:1!important;transform:translateX(21px)}.framer-6b5Cj.framer-v-bqz5sa[data-stz-hover]{box-shadow:0 10px 24px rgba(82,53,239,.6)!important}}';
document.head.append(hoverStyle);
document.querySelectorAll('.framer-6b5Cj.framer-bqz5sa').forEach(button=>{
  const duplicate=button.querySelector('.framer-c18nxt');duplicate?.setAttribute('aria-hidden','true');
  const set=value=>button.toggleAttribute('data-stz-hover',value);
  button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')set(true)});
  button.addEventListener('pointerleave',()=>set(false));
  button.addEventListener('focus',()=>set(button.matches(':focus-visible')));
  button.addEventListener('blur',()=>set(false));
  button.addEventListener('pointerdown',()=>set(true));
  button.addEventListener('pointerup',e=>{if(e.pointerType==='touch')set(false)});
  button.addEventListener('pointercancel',()=>set(false));
});
