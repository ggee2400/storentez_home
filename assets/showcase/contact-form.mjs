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
  style.textContent = '.stz-attach{display:flex;flex-direction:column;gap:8px;width:100%;font:inherit;color:#20232b}.stz-attach strong{font-size:15px;font-weight:600}.stz-attach input{font:inherit;max-width:100%;width:100%;padding:12px;border:1px dashed #cbd5e1;border-radius:12px;background:transparent;color:inherit;box-sizing:border-box}.stz-attach input::file-selector-button{background:#eaf2ff;color:#1b58b5;border:0;border-radius:8px;padding:8px 12px;margin-right:10px;cursor:pointer;font:inherit}.stz-attach small{font-size:12px;color:#626a79}.stz-contact-status{font-size:14px;line-height:1.45;overflow-wrap:anywhere}.stz-contact-status[data-error=true]{color:#b42318}.stz-contact-status[data-error=false]{color:#087a43}';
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
    const label = document.createElement('label');
    label.className = 'stz-attach';
    label.innerHTML = '<strong>Attachments (optional)</strong><input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.webp,.zip" aria-label="Project attachments"><small>Up to 3 files, 10 MB each. Documents, images and ZIP files.</small><span class="stz-contact-status" role="status" aria-live="polite"></span>';
    const anchor = [...form.children].find(node => node.contains(submit));
    form.insertBefore(label,anchor || null);
    label.querySelector('input').addEventListener('change', event => {
      const files = [...event.target.files];
      const status = label.querySelector('.stz-contact-status');
      const error = files.length > 3 || files.some(f => f.size > 10*1024*1024);
      event.target.setCustomValidity(error ? 'Choose up to 3 files, 10 MB each.' : '');
      status.dataset.error = String(error);
      status.textContent = error ? 'Choose up to 3 files, 10 MB each.' : files.map(f=>f.name).join(' · ');
    });
  }
  const scan = () => document.querySelectorAll(selector).forEach(enhance);
  scan();
  const observer = new MutationObserver(scan);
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
    const payload = new FormData();
    for (const [key,placeholder] of [['name','Full name'],['email','Email address'],['company','Company name'],['phone','Phone number'],['message','Enter message']]) {
      payload.append(key,field(form,placeholder)?.value || '');
    }
    payload.append('project',project?.slug || '');
    payload.append('website',form.querySelector('input[name=website]')?.value || '');
    for (const file of input.files) payload.append('attachments',file);
    busy.add(form); loading(submit,true);
    status.dataset.error = 'false'; status.textContent = 'Sending your message…';
    try {
      const response = await fetch('/api/contact',{method:'POST',body:payload,credentials:'same-origin',headers:{Accept:'application/json'}});
      const result = await response.json().catch(()=>({}));
      if (!response.ok || !result.ok) throw Error(result.error || 'Could not send your message. Please try again.');
      status.textContent = 'Thank you! Your request has been received. Reference: ' + result.reference;
      for (const f of form.querySelectorAll('input:not([aria-hidden]),textarea')) {
        if (f.type === 'file') f.value = '';
        else { const proto = f instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,'value').set.call(f,''); f.dispatchEvent(new Event('input',{bubbles:true})); }
      }
    } catch (error) {
      status.dataset.error = 'true'; status.textContent = error.message || 'Please try again.';
    } finally { busy.delete(form); loading(submit,false); }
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
