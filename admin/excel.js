// Classeur Open XML sans macro ni formule. Les identifiants restent en base.
window.downloadMetrics = function({rows,totals},report,demo,names) {
  const fields={visits:'Visites',visitors:'Navigateurs distincts',cv:'Clics CV',converted:'Visites avec clic CV',seconds:'Temps visible (s)',maintenance:'Maintenance',atlas:'Maison Atlas',odoo:'Odoo',linkedin:'LinkedIn',email:'E-mail',phone:'Téléphone',copied:'Copie e-mail'};
  const status=demo?'Démonstration fictive':'Visites consenties';
  const sheets={
    Journal:[['Date ISO',...Object.values(fields),'Jeu de données'],...rows.map(row=>[row.day,...Object.keys(fields).map(k=>row[k]),status])],
    Synthèse:[['Indicateur','Valeur'],['Jeu de données',status],['Début',rows[0].day],['Fin',report.today],...Object.entries(fields).map(([k,v])=>[v,totals[k]])],
  };
  const regions=new Intl.DisplayNames(['fr'],{type:'region'});
  for(const [name,key] of [['Provenance','source'],['Appareils','device'],['Pays','country']]) {
    sheets[name]=[[name,'Visites','Jeu de données'],...Object.entries(report[key]).map(([k,v])=>[key==='country'?(k==='ZZ'?'Indisponible':regions.of(k)):names[k],v,status])];
  }
  const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pack='http://schemas.openxmlformats.org/package/2006';
  const parts={};
  const save=(path,content)=>{parts[path]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8"?>'+content);};
  let links='',tabs='',types='';
  Object.entries(sheets).forEach(([name,data],i)=>{
    const n=i+1,path='worksheets/sheet'+n+'.xml';
    links+='<Relationship Id="rId'+n+'" Type="'+rel+'/worksheet" Target="'+path+'"/>';
    tabs+='<sheet name="'+name+'" sheetId="'+n+'" r:id="rId'+n+'"/>';
    types+='<Override PartName="/xl/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    const body=data.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{
      const ref=String.fromCharCode(65+c)+(r+1);
      return '<c r="'+ref+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+xml(v)+'</t></is>')+'</c>';
    }).join('')+'</row>').join('');
    const end=String.fromCharCode(64+data[0].length)+data.length;
    save('xl/'+path,'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+data[0].length+'" width="26" customWidth="1"/></cols><sheetData>'+body+'</sheetData><autoFilter ref="A1:'+end+'"/></worksheet>');
  });
  save('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+tabs+'</sheets></workbook>');
  save('xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pack+'/relationships">'+links+'</Relationships>');
  save('_rels/.rels','<Relationships xmlns="'+pack+'/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  save('[Content_Types].xml','<Types xmlns="'+pack+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+types+'</Types>');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([fflate.zipSync(parts)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download=(demo?'DEMO-':'')+'audience-'+rows.length+'j-'+report.today+'.xlsx';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
