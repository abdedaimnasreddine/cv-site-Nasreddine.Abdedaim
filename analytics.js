(() => {
  'use strict';
  const {url,key} = window.portfolioConfig || {};
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !key?.startsWith('sb_publishable_')
      || location.origin !== 'https://abdedaimnasreddine.github.io') return;
  const store = 'na-mesure-v1';
  const policy = document.querySelector('#privacy');
  const box = document.querySelector('#consent');
  const manage = document.querySelector('#manage');
  const forced = navigator.globalPrivacyControl || navigator.doNotTrack === '1';
  let record, activeSince, elapsed = 0, pulse;
  const actions = ['cv','linkedin','email','phone','copied','maintenance','atlas','odoo'];
  function source() {
    const tag = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    if (['linkedin','email','qr'].includes(tag)) return tag;
    if (!document.referrer) return tag ? 'other' : 'direct';
    const host = new URL(document.referrer).hostname;
    if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return 'linkedin';
    if (/(^|\.)(google\.\w+|bing\.com|duckduckgo\.com)$/.test(host)) return 'search';
    return host === location.hostname ? 'direct' : 'other';
  }
  function saved() {
    try {
      const value = JSON.parse(localStorage.getItem(store));
      if (value && value.until > Date.now()) return value;
      localStorage.removeItem(store);
    } catch {}
    return null;
  }
  function send() {
    if (!record) return;
    if (Date.now() >= record.until) { stop(); box.hidden = false; return; }
    const now = performance.now();
    if (activeSince != null) { elapsed += now-activeSince; activeSince = now; }
    const seconds = Math.min(3600,Math.floor(elapsed/1000));
    if (seconds === 3600) clearInterval(pulse);
    fetch(url+'/rest/v1/rpc/portfolio_collect',{
      method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json',apikey:key},
      body:JSON.stringify({...record.params,elapsed:seconds})
    }).catch(()=>{});
  }
  function start(choice) {
    if (forced || record || !choice?.ok) return;
    const width = window.innerWidth;
    record = {until:choice.until,params:{
      browser_id:choice.id,visit_id:crypto.randomUUID(),channel:source(),
      device_type:width<680?'mobile':width<1024?'tablet':'desktop',counts:actions.map(()=>0)
    }};
    elapsed=0;
    activeSince=document.hidden?null:performance.now();
    send();
    pulse=setInterval(()=>{ if(!document.hidden) send(); },30000);
  }
  function stop() {
    clearInterval(pulse);
    record=null;
    activeSince=null;
    elapsed=0;
  }
  function decide(ok) {
    const choice = {ok,until:Date.now()+30*86400000};
    if(ok) choice.id=saved()?.id || crypto.randomUUID();
    try { localStorage.setItem(store,JSON.stringify(choice)); } catch {}
    if(ok) start(choice); else stop();
    box.hidden=true;
    if(policy.open) policy.close();
  }
  document.addEventListener('click', event=>{
    if (!record) return;
    const el=event.target.closest('button,a');
    if (!el) return;
    let action=el.dataset.open;
    if (el.hasAttribute('download')) action='cv';
    else if(el.id==='copy') action='copied';
    else if (el.protocol==='mailto:') action='email';
    else if (el.protocol==='tel:') action='phone';
    else if (el.hostname==='www.linkedin.com') action='linkedin';
    const i=actions.indexOf(action);
    if(i<0) return;
    const counts=record.params.counts;
    counts[i]=Math.min(100,counts[i]+1);
    send();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(!record) return;
    if(document.hidden) {send(); activeSince=null;}
    else activeSince=performance.now();
  });
  window.addEventListener('pagehide',()=>{ if(record && activeSince!=null) send(); activeSince=null; });
  window.addEventListener('storage',e=>{
    if(e.key===store || e.key===null) {
      const choice=saved();
      if(!choice?.ok || choice.id!==record?.params.browser_id) stop();
    }
  });
  manage.hidden=false;
  manage.onclick=document.querySelector('#more').onclick=()=>{
    policy.querySelector('[role=status]').textContent=forced?'Signal de confidentialité détecté. Mesure désactivée.':
      record?'Mesure activée sur ce navigateur.':'Mesure désactivée sur ce navigateur.';
    policy.showModal();
  };
  document.querySelectorAll('[data-choice]').forEach(b=>{
    b.disabled=forced && b.dataset.choice==='yes';
    b.onclick=()=>decide(b.dataset.choice==='yes');
  });
  const choice=saved();
  if(forced) {try {localStorage.removeItem(store);} catch {}}
  else if(choice) start(choice);
  else box.hidden=false;
})();
