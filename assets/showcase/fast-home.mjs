// Native homepage interactions; no React/Framer bootstrap required.
const header=document.querySelector('[data-framer-name="Navigation Close - Phone"]');
const toggle=header?.querySelector('[data-framer-name="Icon"]');
const menu=document.getElementById('stz-fast-menu');
if(toggle&&menu){
  const setOpen=open=>{menu.toggleAttribute('data-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation')};
  toggle.addEventListener('click',()=>setOpen(!menu.hasAttribute('data-open')));
  toggle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle.click()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false)});
  document.addEventListener('click',e=>{if(!header.contains(e.target)&&!menu.contains(e.target))setOpen(false)});
  menu.addEventListener('click',()=>setOpen(false));
}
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
document.querySelectorAll('[data-framer-name="question"]').forEach((question,index)=>{
  const answerText=faqAnswers[question.textContent.trim()];if(!answerText)return;
  const card=question.parentElement,wrap=card.parentElement;
  const answer=document.createElement('div');answer.className='stz-faq-answer';answer.id='stz-faq-answer-'+index;answer.textContent=answerText;answer.hidden=true;
  card.append(answer);card.classList.add('stz-faq-card');wrap.classList.add('stz-faq-wrap');
  question.setAttribute('role','button');question.setAttribute('aria-controls',answer.id);question.setAttribute('aria-expanded','false');
  const setOpen=open=>{answer.hidden=!open;question.setAttribute('aria-expanded',String(open));card.toggleAttribute('data-stz-open',open)};
  question.addEventListener('click',()=>setOpen(answer.hidden));
  question.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();question.click()}});
});
