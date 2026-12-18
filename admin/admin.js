(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {url,key}=window.portfolioConfig || {};
  const active=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && key?.startsWith('sb_publishable_');
  const demo=new URLSearchParams(location.search).get('demo')==='1';
  const fmt=n=>n.toLocaleString('fr-FR');
  const percent=(n,d)=>d? (n/d).toLocaleString('fr-FR',{style:'percent',maximumFractionDigits:1}):'—';
  const duration=n=>Math.floor(n/60)+' min '+String(n%60).padStart(2,'0')+' s';
  const day=(iso,i)=>new Date(Date.parse(iso+'T12:00:00Z')+86400000*i).toISOString().slice(0,10);
  const label=(iso,short=false)=>new Date(iso+'T12:00:00Z').toLocaleDateString('fr-FR',{timeZone:'UTC',day:'numeric',month:short?'numeric':'short'});
  const colors=['#3273ef','#14b8a6','#8962e0','#f2ae46','#7086af','#e36b95'];
  const names={linkedin:'LinkedIn',direct:'Accès direct',qr:'QR code',email:'E-mail',search:'Recherche',other:'Autres',mobile:'Mobile',tablet:'Tablette',desktop:'Ordinateur',maintenance:'Maintenance prédictive',atlas:'Maison Atlas',odoo:'Achats et stocks sur Odoo',phone:'Téléphone',copied:'Copie de l’adresse'};
  const regions=new Intl.DisplayNames(['fr'],{type:'region'});
  const fields=['visits','visitors','cv','converted','seconds','maintenance','atlas','odoo','linkedin','email','phone','copied'];
  let days=30, token='', expiry, snapshot, model, seq=0;
  const node=(tag,txt,cls)=>{
    const el=document.createElement(tag);
    if(txt!==undefined)el.textContent=txt;
    if(cls)el.className=cls;
    return el;
  };
  function split(n,ratios) {
    const items=Object.entries(ratios);
    let total=n;
    return Object.fromEntries(items.map(([k,f],i)=>{
      const count=i===items.length-1 ? total : Math.floor(n*f);
      total-=count;
      return [k,count];
    }));
  }
  function example() {
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca'}).format(new Date());
    const rows=Array.from({length:days},(_,i)=>{
      const j=90-days+i;
      const visits=Math.round(8+j*.35+9*Math.sin(j*1.8)+6*Math.cos(j*.4)+(j%11===7?24:0));
      const count=f=>Math.max(0,Math.floor(visits*f));
      const cv=count(.09+(j%7)*.018);
      return {day:day(today,i+1-days),visits,visitors:count(.85),cv,converted:Math.max(0,cv-(j%4===0?1:0)),
        seconds:visits*(68+j%56),maintenance:count(.39),atlas:count(.32),odoo:count(.21),
        linkedin:count(.11),email:count(.071),phone:count(.04),copied:count(.03)};
    });
    const total=rows.reduce((n,r)=>n+r.visits,0);
    return {today,days:rows,visitors:Math.floor(total*.73),
      source:split(total,{linkedin:.48,direct:.23,qr:.15,email:.09,other:.05}),
      device:split(total,{desktop:.56,mobile:.39,tablet:.05}),
      country:split(total,{MA:.76,FR:.16,BE:.05,ZZ:.03})};
  }
  function prepare(data) {
    const rows=Array.from({length:days},(_,i)=>{
      const date=day(data.today,i-days+1);
      return data.days.find(r=>r.day===date)||{day:date,...Object.fromEntries(fields.map(k=>[k,0]))};
    });
    const totals=Object.fromEntries(fields.map(k=>[k,rows.reduce((sum,row)=>sum+row[k],0)]));
    totals.visitors=data.visitors;
    return {rows,totals};
  }
  function chart(rows) {
    const w=Math.max(240,$('chart').clientWidth),h=220,left=31,top=10,bottom=h-28,span=w-left-14;
    const peak=rows.reduce((best,r)=>r.visits>best.visits?r:best);
    const max=Math.max(4,Math.ceil(peak.visits/4)*4);
    const x=i=>left+span*i/(days-1), y=v=>bottom-(bottom-top)*v/max;
    const points=rows.map((r,i)=>x(i)+','+y(r.visits)).join(' ');
    let svg='<svg role="img" aria-label="Visites par jour" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#387cff" stop-opacity=".25"/><stop offset="1" stop-color="#387cff" stop-opacity=".01"/></linearGradient></defs>';
    for(let i=0;i<=4;i++){
      const v=max*i/4;
      svg+='<path stroke="#dce5f4" stroke-width="1" stroke-dasharray="3 4" d="M'+left+' '+y(v)+'h'+span+'"/><text x="0" y="'+(y(v)+4)+'">'+v+'</text>';
    }
    const steps=w<400?3:6;
    for(let i=0;i<=steps;i++) {
      const k=Math.round(i*(days-1)/steps);
      svg+='<text text-anchor="middle" x="'+x(k)+'" y="'+(h-5)+'">'+label(rows[k].day,true)+'</text>';
    }
    svg+='<polygon fill="url(#area)" stroke="none" points="'+left+','+bottom+' '+points+' '+x(days-1)+','+bottom+'"/><polyline stroke="#3273ef" stroke-width="2.6" points="'+points+'"/>';
    rows.forEach((r,i)=>{
      if(days<=30)svg+='<circle cx="'+x(i)+'" cy="'+y(r.visits)+'" r="3" stroke="white" stroke-width="1.5" fill="#3273ef"/>';
      const width=span/(days-1);
      svg+='<rect data-point="'+i+'" x="'+(x(i)-width/2)+'" y="0" width="'+width+'" height="'+bottom+'" stroke="none" fill="transparent"/>';
    });
    $('chart').innerHTML=svg+'</svg>';
    const peakText=peak.visits?'Pic le '+label(peak.day)+' · '+fmt(peak.visits)+' visites':'Aucune visite enregistrée';
    $('peak').textContent=peakText;
    $('chart').onpointermove=e=>{
      const r=rows[e.target.dataset.point];
      if(r)$('peak').textContent=label(r.day)+' · '+fmt(r.visits)+' visites · '+r.cv+' clics CV';
    };
    $('chart').onpointerleave=()=>$('peak').textContent=peakText;
  }
  function list(id,values,type) {
    const items=Object.entries(values).sort((a,b)=>b[1]-a[1]), total=items.reduce((n,[,v])=>n+v,0);
    $(id).replaceChildren();
    if(!total) { $(id).append(node('p','Aucune donnée sur cette période.')); return; }
    let start=0;
    const arcs=[];
    items.forEach(([k,v],i)=>{
      const caption=id==='countries'?(k==='ZZ'?'Indisponible':regions.of(k)):names[k];
      const item=node('div',undefined,'item');
      const title=node('span',caption);
      const color=colors[i%colors.length];
      if(type==='donut'){
        const dot=node('i',undefined,'key');dot.style.background=color;title.prepend(dot);
        const end=start+100*v/total;
        arcs.push(color+' '+start+'% '+end+'%');start=end;
      }
      item.append(title,node('b',type==='donut'?percent(v,total):fmt(v))); $(id).append(item);
      if(type==='bars'){
        const track=node('div',undefined,'track'), bar=node('i');
        bar.style.width=100*v/total+'%';bar.style.background=color;track.append(bar);$(id).append(track);
      }
    });
    if(type==='donut')$('donut').style.background='conic-gradient('+arcs.join(',')+')';
  }
  function render(data) {
    model=prepare(data);
    const {rows,totals:t}=model;
    $('period').textContent=label(rows[0].day)+' – '+label(data.today)+' · Heure de Casablanca';
    $('report').hidden=false;
    $('kpis').replaceChildren();
    const contacts=t.email+t.phone+t.linkedin+t.copied;
    const cards=[
      ['Visites',fmt(t.visits),fmt(t.visitors)+' navigateurs distincts','M2 12Q12 -3 22 12Q12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
      ['Clics sur le CV',fmt(t.cv),t.visits?percent(t.converted,t.visits)+' des visites':'Aucune visite','M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'],
      ['Clics de contact',fmt(contacts),'Tous les canaux','M3 5h18v14H3z M3 6l9 7 9-7'],
      ['Temps moyen',t.visits?duration(Math.round(t.seconds/t.visits)):'—','Page visible par visite','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2']
    ];
    cards.forEach(([title,val,note,path],i)=>{
      const card=node('article',undefined,'card'),row=node('div',title,'row'),icon=node('span',undefined,'icon');
      icon.style.setProperty('--ink',colors[i]);icon.style.setProperty('--tint',colors[i]+'18');
      icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
      row.append(icon);card.append(row,node('b',val),node('p',note));$('kpis').append(card);
    });
    chart(rows);
    $('daily').textContent=fmt(Math.round(t.visits/days*10)/10)+' visites / jour';
    $('donut').style.background='#e6ebf5';
    const center=node('div');center.append(node('b',fmt(t.visits)),node('span','visites'));$('donut').replaceChildren(center);
    list('origins',data.source,'donut');
    list('projects',{maintenance:t.maintenance,atlas:t.atlas,odoo:t.odoo},'bars');
    list('contacts',{linkedin:t.linkedin,email:t.email,phone:t.phone,copied:t.copied});
    list('devices',data.device,'bars');
    list('countries',data.country,'bars');
    $('export').disabled=false;
  }
  window.addEventListener('resize',()=>{ if(model && !$('report').hidden)chart(model.rows); });
  async function request(path,body,access='') {
    const headers={apikey:key,'Content-Type':'application/json'};
    if(access)headers.Authorization='Bearer '+access;
    const response=await fetch(url+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(14000)});
    if(!response.ok)throw new Error(String(response.status));
    if(response.status!==204)return response.json();
  }
  function leave(message='') {
    ++seq;
    if(token)request('/auth/v1/logout?scope=local',{},token).catch(()=>{});
    token=''; snapshot=null;model=null;clearTimeout(expiry);
    $('dashboard').hidden=true;$('auth').hidden=false;$('exit').hidden=true;
    $('login').reset();$('error').textContent=message;
    ['kpis','chart','origins','donut','projects','contacts','devices','countries','period','peak','daily'].forEach(id=>$(id).replaceChildren());
  }
  async function refresh(){
    const version=++seq;
    $('state').textContent='Chargement…';$('report').hidden=true;$('export').disabled=true;
    try {
      const data=demo?example():await request('/rest/v1/rpc/portfolio_report',{period_days:days},token);
      if(seq!==version)return;
      $('auth').hidden=true;$('dashboard').hidden=false;$('exit').hidden=demo;
      $('sample').hidden=!demo;
      $('state').textContent='';
      snapshot=data;render(data);
    }catch(e) {
      if(seq===version)leave(e.message==='403'?'Compte non autorisé.':'Lecture impossible. Vérifiez la connexion et la configuration Supabase.');
    }
  }
  $('login').onsubmit=async e=>{
    e.preventDefault();
    if(!active || demo)return;
    const submit=e.target.querySelector('button');
    submit.disabled=true;$('error').textContent='';
    try {
      const data=await request('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('password').value});
      token=data.access_token;
      expiry=setTimeout(()=>leave('Session terminée. Reconnectez-vous.'),Math.min(1800,data.expires_in)*1000);
      await refresh();
    } catch { $('error').textContent='Connexion impossible. Vérifiez votre compte et réessayez.'; }
    finally { $('password').value='';submit.disabled=false; }
  };
  $('exit').onclick=()=>leave();
  window.addEventListener('pagehide',()=>{ if(!demo)leave(); });
  document.querySelectorAll('[data-days]').forEach(button=>button.onclick=()=>{
    document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',button===b));
    days=Number(button.dataset.days);refresh();
  });
  $('export').onclick=()=>{ if(model && snapshot) window.downloadMetrics(model,snapshot,demo,names); };
  if(demo)refresh();
  else if(active)$('login').hidden=false;
  else $('hint').textContent='La base Supabase n’est pas encore connectée. Vous pouvez explorer les indicateurs avec des données fictives.';
})();
