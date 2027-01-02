import { animator } from './original-motion-engine.mjs';
// Native homepage interactions; no React/Framer bootstrap required.
const panel=document.querySelector('[data-framer-name="Testimonial 1"]');
if(panel){
  const cards=[...panel.querySelectorAll('[data-framer-name="Avatar Image"]')];
  const description=panel.querySelector('.framer-1g7n37b p');
  const heading=panel.querySelector('.framer-1x7gyf3 p');
  const services=[
    ['CRM & business systems','Manage customer records, sales pipelines and internal operations through one connected system.'],
    ['Custom software solutions','Connect your teams, tasks and reporting tools to reduce fragmented business processes.'],
    ['Workflow automation','Simplify client communication, project tracking and approvals with tailored business workflows.'],
    ['Content management systems','Modernize your website with intuitive user experiences and a responsive, maintainable interface.'],
    ['Website redesign','Publish content, manage your website and update business information through a flexible CMS.']
  ];
  if(description&&heading&&cards.length===services.length){
    function choose(index){
      description.textContent=services[index][1];heading.textContent=services[index][0];
      cards.forEach((card,i)=>{card.style.opacity=i===index?'1':'.4';card.setAttribute('aria-pressed',String(i===index));card.firstElementChild?.style.setProperty('--border-color',i===index?'#5235ef':'transparent')});
    }
    cards.forEach((card,i)=>{
      card.setAttribute('role','button');card.setAttribute('aria-label',services[i][0]);card.querySelector('img')?.setAttribute('alt','');
      card.addEventListener('click',()=>choose(i));
      card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}});
    });
    choose(0);
    let active=0,timer,visible=false;
    const stop=()=>clearInterval(timer);
    const start=()=>{stop();if(visible&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>{active=(active+1)%services.length;choose(active)},4500)};
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()});observer.observe(panel);
    panel.addEventListener('pointerenter',stop);panel.addEventListener('pointerleave',start);panel.addEventListener('focusin',stop);panel.addEventListener('focusout',e=>{if(!panel.contains(e.relatedTarget))start()});
    cards.forEach((card,i)=>card.addEventListener('click',()=>{active=i;stop()}));
    document.addEventListener('visibilitychange',start);
  }
}

const faqAnswers={
  'What does Storentez do?':'Storentez Limited develops websites, custom software, web applications, automation systems and digital solutions for businesses.',
  'Can you build a custom website?':'Yes. We build responsive custom websites, including business sites, content management systems and ecommerce stores.',
  'Can you integrate my existing systems?':'Yes. We can assess your existing tools, APIs and workflows and design integrations around your requirements.',
  'How much does a project cost?':'Project costs depend on scope, complexity and support needs. Contact us for a tailored quote.',
  'Do you provide ongoing support?':'We can discuss maintenance, hosting, updates and technical support as part of your project or a separate support agreement.'
};

// Captured Accordion component: .6s spring with .2 bounce, and answer
// entrance/exit using stiffness 300, damping 40, mass 1, y=20px.
const faqReduced=matchMedia('(prefers-reduced-motion: reduce)');
function faqSpring(settings){
  const fallback={duration:600,easing:'cubic-bezier(.22,.8,.24,1)'};
  try{
    const generator=animator.spring({...settings,keyframes:[0,1]});
    const samples=[];let t=0,s;
    do{s=generator.next(t);samples.push(Number(s.value.toFixed(5)));t+=10}while(!s.done&&t<=10000);
    const curve='linear('+samples.join(',')+')';
    return {duration:Math.max(10,t-10),easing:CSS.supports('animation-timing-function',curve)?curve:fallback.easing};
  }catch{return fallback}
}
const layoutSpring=faqSpring({duration:600,bounce:.2});
const answerSpring=faqSpring({stiffness:300,damping:40,mass:1});
const faqStyle=document.createElement('style');
faqStyle.id='stz-original-accordion-motion';
faqStyle.textContent='.stz-faq-wrap{height:auto!important;min-height:60px!important}.stz-faq-card{height:auto!important;min-height:60px!important;overflow:hidden!important}.stz-faq-card .stz-faq-answer{display:block;width:100%;height:0;overflow:hidden;padding:0!important;box-sizing:border-box}.stz-faq-answer[hidden]{display:none!important}.stz-faq-answer .stz-faq-inner{width:100%;box-sizing:border-box;padding:0 30px 30px}.stz-faq-answer .stz-faq-inner p{max-width:550px;margin:0;white-space:normal;overflow-wrap:break-word}.stz-faq-card .framer-1d84p0r{transform-origin:center}.stz-faq-card[data-stz-open] .framer-1d84p0r{transform:rotate(90deg)!important}@media(max-width:809.98px){.stz-faq-answer .stz-faq-inner{padding:0 20px 20px}.stz-faq-card .framer-ivou5h{padding-left:20px}}';
document.head.append(faqStyle);
document.querySelectorAll('[data-framer-name="question"]').forEach((question,index)=>{
  const answerText=faqAnswers[question.textContent.trim()];if(!answerText)return;
  const card=question.parentElement,wrap=card.parentElement;
  const answer=document.createElement('div');answer.className='stz-faq-answer';answer.id='stz-faq-answer-'+index;answer.hidden=true;
  const inner=document.createElement('div');inner.className='stz-faq-inner';
  const p=document.createElement('p');p.className='framer-text framer-styles-preset-1dpgerj';p.dataset.stylesPreset='HK62ugKMT';p.textContent=answerText;
  inner.append(p);answer.append(inner);card.append(answer);
  card.classList.add('stz-faq-card');wrap.classList.add('stz-faq-wrap');
  question.setAttribute('role','button');question.setAttribute('aria-controls',answer.id);question.setAttribute('aria-expanded','false');
  if(!question.hasAttribute('tabindex'))question.tabIndex=0;
  const plus=card.querySelector('.framer-1d84p0r');
  let current=false,revision=0,animations=[];
  const setOpen=open=>{
    const version=++revision;
    const previousHeight=answer.hidden?0:answer.getBoundingClientRect().height;
    const previousOpacity=answer.hidden?0:Number(getComputedStyle(inner).opacity);
    const previousTransform=answer.hidden?'translateY(20px)':getComputedStyle(inner).transform;
    const previousPlus=plus?getComputedStyle(plus).transform:'none';
    animations.forEach(a=>a.cancel());animations=[];
    current=open;question.setAttribute('aria-expanded',String(open));card.toggleAttribute('data-stz-open',open);
    answer.hidden=false;
    answer.setAttribute('aria-hidden',String(!open));
    const targetHeight=open?inner.getBoundingClientRect().height:0;
    const finish=()=>{
      if(version!==revision)return;
      answer.style.height=open?'auto':'0px';answer.hidden=!open;
      inner.style.opacity='';inner.style.transform='';
      animations.forEach(a=>a.cancel());animations=[];
    };
    if(faqReduced.matches||!answer.animate){finish();return}
    answer.style.height=targetHeight+'px';
    inner.style.opacity=open?'1':'0';
    inner.style.transform=open?'none':'translateY(20px)';
    animations.push(answer.animate([{height:previousHeight+'px'},{height:targetHeight+'px'}],{...layoutSpring,fill:'both'}));
    animations.push(inner.animate([{opacity:previousOpacity,transform:previousTransform},{opacity:open?1:0,transform:open?'none':'translateY(20px)'}],{...answerSpring,fill:'both'}));
    if(plus)animations.push(plus.animate([{transform:previousPlus},{transform:open?'rotate(90deg)':'rotate(0deg)'}],{...layoutSpring,fill:'both'}));
    Promise.allSettled(animations.map(a=>a.finished)).then(finish);
  };
  question.addEventListener('click',()=>setOpen(!current));
  question.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();question.click()}});
});
