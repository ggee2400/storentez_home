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
    ['Custom software solutions','Build software around your business needs and connect the tools your team uses.'],
    ['Business automation','Simplify client communication, project tracking and approvals with tailored business workflows.'],
    ['Content management systems','Publish content, manage your website and update business information through a flexible CMS.'],
    ['Website redesign','Modernize your website with intuitive user experiences and a responsive, maintainable interface.']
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
  }
}
