// Remove the native touch highlight without changing keyboard focus or click effects.
if(!document.getElementById('stz-tap-highlight')){
  const tapStyle=document.createElement('style');
  tapStyle.id='stz-tap-highlight';
  tapStyle.textContent='html,*{-webkit-tap-highlight-color:transparent!important}';
  document.head.append(tapStyle);
}
import { aiProject } from './project-types.mjs';

const sparkle = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m19 2 .7 2.3L22 5l-2.3.7L19 8l-.7-2.3L16 5l2.3-.7L19 2Z" fill="currentColor"/></svg>';
const launcherRobot = '<svg class="launcher-robot" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false"><path d="M24 11V7" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="5" r="3" fill="white"/><path d="M10 19c-4 0-5 3-5 7s2 7 6 7m27-14c4 0 5 3 5 7s-2 7-6 7" fill="#fff"/><path d="M24 10C12 10 8 16 8 26c0 9 5 14 13 15v5l10-5c7-2 9-7 9-15 0-10-4-16-16-16Z" fill="white"/><rect x="12" y="15" width="24" height="22" rx="10" fill="#080e31"/><rect x="17" y="22" width="4" height="7" rx="2" fill="#30d4eb"/><rect x="27" y="22" width="4" height="7" rx="2" fill="#30d4eb"/></svg>';
const brandLayout = document.createElement('style');
brandLayout.id='stz-brand-layout';
brandLayout.textContent=".framer-X4rtT .framer-17grir{width:166px!important}.framer-ctUua .framer-qainju{width:172px!important}.framer-ctUua [data-framer-name=\"Footer Logo\"] img,.framer-X4rtT .framer-17grir img{object-fit:contain!important;object-position:left center!important}@media(max-width:480px){.framer-X4rtT .framer-17grir{width:150px!important}.framer-ctUua .framer-qainju{width:155px!important}}";
if(!document.getElementById(brandLayout.id))document.head.append(brandLayout);
const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const glyphs = {"bot":"<path d=\"M12 8V4H8\" />\n  <rect width=\"16\" height=\"12\" x=\"4\" y=\"8\" rx=\"2\" />\n  <path d=\"M2 14h2\" />\n  <path d=\"M20 14h2\" />\n  <path d=\"M15 13v2\" />\n  <path d=\"M9 13v2\" />","workflow":"<rect width=\"8\" height=\"8\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M7 11v4a2 2 0 0 0 2 2h4\" />\n  <rect width=\"8\" height=\"8\" x=\"13\" y=\"13\" rx=\"2\" />","book":"<path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />","chart":"<path d=\"M12 16v5\" />\n  <path d=\"M16 14.639V21\" />\n  <path d=\"M20 10.656V21\" />\n  <path d=\"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15\" />\n  <path d=\"M4 18.463V21\" />\n  <path d=\"M8 14.656V21\" />","scan":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\" />\n  <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" />\n  <path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" />\n  <path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" />\n  <path d=\"M7 8h8\" />\n  <path d=\"M7 12h10\" />\n  <path d=\"M7 16h6\" />","app":"<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\" />\n  <path d=\"M14 4v4\" />\n  <path d=\"M18 4v4\" />\n  <path d=\"M2 8h20\" />","info":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 16v-4\" />\n  <path d=\"M12 8h.01\" />","sparkles":"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />\n  <path d=\"M20 2v4\" />\n  <path d=\"M22 4h-4\" />\n  <circle cx=\"4\" cy=\"20\" r=\"2\" />"};
const lucide = name => '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>';
const services = [
  ['AI agents & assistants','Custom conversational AI, internal copilots and tool-connected agents.','bot'],
  ['Intelligent automation','Automate repetitive processes, routing, reporting and human-approved actions.','workflow'],
  ['AI knowledge systems','Search your own documents with retrieval-augmented generation and grounded answers.','book'],
  ['Predictive analytics','Forecast demand, identify patterns and make data-informed business decisions.','chart'],
  ['Computer vision & OCR','Extract information from documents, receipts and images with intelligent validation.','scan'],
  ['AI-powered applications','Build AI-first web and mobile apps, adaptive learning products and smart dashboards.','app']
];

class StorentezAIServices extends HTMLElement {
  connectedCallback(){
    if(this.shadowRoot)return;
    const root=this.attachShadow({mode:'open'});
    root.innerHTML='<style>:host{display:block;width:100%;max-width:100%;min-width:0;contain:inline-size;font-family:inherit;color:#111214}*{box-sizing:border-box}section{width:min(1190px,100%);margin:0 auto;padding:56px 22px 30px}header{text-align:center;max-width:750px;margin:0 auto 42px}.eyebrow{display:inline-flex;align-items:center;gap:7px;padding:8px 15px;border-radius:99px;font-size:13px;font-weight:600;color:#39245e;background:radial-gradient(ellipse at 22% 0%,#fff9,transparent 60%),linear-gradient(125deg,#e5d9fa,#c1afe5 46%,#eee6fa 72%,#b5a2d9);box-shadow:inset 0 1px 1px #fff,0 3px 10px #7254ac20}.eyebrow svg{width:18px;height:18px}h2{font-size:clamp(30px,4.2vw,52px);letter-spacing:-.055em;line-height:1.08;margin:16px 0 12px;font-weight:650}header p{margin:0;font-size:16px;line-height:1.55;color:#596171}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px dotted #b8bec9;border-bottom:1px dotted #b8bec9}.service{display:flex;align-items:flex-start;gap:16px;padding:30px 24px;min-width:0;position:relative;transition:background .4s}.service:not(:nth-child(3n)){border-right:1px dotted #b8bec9}.service:nth-child(-n+3){border-bottom:1px dotted #b8bec9}.service:hover{background:radial-gradient(ellipse at 18% 15%,#dbe4f96b,transparent 75%)}.icon{flex:none;width:32px;height:32px;display:grid;place-items:center;color:#101010}.icon svg{width:27px;height:27px;transition:transform .45s cubic-bezier(.16,1,.3,1)}.service:hover .icon svg{transform:translateY(-3px)}h3{font-size:18px;font-weight:650;letter-spacing:-.035em;margin:2px 0 8px;line-height:1.25}.service p{font-size:14px;color:#596171;margin:0;line-height:1.55}.cta{display:flex;justify-content:center;margin-top:30px}a{display:inline-flex;align-items:center;gap:10px;padding:13px 20px;border-radius:99px;background:#151719;color:white;text-decoration:none;font-weight:600;font-size:14px}a svg{width:17px;height:17px}@media(max-width:810px){section{padding:38px 16px 18px}header{margin-bottom:28px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.service{padding:22px 14px;gap:12px}.service:not(:nth-child(3n)){border-right:0}.service:nth-child(odd){border-right:1px dotted #b8bec9}.service:nth-child(-n+4){border-bottom:1px dotted #b8bec9}h3{font-size:16px}.service p{font-size:13px}.icon{width:25px;height:25px}.icon svg{width:23px;height:23px}}@media(max-width:500px){.grid{grid-template-columns:1fr}.service:nth-child(n){border-right:0;padding:19px 5px;gap:15px}.service:not(:last-child){border-bottom:1px dotted #b8bec9}.service:last-child{border-bottom:0}}@media(prefers-reduced-motion:reduce){.service,.icon svg{transition:none}}</style><section id="ai-solutions" aria-labelledby="ai-heading"><header><span class="eyebrow">'+lucide('sparkles')+' Artificial intelligence &amp; machine learning</span><h2 id="ai-heading">We build intelligence into your business.</h2><p>From AI-native products to intelligent automation, we design and develop practical AI systems that integrate with your existing workflows.</p></header><div class="grid"></div><div class="cta"><a href="/contact?project=ai">Discuss your AI project '+arrow+'</a></div></section>';
    const grid=root.querySelector('.grid');
    for(const [title,detail,path] of services){
      const item=document.createElement('div');item.className='service';
      item.innerHTML='<div class="icon">'+lucide(path)+'</div><div><h3></h3><p></p></div>';
      item.querySelector('h3').textContent=title;item.querySelector('p').textContent=detail;grid.append(item);
    }
    root.querySelector('a').addEventListener('click',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();location.assign('/contact?project=ai')}});
  }
}

class StorentezProjectAssistant extends HTMLElement {
  connectedCallback(){
    if(this.shadowRoot)return;
    const root=this.attachShadow({mode:'open'});
    root.innerHTML='<style>'+
      ':host{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));z-index:2147482000;font-family:inherit;color:#17191e;max-width:calc(100vw - 36px)}*{box-sizing:border-box}button,input,textarea{font:inherit}button{border:0;cursor:pointer}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #7460b4;outline-offset:2px}button:disabled{opacity:.45;cursor:default}'+
      '.launcher{display:flex;align-items:center;gap:9px;min-height:54px;padding:12px 19px;border-radius:99px;color:#fff;font-weight:650;font-size:14px;background:radial-gradient(ellipse at 22% 3%,#d1edff99,transparent 50%),linear-gradient(135deg,#5576dd,#6f54cf 50%,#243d89);box-shadow:inset 0 2px 4px #ffffff80,0 9px 28px #3d4d9948;transition:transform .4s cubic-bezier(.16,1,.3,1)}.launcher:hover{transform:translateY(-3px)}.launcher svg{width:24px;height:24px}'+
      '.panel{display:none;position:absolute;bottom:68px;right:0;width:min(405px,calc(100vw - 36px));height:min(650px,calc(100vh - 110px));height:min(650px,calc(100dvh - 110px));overflow:hidden;flex-direction:column;border-radius:22px;background:#fff;box-shadow:0 14px 60px #18233c35;transform-origin:bottom right}.panel[data-open]{display:flex;animation:expand .34s cubic-bezier(.16,1,.3,1)}@keyframes expand{from{opacity:0;transform:scale(.94) translateY(10px)}to{opacity:1;transform:none}}'+
      '.head{display:flex;align-items:center;gap:10px;flex:none;padding:14px 16px;border-bottom:1px dotted #cbd0d8}.mark{width:34px;height:34px;display:grid;place-items:center;color:#111}.mark svg{width:23px;height:23px}.head strong{font-size:16px;letter-spacing:-.035em}.mode-row{display:flex;align-items:center;gap:4px}.mode{font-size:11px;color:#626875}.new-chat{margin-left:auto;width:30px;height:30px;border-radius:50%;background:#f2f3f5;color:#111;display:grid;place-items:center}.new-chat svg{width:18px;height:18px}.close{margin-left:0;background:#f2f3f5;width:32px;height:32px;border-radius:50%;font-size:22px;color:#252831}.info-wrap{position:relative;display:inline-flex}.info-toggle{background:transparent;color:#111;width:24px;height:24px;padding:4px}.info-toggle svg{width:16px;height:16px}.note{display:none;position:absolute;z-index:10;right:-40px;top:100%;width:min(240px,64vw);font-size:12px;line-height:1.5;color:white;background:#22242a;padding:11px;border-radius:10px;box-shadow:0 8px 22px #10182826}.info-wrap:hover .note,.info-wrap:focus-within .note,.info-wrap[data-open] .note{display:block}'+
      '.thread{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:12px;scrollbar-width:thin}.intro{margin:14px auto 8px;padding:12px 8px 4px;width:100%;max-width:360px;text-align:center;background:none;box-shadow:none;border:0}.intro h2{font-size:23px;line-height:1.18;letter-spacing:-.055em;color:#17191e;font-weight:650;margin:0 0 9px}.intro p{font-size:13px;line-height:1.65;font-weight:400;color:#747780;margin:0 auto;max-width:290px}.chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;width:100%;max-width:440px;align-self:center;margin:0 auto 10px}.chips button{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-width:0;min-height:54px;height:100%;font-size:11px;line-height:1.3;font-weight:500;color:#161719;background:transparent;border:1px dotted #a7adb8;border-radius:10px;padding:10px 7px;text-align:center;overflow-wrap:anywhere;transition:background .2s,border-color .2s}.chips button svg{width:15px;height:15px;color:#111;flex:none}.chips button:hover{background:#f5f3fa;border-color:#8272a4}@media(max-width:810px){.intro{margin-top:22px}.intro h2{font-size:25px}.intro p{font-size:14px}.chips button{font-size:12px;min-height:58px}}@media(max-width:350px){.chips{gap:6px}.chips button{flex-direction:column;gap:5px;padding:9px 4px}}.message{max-width:90%;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;padding:11px 13px;border-radius:14px;margin:0}.message.assistant{align-self:flex-start;background:#f1f3f6;border-bottom-left-radius:4px}.message.user{align-self:flex-end;background:#eae4f8;border-bottom-right-radius:4px}.typing{display:flex;align-items:center;gap:8px;padding:14px 15px;align-self:flex-start;background:transparent;min-height:36px}.typing i{width:10px;height:10px;border-radius:50%;background:radial-gradient(circle at 30% 19%,#fff 0%,#d9dbe9 22%,#8d86ad 52%,#4d4965 78%,#c8c6dc 100%);box-shadow:inset 0 1px 2px #fff9,0 4px 6px #43415823;animation:liquidBounce 1.9s cubic-bezier(.45,0,.3,1) infinite}.typing i:nth-child(2){animation-delay:-.55s;animation-duration:2.2s;background:radial-gradient(circle at 30% 19%,#fff,#cddbea 27%,#7898ba 58%,#4a607d 79%,#c9deef)}.typing i:nth-child(3){animation-delay:-1.1s;animation-duration:2.45s;background:radial-gradient(circle at 30% 19%,#fff,#e8def3 25%,#ab91c3 52%,#6c547f 79%,#d9c8ec)}@keyframes liquidBounce{0%,100%{transform:translateY(1px) scale(1.13,.87)}45%{transform:translateY(-7px) scale(.89,1.12)}75%{transform:translateY(0) scale(1.04,.96)}}.message.revealing{min-height:40px}.message.revealing::after{content:"";display:inline-block;width:2px;height:1em;vertical-align:-2px;margin-left:2px;background:#8272a4;animation:cursorGlow .8s ease-in-out infinite alternate}@keyframes cursorGlow{to{opacity:.2}}'+
      '.composer{flex:none;padding:11px 14px 13px;border-top:1px dotted #cbd0d8;background:white}.input-row{display:flex;align-items:flex-end;gap:8px;background:#f5f6f8;border-radius:15px;padding:7px}.input-row textarea{flex:1;min-width:0;resize:none;border:0;background:transparent;min-height:42px;max-height:100px;padding:9px 5px;font-size:13px;color:#17191e}.send{width:36px;height:36px;flex:none;border-radius:50%;background:#15171b;color:white;display:grid;place-items:center}.send svg{width:18px;height:18px;transition:opacity .2s,transform .35s}.send{position:relative;transition:background .4s,box-shadow .4s}.send[data-sending]{opacity:1;background:radial-gradient(circle at 28% 17%,#fff,#c6b7e6 30%,#7d6ba9 68%,#49366c);box-shadow:0 3px 12px #9e87cc55}.send[data-sending] svg{opacity:0;transform:scale(.25)}.send[data-sending]::after{content:"";position:absolute;inset:6px;border-radius:50%;border:2px solid #fff4;border-top-color:white;border-right-color:#e1d7ff;animation:sendRing .9s linear infinite}@keyframes sendRing{to{transform:rotate(360deg)}}.sharing{font-size:10px;color:#6b6875;line-height:1.4;margin:0}.sharing a{color:inherit;text-decoration:underline}.bottom{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:9px}.finish{background:transparent;color:#50417b;font-size:12px;font-weight:650;padding:7px 0}.privacy{font-size:10px;color:#666d78;line-height:1.4;margin:0}.status{font-size:12px;color:#a33737;line-height:1.4;margin:0}.status:empty{display:none}'+
      '.review{display:none;flex:1;overflow:auto;min-height:0;padding:16px;overscroll-behavior:contain}.review[data-open]{display:block}.review h3{margin:0 0 8px;font-size:18px}.review p{font-size:12px;line-height:1.5;color:#5c626e}.review label{display:block;font-size:12px;font-weight:600;margin:12px 0 5px}.review textarea,.review input:not([type=checkbox]){display:block;width:100%;padding:10px;border:1px solid #d9dde5;border-radius:10px;background:#f9fafb;color:#17191e;font-size:13px}.review textarea{min-height:140px;resize:vertical}.review .consent{display:flex;gap:7px;align-items:flex-start;font-weight:400;line-height:1.45}.consent input{flex:none;margin-top:2px}.review-actions{display:flex;gap:8px;margin-top:14px}.review-actions button{flex:1;padding:12px 8px;border-radius:99px;font-size:12px;font-weight:600;background:#edf0f5;color:#252831}.review-actions .submit{background:#17191e;color:white}.success{background:#eef4ee;color:#254a30;padding:14px;border-radius:12px;font-size:13px;line-height:1.6;overflow-wrap:anywhere}'+
      '@media(max-width:480px){:host{right:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:calc(100vw - 24px)}.launcher{min-height:49px;padding:10px 15px}.panel{width:calc(100vw - 24px);bottom:60px;height:min(650px,calc(100dvh - 90px))}.thread{padding:12px}}@media(prefers-reduced-motion:reduce){.launcher{transition:none}.panel[data-open],.typing i,.send[data-sending]::after,.message.revealing::after{animation:none}}'+
      '.panel[data-open]{animation:none;transform-origin:center;z-index:2}.panel[data-folding]{pointer-events:none;will-change:transform}.liquid-transition{position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden;isolation:isolate}.liquid-tile{position:absolute;overflow:hidden;transform-origin:center;will-change:transform,opacity,border-radius;isolation:isolate;contain:layout paint;box-shadow:0 6px 25px #3f315025}.liquid-sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(ellipse at 12% 0%,#ffffffc0,transparent 60%),linear-gradient(145deg,#e6e0f1a0,#faf9fc60 46%,#bcb1d39c);box-shadow:inset 1px 1px 2px #fff,inset -1px -1px 2px #9e94b24d;opacity:0}.liquid-metal-rim{position:absolute;inset:0;z-index:4;border-radius:inherit;pointer-events:none;opacity:0;border:3px solid var(--metal-mid);box-shadow:inset 0 0 2px #fff8;will-change:opacity}@supports ((mask-composite:exclude) or (-webkit-mask-composite:xor)){.liquid-metal-rim{border:0;padding:3px;background:linear-gradient(145deg,var(--metal-dark) 0%,var(--metal-light) 19%,var(--metal-mid) 36%,var(--metal-shadow) 53%,var(--metal-glint) 72%,var(--metal-mid) 88%,var(--metal-dark) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude}}.panel[data-liquid-copy]{position:absolute!important;inset:auto!important;display:flex!important;max-width:none!important;max-height:none!important;min-height:0!important;margin:0!important;border-radius:0!important;box-shadow:none!important;opacity:1!important;transform:none!important;animation:none!important;pointer-events:none!important;overflow:hidden!important}.panel[data-liquid-copy] *{animation:none!important;transition:none!important;caret-color:transparent!important}.panel[data-folding]{pointer-events:none;will-change:opacity}.liquid-tile .panel[data-liquid-copy]{left:var(--tile-left)!important;top:var(--tile-top)!important;width:var(--tile-width)!important;height:var(--tile-height)!important}.launcher[data-folding]{transform:scale(.94)}.panel .thread{-webkit-overflow-scrolling:touch}.panel .composer{padding-bottom:max(13px,env(safe-area-inset-bottom))}@media(max-width:810px){:host([data-chat-open]){z-index:2147483646}.panel[data-open]{position:fixed;left:0;right:0;top:var(--chat-top,0px);bottom:auto;width:100vw;max-width:none;height:100vh;height:var(--chat-height,100dvh);border-radius:0;box-shadow:none}.panel .head{padding-top:max(14px,env(safe-area-inset-top));padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}.panel .thread{padding:16px}.panel .message,.panel .intro{font-size:15px}.panel .input-row textarea{font-size:16px}.panel .composer{padding-left:max(14px,env(safe-area-inset-left));padding-right:max(14px,env(safe-area-inset-right))}.panel .send{width:44px;height:44px}.panel .close,.panel .new-chat{width:40px;height:40px;flex:none}:host([data-chat-open]) .launcher{visibility:hidden}}'+
      '.launcher.chatBtn{width:55px;height:55px;min-height:55px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:none;background-color:#FFE53B;background-image:linear-gradient(147deg,#FFE53B,#FF2525,#FFE53B);cursor:pointer;padding:3px 0 0;box-shadow:5px 5px 10px rgba(0,0,0,.164);position:relative;background-size:300%;background-position:left;transition-duration:1s;transition-property:background-position,transform;gap:0;overflow:visible}.launcher.chatBtn:hover{background-position:right;transform:none}.launcher.chatBtn[data-folding]{transform:scale(.94)}.launcher.chatBtn .launcher-robot{width:39px;height:39px;display:block;flex:none;overflow:visible}.chatBtn .tooltip{position:absolute;top:-40px;left:50%;transform:translateX(-50%);opacity:0;background-color:rgb(255,180,82);color:white;padding:5px 10px;border-radius:5px;display:flex;align-items:center;justify-content:center;transition-duration:.5s;pointer-events:none;letter-spacing:.5px;white-space:nowrap}.chatBtn:hover .tooltip,.chatBtn:focus-visible .tooltip{opacity:1;transition-duration:.5s}@media(prefers-reduced-motion:reduce){.launcher.chatBtn,.chatBtn .tooltip{transition:none}}'+
      '.composer{border-top:0;padding:13px 14px max(13px,env(safe-area-inset-bottom))}.container-ia-chat{position:relative;display:flex;align-items:center;justify-content:flex-end;width:100%;min-height:48px}.container-ia-chat .input-text{max-width:calc(100% - 108px);width:100%;margin-left:108px;padding:13px 46px 13px 16px;border-radius:50px;border:none;outline:none;background:#e9e9e9;color:#4c4c4c;font-size:14px;line-height:20px;font-weight:500;resize:none;height:46px;transition:max-width .5s cubic-bezier(.175,.885,.32,1.05),margin-left .5s cubic-bezier(.175,.885,.32,1.05);z-index:2;min-width:0}.input-text::placeholder{color:#959595}.input-text::selection{background:#4c4c4c;color:#e9e9e9}.container-upload-files{position:absolute;left:0;display:flex;gap:2px;color:#aaa;transition:opacity .5s,transform .5s,filter .5s}.upload-file{background:transparent;color:inherit;padding:5px;width:34px;height:38px;display:grid;place-items:center;transition:color .5s,transform .5s}.upload-file svg{width:23px;height:23px}.upload-file:hover{color:#4c4c4c;transform:scale(1.1)}.container-ia-chat .label-files,.container-ia-chat .label-voice,.container-ia-chat .label-text{position:absolute;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:36px;height:36px;padding:6px;border:0;border-radius:50%;transition:transform .5s cubic-bezier(.175,.885,.32,1.05),opacity .3s;z-index:3}.label-files{left:0;color:#959595;background:#e9e9e9;opacity:0;visibility:hidden;pointer-events:none;transform:translate(-20px,-50%)!important}.label-voice{right:5px;color:#959595;background:transparent}.label-text.send{right:5px;color:#fff;background:linear-gradient(to top right,#9147ff,#ff4141);box-shadow:inset 0 0 4px #ffffff80;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-50%) scale(.25)}.label-text.send svg{width:23px;height:23px}.container-ia-chat[data-expanded] .input-text{max-width:calc(100% - 42px);margin-left:42px}.container-ia-chat[data-expanded] .container-upload-files{opacity:0;visibility:hidden;pointer-events:none;filter:blur(5px)}.container-ia-chat[data-expanded] .label-files{opacity:1;visibility:visible;pointer-events:auto;transform:translate(0,-50%)!important}.container-ia-chat[data-has-message] .label-text,.container-ia-chat[data-busy] .label-text{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(-50%) scale(1)}.container-ia-chat[data-has-message] .label-voice,.container-ia-chat[data-busy] .label-voice{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-50%) scale(.25)}.container-ia-chat[data-menu] .container-upload-files{opacity:1;visibility:visible;pointer-events:auto;filter:none;bottom:54px;background:white;box-shadow:0 8px 25px #0002;border-radius:20px;padding:5px;z-index:4}.attachment-preview{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px}.attachment-preview:empty{display:none}.file-chip{display:flex;align-items:center;gap:5px;max-width:100%;font-size:12px;background:#f1f1f4;border-radius:10px;padding:6px 8px}.file-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.file-chip button{background:transparent;color:#444;padding:2px;font-size:15px}.voice-card{position:absolute;bottom:0;right:0;width:min(300px,100%);height:300px;background:#e9e9e9;border-radius:3rem;box-shadow:0 10px 40px #00004040,inset 0 0 10px #ffffff80;z-index:9;display:flex;align-items:center;flex-direction:column;justify-content:space-between;padding:20px;overflow:hidden}.voice-card[hidden]{display:none}.voice-title{font-size:20px;color:#52505f;font-weight:500}.voice-card small{font-size:11px;color:#555}.voice-cancel{color:#34323b;background:#fff9;border-radius:20px;padding:8px 14px;font-size:12px}.ai-orb{position:relative;width:160px;height:160px;display:grid;place-items:center;animation:stz-orb-breathe 5s ease-in-out infinite}.orb-core{width:110px;height:110px;border-radius:50%;overflow:hidden;position:relative;background:#b6a9f8;display:grid;place-items:center}.orb-core i{position:absolute;aspect-ratio:1;border-radius:50%;width:110px;background:#6d67c8;animation:stz-orb-flow 5.2s linear infinite}.orb-core i:nth-child(2){background:radial-gradient(#c979ee,#74bcd6);width:90px;animation-duration:5.5s;animation-delay:-1s}.orb-core i:nth-child(3){background:radial-gradient(#ef788c,#e7e7fb);width:65px;animation-duration:6s;animation-delay:-2s}.orb-core i:nth-child(4){background:radial-gradient(#eb7fc6,transparent);width:75px;animation-duration:4.8s;animation-delay:-3s}.orb-glass{position:absolute;inset:25px;border-radius:50%;backdrop-filter:blur(10px);box-shadow:0 0 25px white,0 20px 35px #0003;background:radial-gradient(45px at 70% 30%,#ffffffb0,transparent)}.orb-rings{position:absolute;inset:0;border-radius:50%;border:4px solid transparent;background:linear-gradient(white,blue,magenta,violet,lightyellow) border-box;mask:linear-gradient(#fff 0 0) padding-box,linear-gradient(#fff 0 0);mask-composite:exclude;animation:stz-orb-ring 10s ease-in-out infinite}.ai-orb:before,.ai-orb:after{content:"";position:absolute;inset:24px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 30px #eaaaff;animation:stz-orb-wave 1.5s linear infinite}.ai-orb:after{animation-delay:.4s}@keyframes stz-orb-wave{0%{opacity:0;transform:scale(1)}35%{opacity:1;transform:scale(1.3)}70%,100%{opacity:0;transform:scale(1.6)}}@keyframes stz-orb-flow{0%{transform:rotate(0deg) translate(40%) scale(.8)}50%{transform:rotate(180deg) translate(40%) scale(1.3)}100%{transform:rotate(360deg) translate(40%) scale(.8)}}@keyframes stz-orb-ring{0%,25%{transform:rotateY(90deg) rotateX(90deg)}50%,75%{transform:rotateY(270deg) rotateX(270deg)}100%{transform:rotateY(450deg) rotateX(450deg)}}@keyframes stz-orb-breathe{0%,100%{transform:scale(.97)}50%{transform:scale(1)}}@media(max-width:810px){.container-ia-chat .input-text{font-size:16px}.container-ia-chat .label-text.send{width:36px;height:36px}}@media(prefers-reduced-motion:reduce){.container-ia-chat *,.container-ia-chat *::before,.container-ia-chat *::after{animation:none!important;transition:none!important}}.note a{color:white;text-decoration:underline}.mode{font-size:10px}'+
      '</style><button class="launcher chatBtn" type="button" aria-label="Chat with AI" aria-expanded="false" aria-controls="project-panel">'+launcherRobot+'<span class="tooltip" aria-hidden="true">Chat</span></button><section class="panel" id="project-panel" data-lenis-prevent role="dialog" aria-label="Project assistant"><div class="head"><span class="mark">'+lucide('sparkles')+'</span><div><strong>Storentez assistant</strong><div class="mode-row"><span class="mode">Project planning · Shared with team</span><span class="info-wrap"><button class="info-toggle" type="button" aria-label="Assistant information" aria-describedby="assistant-info" aria-expanded="false">'+lucide('info')+'</button><span class="note" id="assistant-info" role="tooltip">Messages and attachments are saved for our development team. Chat history stays in this browser for continuity. Messages may be processed by an AI service. <a href="/chat-privacy" target="_blank" rel="noopener">Privacy details</a></span></span></div></div><button class="new-chat" type="button" aria-label="Start a new chat" title="Start a new chat"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button><button class="close" aria-label="Close assistant" type="button">×</button></div><div class="thread" role="log" aria-live="polite" data-lenis-prevent><div class="intro"><h2>What are you looking to build?</h2><p>Explore your ideas and shape a project brief with our development team.</p></div><div class="chips"></div></div><form class="composer"><p class="status" role="status"></p><div class="attachment-preview" aria-live="polite"></div><div class="container-ia-chat"><textarea class="input-text" aria-label="Your message" maxlength="1500" rows="1" placeholder="Ask Anything..."></textarea><div class="container-upload-files"><button type="button" class="upload-file" data-pick="camera" aria-label="Take a photo"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3"/></svg></button><button type="button" class="upload-file" data-pick="photo" aria-label="Choose photos"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3-3a2 2 0 0 0-3 0l-9 9"/></svg></button><button type="button" class="upload-file" data-pick="file" aria-label="Attach documents"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg></button></div><button type="button" class="label-files" aria-label="Attachment options" aria-expanded="false"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7v14"/></svg></button><button type="button" class="label-voice" aria-label="Dictate a message"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16m4-13v10M8 7v10m12-6v2M4 11v2"/></svg></button><button class="send label-text" type="submit" aria-label="Send message"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7m-7 7V5"/></svg></button><input class="file-camera" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden><input class="file-photo" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden><input class="file-doc" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.webp,.zip" multiple hidden><div class="voice-card" hidden><div class="voice-title">Listening…</div><div class="ai-orb"><div class="orb-core"><i></i><i></i><i></i><i></i><div class="orb-rings"></div></div><div class="orb-glass"></div></div><button type="button" class="voice-cancel">Stop dictation</button><small>Review your words before sending.</small></div></div></form></section>';
    const $=selector=>root.querySelector(selector);
    const panel=$('.panel'),launcher=$('.launcher'),thread=$('.thread'),composer=$('.composer'),input=composer.querySelector('textarea'),send=$('.send'),status=$('.status'),mode=$('.mode'),info=$('.info-wrap'),infoToggle=$('.info-toggle');
    let messages=[],busy=false,attachments=[];
    const inputRow=$('.container-ia-chat'),fileMenu=$('.label-files'),voiceButton=$('.label-voice'),voiceCard=$('.voice-card'),filePreview=$('.attachment-preview');
    const cacheKey='storentez-project-chat-v1';
    const newId=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,ch=>{const n=crypto.getRandomValues(new Uint8Array(1))[0]%16;return(ch==='x'?n:(n&3)|8).toString(16)});
    let chatId=newId(),pending='',savedAt=0;
    try{
      const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
      if(cached&&Date.now()-cached.savedAt<30*86400000&&/^[a-f0-9-]{36}$/i.test(cached.chatId)&&Array.isArray(cached.messages)&&cached.messages.length<=40&&cached.messages.every((m,i)=>m&&m.role===(i%2?'assistant':'user')&&typeof m.text==='string'&&m.text.length<=4000)&&cached.messages.length%2===0){
        chatId=cached.chatId;messages=cached.messages;pending=typeof cached.pending==='string'?cached.pending.slice(0,1500):'';savedAt=cached.savedAt;
      }
    }catch{}
    const persist=()=>{try{localStorage.setItem(cacheKey,JSON.stringify({chatId,messages:messages.length%2?messages.slice(0,-1):messages,pending,savedAt:Date.now()}))}catch{}};
    const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroll=()=>{thread.scrollTop=thread.scrollHeight};
    const setInfo=open=>{info.toggleAttribute('data-open',open);infoToggle.setAttribute('aria-expanded',String(open))};
    const mobile=matchMedia('(max-width:810px)');
    
    let transitionBusy=false, locked=null;
    const viewport=()=>{
      const v=window.visualViewport;
      this.style.setProperty('--chat-height',Math.round(v?.height||innerHeight)+'px');
      this.style.setProperty('--chat-top',Math.round(v?.offsetTop||0)+'px');
    };
    window.visualViewport?.addEventListener('resize',viewport);
    window.visualViewport?.addEventListener('scroll',viewport);
    window.addEventListener('resize',viewport);
    const lock=()=>{
      if(locked||!mobile.matches)return;
      const b=document.body,s=b.style;
      locked={y:scrollY,position:s.position,top:s.top,width:s.width,overflow:s.overflow};
      s.position='fixed';s.top=-locked.y+'px';s.width='100%';s.overflow='hidden';
      panel.setAttribute('aria-modal','true');
    };
    const unlock=()=>{
      if(locked){const old=locked;locked=null;const s=document.body.style;s.position=old.position;s.top=old.top;s.width=old.width;s.overflow=old.overflow;window.scrollTo(0,old.y)}
      panel.removeAttribute('aria-modal');
    };
    mobile.addEventListener?.('change',()=>{if(panel.hasAttribute('data-open')){viewport();if(mobile.matches)lock();else unlock()}});
    // Each fragment shows an actual clipped slice of the current chat, not
    // a generic placeholder. The visual copies are inert and never submitted.
    async function liquidTiles(open){
      const p=panel.getBoundingClientRect();
      if(p.width<1||p.height<1)return;
      const layer=document.createElement('div');
      layer.className='liquid-transition';layer.setAttribute('aria-hidden','true');layer.inert=true;
      const cols=2,rows=3;
      // Six distinct metal alloys; the gradient rim is independent of the chat content.
      const liquidMetals=[
        ['#a19ab8','#f9f6ff','#a79acb','#706284','#e9dfff'], // lavender platinum
        ['#748da9','#f3faff','#a0c6e1','#50708f','#e5f4ff'], // ice blue titanium
        ['#b38b9d','#fff4f6','#e6b8c9','#966d85','#fbe4ec'], // rose chrome
        ['#aa9876','#fff9e5','#dbc497','#97815b','#f8ecd0'], // champagne gold
        ['#739b92','#effff8','#a8d7c7','#527c74','#e2f9ef'], // mint silver
        ['#969aab','#ffffff','#c3c7d4','#777b8e','#eff1f7']  // polished silver
      ];
      const width=p.width/cols,height=p.height/rows;
      const vw=window.innerWidth,vh=window.innerHeight;
      const template=panel.cloneNode(true);
      template.removeAttribute('id');template.removeAttribute('role');template.removeAttribute('aria-modal');
      template.setAttribute('aria-hidden','true');template.setAttribute('data-liquid-copy','');template.removeAttribute('data-folding');
      template.inert=true;
      template.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      template.querySelectorAll('input[type=file]').forEach(el=>el.remove());
      template.querySelectorAll('textarea').forEach(el=>{el.textContent=input.value;el.value=input.value});
      const fragments=[],animations=[];
      panel.setAttribute('data-folding','');launcher.setAttribute('data-folding','');
      try{
        for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
          const index=row*cols+col;
          const x=col*width,y=row*height;
          const tile=document.createElement('div');tile.className='liquid-tile';
          // A half-pixel overlap prevents visible seams at the end of assembly.
          Object.assign(tile.style,{left:(p.left+x)+'px',top:(p.top+y)+'px',width:(width+.65)+'px',height:(height+.65)+'px',opacity:'0'});
          tile.style.setProperty('--tile-left',-x+'px');tile.style.setProperty('--tile-top',-y+'px');
          tile.style.setProperty('--tile-width',p.width+'px');tile.style.setProperty('--tile-height',p.height+'px');
          const copy=template.cloneNode(true),sheen=document.createElement('div'),rim=document.createElement('div');
          sheen.className='liquid-sheen';rim.className='liquid-metal-rim';
          const metal=liquidMetals[index];
          ['dark','light','mid','shadow','glint'].forEach((tone,i)=>rim.style.setProperty('--metal-'+tone,metal[i]));
          tile.append(copy,sheen,rim);layer.append(tile);
          fragments.push({tile,copy,sheen,rim,x,y,index,row,col});
        }
        root.append(layer);
        for(const f of fragments){
          const {tile,copy,sheen,rim,index,row,col,x,y}=f;
          const copyThread=copy.querySelector('.thread');if(copyThread)copyThread.scrollTop=thread.scrollTop;
          const copyInput=copy.querySelector('textarea');if(copyInput){copyInput.value=input.value;copyInput.scrollTop=input.scrollTop}
          // Alternate arrivals from all four edges; offsets are deterministic
          // so the opening/closing retain the same visual choreography.
          const edge=[0,2,1,0,3,1][index];
          const drift=((index*37)%101)/100;
          const cx=p.left+x+width/2,cy=p.top+y+height/2;
          let ox,oy;
          if(edge===0){ox=-width*.35;oy=vh*(.08+.84*drift)}
          else if(edge===1){ox=vw+width*.35;oy=vh*(.08+.84*drift)}
          else if(edge===2){ox=vw*(.08+.84*drift);oy=-height*.35}
          else{ox=vw*(.08+.84*drift);oy=vh+height*.35}
          const dx=ox-cx,dy=oy-cy,angle=(index%2?-1:1)*(6+(index%5)*3);
          const duration=1380,stagger=(index*53%155);
          const frames=[
            {transform:'translate('+dx+'px,'+dy+'px) scale(.36,.54) rotate('+angle+'deg)',opacity:0,borderRadius:'42%',offset:0},
            {transform:'translate('+dx*.68+'px,'+dy*.68+'px) scale(.78,.64) rotate('+angle*.55+'deg)',opacity:.88,borderRadius:'30%',offset:.27},
            {transform:'translate('+dx*.10+'px,'+dy*.10+'px) scale(.96,.96) rotate('+angle*.08+'deg)',opacity:1,borderRadius:'20px',offset:.70},
            {transform:'translate(0px,0px) scale(1,1) rotate(0deg)',opacity:1,borderRadius:'0px',offset:1}
          ];
          const direction=open?'normal':'reverse';
          const timing={duration,delay:open?stagger:155-stagger,easing:'cubic-bezier(.35,.04,.18,1)',fill:'both',direction};
          animations.push(tile.animate(frames,timing));
          // Fade the metallic surface away as the actual message slices meet.
          animations.push(tile.animate([{boxShadow:'0 10px 24px #3e31502c',offset:0},{boxShadow:'0 4px 14px #54496618',offset:.65},{boxShadow:'0 0 0 transparent',offset:1}],timing));
          // The sheen stays visible only while the liquid pieces travel.
          animations.push(sheen.animate([{opacity:.65,offset:0},{opacity:.35,offset:.55},{opacity:0,offset:1}],timing));
          // Reverse restores each metallic rim as the fused chat breaks apart.
          animations.push(rim.animate([{opacity:1,offset:0},{opacity:1,offset:.72},{opacity:.8,offset:.85},{opacity:0,offset:1}],timing));
        }
        const total=1535;
        const fade=panel.animate([{opacity:0,offset:0},{opacity:0,offset:.86},{opacity:1,offset:1}],{duration:total,direction:open?'normal':'reverse',easing:'linear',fill:'both'});
        animations.push(fade);
        // The tiles sit above the live chat until the final crossfade.
        animations.push(layer.animate([{opacity:1,offset:0},{opacity:1,offset:.86},{opacity:0,offset:1}],{duration:total,direction:open?'normal':'reverse',fill:'both'}));
        await Promise.allSettled(animations.map(a=>a.finished));
      }finally{
        if(!open)panel.style.opacity='0';
        layer.remove();animations.forEach(a=>a.cancel());
      }
    }
    const setOpen=async open=>{
      if(transitionBusy||open===panel.hasAttribute('data-open'))return;
      transitionBusy=true;
      launcher.setAttribute('aria-expanded',String(open));
      try{
        if(open){viewport();this.setAttribute('data-chat-open','');panel.setAttribute('data-open','');lock();scroll();if(pending&&!busy){input.value=pending;status.textContent='Your last message is ready to retry.'}updateComposer()}
        else{stopVoice();closeFiles();setInfo(false);input.blur();viewport()}
        if(!reduced()&&panel.animate)await liquidTiles(open);
      }finally{
        panel.removeAttribute('data-folding');launcher.removeAttribute('data-folding');
        if(!open){panel.removeAttribute('data-open');panel.style.opacity='';this.removeAttribute('data-chat-open');unlock();launcher.focus({preventScroll:true})}
        else{$('.close').focus({preventScroll:true});scroll()}
        transitionBusy=false;
      }
    };
    root.addEventListener('keydown',e=>{
      if(e.key!=='Tab'||!mobile.matches||!panel.hasAttribute('data-open'))return;
      const focusable=[...panel.querySelectorAll('button:not(:disabled),a[href],textarea:not(:disabled)')].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden');
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&root.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&root.activeElement===last){e.preventDefault();first.focus()}
    });
    launcher.onclick=()=>setOpen(!panel.hasAttribute('data-open'));$('.close').onclick=()=>setOpen(false);
    infoToggle.onclick=()=>setInfo(!info.hasAttribute('data-open'));
    root.addEventListener('click',e=>{if(!e.composedPath().includes(info))setInfo(false)});
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){if(info.hasAttribute('data-open')){setInfo(false);infoToggle.blur()}else setOpen(false)}});
    for(const event of ['wheel','touchstart','touchmove','touchend'])panel.addEventListener(event,e=>e.stopPropagation(),{passive:true});
    const atLimit=()=>messages.length>=39||messages.reduce((n,m)=>n+m.text.length,0)>=25000;
    const updateComposer=()=>{
      const has=!!input.value.trim()||attachments.length>0;
      inputRow.toggleAttribute('data-has-message',has);
      inputRow.toggleAttribute('data-expanded',has||root.activeElement===input||inputRow.hasAttribute('data-menu'));
      inputRow.toggleAttribute('data-busy',busy);
      fileMenu.setAttribute('aria-expanded',String(inputRow.hasAttribute('data-menu')));
    };
    const refresh=()=>{$('.new-chat').disabled=busy;send.disabled=busy||atLimit();input.disabled=busy||atLimit();fileMenu.disabled=busy||atLimit();voiceButton.disabled=busy||atLimit();inputRow.querySelectorAll('.upload-file').forEach(b=>b.disabled=busy||atLimit());$('.chips').querySelectorAll('button').forEach(b=>b.disabled=busy||atLimit());filePreview.querySelectorAll('button').forEach(b=>b.disabled=busy);updateComposer()};
    function renderFiles(){
      filePreview.replaceChildren();
      attachments.forEach((file,index)=>{
        const chip=document.createElement('div');chip.className='file-chip';
        const name=document.createElement('span');name.textContent=file.name;
        const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+file.name);remove.disabled=busy;
        remove.onclick=()=>{if(!busy){attachments.splice(index,1);renderFiles()}};
        chip.append(name,remove);filePreview.append(chip);
      });
      updateComposer();
    }
    const closeFiles=()=>{inputRow.removeAttribute('data-menu');updateComposer()};
    // Keep the expanding input stable until a pointer click on its plus control completes.
    fileMenu.addEventListener('pointerdown',e=>e.preventDefault());
    fileMenu.onclick=()=>{inputRow.toggleAttribute('data-menu');updateComposer()};
    for(const [kind,selector] of [['camera','.file-camera'],['photo','.file-photo'],['file','.file-doc']]){
      const picker=$(selector);
      inputRow.querySelector('[data-pick="'+kind+'"]').onclick=()=>{if(!busy){picker.click();closeFiles()}};
      picker.onchange=()=>{
        const picked=[...picker.files];picker.value='';
        if(busy)return;
        const allowed=/\.(pdf|docx?|xlsx?|pptx?|txt|csv|png|jpe?g|webp|zip)$/i;
        if(picked.some(f=>!allowed.test(f.name)||f.size===0||f.size>10*1024*1024)){status.textContent='Choose supported non-empty files, up to 10 MB each.';return}
        const unique=picked.filter((f,i)=>![...attachments,...picked.slice(0,i)].some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified));
        if(attachments.length+unique.length>3){status.textContent='Choose up to 3 attachments per conversation.';return}
        attachments.push(...unique);status.textContent='';renderFiles();
      };
    }
    input.addEventListener('input',updateComposer);
    input.addEventListener('focus',updateComposer);
    input.addEventListener('blur',()=>queueMicrotask(updateComposer));
    root.addEventListener('click',e=>{if(!e.composedPath().includes(inputRow))closeFiles()});
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    let recognition=null;
    const stopVoice=()=>{if(recognition){const current=recognition;recognition=null;try{current.abort()}catch{}}voiceCard.hidden=true;voiceButton.setAttribute('aria-pressed','false')};
    voiceButton.onclick=()=>{
      if(!Speech){status.textContent='Voice dictation is not supported by this browser. You can use your keyboard microphone or type a message.';return}
      if(!window.confirm('Start voice dictation? Your browser may use an online speech recognition service. Review the transcript before sending.'))return;
      closeFiles();const prior=input.value.trim();const session=new Speech();recognition=session;session.lang=navigator.language||'en-US';session.interimResults=true;session.continuous=false;
      session.onresult=e=>{if(recognition!==session)return;let spoken='';for(let i=0;i<e.results.length;i++)spoken+=e.results[i][0].transcript+' ';input.value=(prior+' '+spoken).trim().slice(0,1500);updateComposer()};
      session.onerror=e=>{if(recognition!==session)return;status.textContent=e.error==='not-allowed'?'Microphone permission was denied.':'Voice dictation could not finish. Please type or retry.';stopVoice()};
      session.onend=()=>{if(recognition===session){recognition=null;voiceCard.hidden=true;voiceButton.setAttribute('aria-pressed','false');updateComposer()}};
      try{session.start();voiceCard.hidden=false;voiceButton.setAttribute('aria-pressed','true');status.textContent=''}catch{stopVoice();status.textContent='Unable to start voice dictation.'}
    };
    $('.voice-cancel').onclick=stopVoice;
    $('.close').addEventListener('click',stopVoice);
    root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!voiceCard.hidden)stopVoice()});

    function bubble(role,text){const div=document.createElement('div');div.className='message '+role;div.textContent=text;thread.append(div);scroll();return div}
    async function reveal(text){
      const div=bubble('assistant','');
      if(reduced()){div.textContent=text;scroll();return}
      div.classList.add('revealing');
      div.setAttribute('aria-hidden','true');
      const letters=Array.from(text);
      await new Promise(resolve=>{
        let index=0,start=0;
        const pace=Math.max(8,Math.min(22,4400/Math.max(letters.length,1)));
        function frame(now){if(!start)start=now;const end=Math.min(letters.length,Math.floor((now-start)/pace)+1);if(end>index){div.textContent+=letters.slice(index,end).join('');index=end;scroll()}if(index<letters.length)requestAnimationFrame(frame);else resolve()}
        requestAnimationFrame(frame);
      });
      div.removeAttribute('aria-hidden');div.classList.remove('revealing');scroll();
    }
    async function requestReply(){
      const payload={action:'chat',chat_id:chatId,sharing_notice:true,messages};
      const headers={Accept:'application/json'};let body;
      if(attachments.length){body=new FormData();body.append('payload',JSON.stringify(payload));for(const file of attachments)body.append('attachments',file,file.name)}else{headers['Content-Type']='application/json';body=JSON.stringify(payload)}
      const response=await fetch('/api/project-assistant',{method:'POST',headers,body});
      const data=await response.json();if(!response.ok||!data.reply)throw Error(data.error||'Unable to get a reply. Please retry.');return data.reply
    }
    async function say(text){
      text=text.trim();if(!text&&attachments.length)text='I have attached files for the development team.';if(!text||busy||atLimit())return;stopVoice();closeFiles();
      if(messages.reduce((n,m)=>n+m.text.length,0)+text.length>25000){status.textContent='Your project brief has been saved. Please contact our team to continue.';return}
      status.textContent='';input.value='';busy=true;pending=text;persist();messages.push({role:'user',text});const outgoing=bubble('user',text);refresh();
      send.setAttribute('data-sending','');send.setAttribute('aria-label','Sending message');
      const animation=new Promise(resolve=>setTimeout(()=>{send.removeAttribute('data-sending');send.setAttribute('aria-label','Send message');resolve()},reduced()?0:2000));
      const typing=document.createElement('div');typing.className='typing';typing.setAttribute('aria-label','Assistant is typing');typing.innerHTML='<i></i><i></i><i></i>';thread.append(typing);scroll();
      try{const [reply]=await Promise.all([requestReply(),animation]);typing.remove();messages.push({role:'assistant',text:reply});pending='';attachments=[];renderFiles();persist();await reveal(reply)}
      catch(e){await animation;typing.remove();messages.pop();outgoing.remove();pending=text;persist();input.value=text;status.textContent=e.message||'Unable to reply. Please retry.'}
      finally{busy=false;refresh();if(atLimit())status.textContent='Your project brief has been saved for the team.';else if(panel.hasAttribute('data-open'))input.focus({preventScroll:true})}
    }
    for(const [title,detail,icon] of services){const button=document.createElement('button');button.type='button';button.innerHTML=lucide(icon);button.append(document.createTextNode(title));button.onclick=()=>say('I am interested in '+title+'.');$('.chips').append(button)}
    for(const message of messages)bubble(message.role,message.text);
    if(pending)input.value=pending;
    $('.new-chat').onclick=()=>{if(busy)return;if((messages.length||pending||attachments.length)&&!window.confirm('Start a new chat? This clears the conversation from this browser. Previously shared enquiries remain with the team.'))return;stopVoice();messages=[];pending='';attachments=[];renderFiles();chatId=newId();try{localStorage.removeItem(cacheKey)}catch{};thread.querySelectorAll('.message,.typing').forEach(n=>n.remove());input.value='';status.textContent='';refresh()};
    refresh();
    composer.onsubmit=e=>{e.preventDefault();say(input.value)};
    input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();say(input.value)}});

  }
}

if(!customElements.get('storentez-ai-services'))customElements.define('storentez-ai-services',StorentezAIServices);
if(!customElements.get('storentez-project-assistant'))customElements.define('storentez-project-assistant',StorentezProjectAssistant);
if(!document.querySelector('storentez-project-assistant'))document.body.append(document.createElement('storentez-project-assistant'));
