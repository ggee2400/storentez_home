import { projectDescription, projects, aiProject } from './project-types.mjs';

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
    busy.add(form); submit.disabled = true;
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
    } finally { busy.delete(form); submit.disabled = false; }
  },true);
}
