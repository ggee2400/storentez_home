import { projectDescription, projects, aiProject } from './project-types.mjs';

const loadingStyle=document.createElement('style');
loadingStyle.textContent=`button[data-stz-loading]{position:relative!important;pointer-events:none!important;opacity:1!important;min-height:40px}button[data-stz-loading]>*{visibility:hidden!important}button[data-stz-loading]::after{content:"";position:absolute;top:50%;left:50%;width:20px;height:20px;border:2px solid #ffffff60;border-top-color:#fff;border-radius:50%;animation:stzFormSpin .8s linear infinite}@keyframes stzFormSpin{to{transform:translate(-50%,-50%) rotate(360deg)}from{transform:translate(-50%,-50%) rotate(0)}}@media(prefers-reduced-motion:reduce){button[data-stz-loading]::after{animation:none;transform:translate(-50%,-50%)}}`;
document.head.append(loadingStyle);
function loading(button,on){if(!button)return;button.disabled=on;button.toggleAttribute('data-stz-loading',on);button.setAttribute('aria-busy',String(on))}
if (/^\/contact\/?$/.test(location.pathname)) {
  const selector = 'form.framer-q62u99';
  let prefill = projectDescription(location.search);
  if (new URLSearchParams(location.search).get('assistant') === '1') {
    try { const brief = sessionStorage.getItem('storentez-ai-brief'); if (brief) prefill += '\n\n' + brief; } catch {}
  }
  const project = [...projects, aiProject].find(p => p.slug === new URLSearchParams(location.search).get('project'));
  const initialized = new WeakSet();
  const busy = new WeakSet();
  const field = (form, placeholder) => form.querySelector('[placeholder="' + placeholder + '"]');
  const style = document.createElement('style');
  style.textContent = '.stz-contact-actions{display:flex!important;align-items:center!important;gap:10px;width:100%;min-width:0;flex:none}.stz-contact-actions>.stz-submit-wrap{flex:1 1 0!important;min-width:0!important;width:auto!important;display:block!important}.stz-submit-wrap button[type=submit]{width:100%!important}.stz-attach{display:flex;align-items:center;justify-content:center;flex:0 0 48px;width:48px;position:relative;font:inherit;color:#20232b}.stz-attach input[type=file]{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden}.stz-attach-trigger{flex:none;width:48px;height:48px;border:0;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#fafafa,#edf0f3);color:#111;cursor:pointer;transition:background .25s,transform .25s}.stz-attach-trigger:hover{background:#e3e7ed;transform:translateY(-2px)}.stz-attach-trigger:focus-visible{outline:2px solid #7365ad;outline-offset:3px}.stz-attach-trigger svg{width:21px;height:21px}.stz-attach-trigger:disabled{opacity:.5;cursor:default}.stz-contact-status{font-size:13px;line-height:1.45;overflow-wrap:anywhere;min-width:0}.stz-contact-status[data-error=true]{color:#b42318}.stz-contact-status[data-error=false]{color:#087a43}.stz-contact-status:empty{display:none}';
  document.head.append(style);
  function enhance(form) {
    const message = field(form, 'Enter message');
    if (!message) return;
    if (!initialized.has(form)) {
      initialized.add(form);
      if (prefill && !message.value.trim()) {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
        setter.call(message,prefill);
        message.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    if (form.querySelector('.stz-attach')) return;
    const submit = form.querySelector('button[type=submit]');
    if (!submit) return;
    const label = document.createElement('div');
    label.className = 'stz-attach';
    label.innerHTML = '<button class="stz-attach-trigger" type="button" aria-label="Attach files (up to 3, 10 MB each)" title="Attach files"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 1 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></button><input type="file" tabindex="-1" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.webp,.zip" aria-label="Project attachments">';
    const picker=label.querySelector('input');
    label.querySelector('button').onclick=()=>picker.click();
    const anchor = [...form.children].find(node => node.contains(submit));
    if(!anchor)return;
    const actions=document.createElement('div');actions.className='stz-contact-actions';
    const status=document.createElement('div');status.className='stz-contact-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    form.insertBefore(actions,anchor);anchor.classList.add('stz-submit-wrap');actions.append(label,anchor);actions.after(status);
    label.querySelector('input').addEventListener('change', event => {
      const files = [...event.target.files];
      const status = form.querySelector('.stz-contact-status');
      const error = files.length > 3 || files.some(f => f.size > 10*1024*1024);
      event.target.setCustomValidity('');
      if(error)event.target.value='';
      label.querySelector('button').setAttribute('aria-label',error||!files.length?'Attach files (up to 3, 10 MB each)':files.length+' files attached. Click to change.');
      status.dataset.error = String(error);
      status.textContent = error ? 'Choose up to 3 files, 10 MB each.' : files.map(f=>f.name).join(' · ');
    });
  }
  let scheduled=false;
  const scan = () => { scheduled=false;document.querySelectorAll(selector).forEach(enhance); };
  scan();
  const observer = new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(scan)}});
  observer.observe(document.body,{childList:true,subtree:true});
  // Capture before the mirrored Framer form can submit to its original destination.
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches(selector)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy.has(form) || !form.reportValidity()) return;
    enhance(form);
    const status = form.querySelector('.stz-contact-status');
    const submit = form.querySelector('button[type=submit]');
    const input = form.querySelector('.stz-attach input');
    if(!status||!input||!submit)return;
    const attachButton=form.querySelector('.stz-attach-trigger');
    const payload = new FormData();
    for (const [key,placeholder] of [['name','Full name'],['email','Email address'],['company','Company name'],['phone','Phone number'],['message','Enter message']]) {
      payload.append(key,field(form,placeholder)?.value || '');
    }
    payload.append('project',project?.slug || '');
    payload.append('website',form.querySelector('input[name=website]')?.value || '');
    for (const file of input.files) payload.append('attachments',file);
    busy.add(form); loading(submit,true); attachButton.disabled=true;
    status.dataset.error = 'false'; status.textContent = 'Sending your message…';
    try {
      const response = await fetch('/api/contact',{method:'POST',body:payload,credentials:'same-origin',headers:{Accept:'application/json'}});
      const result = await response.json().catch(()=>({}));
      if (!response.ok || !result.ok) throw Error(result.error || 'Could not send your message. Please try again.');
      status.textContent = 'Thank you! Your request has been received. Reference: ' + result.reference;
      for (const f of form.querySelectorAll('input:not([aria-hidden]),textarea')) {
        if (f.type === 'file') { f.value = ''; attachButton.setAttribute('aria-label','Attach files (up to 3, 10 MB each)'); }
        else { const proto = f instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,'value').set.call(f,''); f.dispatchEvent(new Event('input',{bubbles:true})); }
      }
    } catch (error) {
      status.dataset.error = 'true'; status.textContent = error.message || 'Please try again.';
    } finally { busy.delete(form); loading(submit,false); attachButton.disabled=false; }
  },true);
}

if(/^\/waitlist\/?$/.test(location.pathname)){
  const busy=new WeakSet();
  document.addEventListener('submit',async e=>{
    const form=e.target;if(!(form instanceof HTMLFormElement)||!form.matches('form.framer-bnswu1'))return;
    e.preventDefault();e.stopImmediatePropagation();if(busy.has(form)||!form.reportValidity())return;
    const button=form.querySelector('button[type=submit]'),email=form.querySelector('input[type=email]');
    let status=form.querySelector('.stz-wait-status');if(!status){status=document.createElement('p');status.className='stz-wait-status';status.setAttribute('role','status');status.style.cssText='font-size:13px;line-height:1.5;overflow-wrap:anywhere';form.append(status)}
    busy.add(form);loading(button,true);status.textContent='';
    const payload=new FormData();for(const [key,value] of Object.entries({name:'Website visitor',email:email.value,company:'Not specified',phone:'Not specified',message:'Project enquiry / follow-up requested.',website:form.querySelector('input[name=website]')?.value||''}))payload.append(key,value);
    try{const response=await fetch('/api/contact',{method:'POST',body:payload,headers:{Accept:'application/json'}});const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Unable to send request.');status.style.color='#087a43';status.textContent='Thank you! Your enquiry has been received. Reference: '+data.reference;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(email,'');email.dispatchEvent(new Event('input',{bubbles:true}))}
    catch(err){status.style.color='#b42318';status.textContent=err.message||'Please try again.'}
    finally{busy.delete(form);loading(button,false)}
  },true);
}
