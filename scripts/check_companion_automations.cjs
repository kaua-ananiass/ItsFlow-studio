const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=path.resolve(__dirname,'../tauri_gerador/web'),out=path.resolve(__dirname,'../output/desktop-assistant');await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:420,height:740}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://companion.test/**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1)||'desktop-assistant.html',file=path.resolve(root,name);
   if(!file.startsWith(root+path.sep))return route.fulfill({status:403});
   await route.fulfill({body:await fs.readFile(file),contentType:({'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream'});
  });
  await page.addInitScript(()=>{
   const listeners={};window.calls=[];
   window.snapshot={open:false,busy:false,status:'Pronto',events:[{id:'draft',kind:'manual_text',label:'Texto em rascunho',description:'Preservar',value:'Cliente',builder_stage:0}],pending:'draft',messages:[],automation:{id:'original',name:'Original'}};
   window.publish=next=>{window.snapshot={...window.snapshot,...next};for(const f of listeners['desktop-assistant-state']||[])f({payload:structuredClone(window.snapshot)});};
   window.items=[{id:'a',nome:'Emissão de guias FGTS',categoria:'Chrome + Desktop',descricao:'Acesse o portal, preencha os dados e salve as guias.',command_count:5,sequence_count:2,section_count:2,vezes_executada:8,atualizado_em:'2026-12-03T09:00:00',ultima_execucao:'2026-12-02T12:00:00',active:true},{id:'empty',nome:'Nova rotina vazia',categoria:'Desktop',command_count:0,section_count:1,sequence_count:1,vezes_executada:0}];
   window.__TAURI__={event:{listen:async(name,fn)=>{(listeners[name]||=[]).push(fn);return()=>{};}},core:{invoke:async(name,args)=>{
    const request=args?.request||{};window.calls.push({name,request});
    if(name==='get_test_execution_state')return {running:false};
    if(request.op==='status')return structuredClone(window.snapshot);
    if(request.op==='open'){window.publish({open:true});return {};}
    if(request.op==='collapse'){window.publish({open:false});return {};}
    if(request.op==='automation_catalog')return {items:window.items,active_id:'a'};
    if(request.op==='automation_preview')return {automation:window.items.find(i=>i.id===request.id),revision:'preview-r1',sections:request.id==='empty'?[{id:'empty',name:'Vazia',page:'1',engine:'desktop',blocks:[]}]:[
     {id:'portal',name:'Portal FGTS',engine:'chrome',page:'1',blocks:[{order:1,title:'Meu perfil',type:'clicar_imagem'},{order:2,title:'Procurador',type:'clicar_imagem'},{order:3,title:'Informe o CNPJ',type:'clicar_imagem'}],insertion:{edges:[{source:1,target:2,label:'Encontrado'},{source:2,target:3,label:'Encontrado'},{source:3,target:4,label:'Continuar'}]}},
     {id:'desktop',name:'Salvar arquivos',engine:'desktop',page:'1',blocks:[{order:4,title:'Pesquisar',type:'clicar_imagem'},{order:5,title:'Abrir pasta',type:'tecla'}],insertion:{edges:[{source:4,target:5,label:'Encontrado'},{source:5,target:1,label:'Retornar'}]}}]};
    if(request.op==='automation_run')return new Promise((resolve,reject)=>{window.finishLaunch=ok=>{if(ok){window.publish({open:false});resolve({accepted:true});}else reject(Error('O mapa mudou. Atualize a prévia.'));};});
    return {};
   }}};
  });
  await page.goto('https://companion.test/desktop-assistant.html');
  await page.getByRole('button',{name:'Executar automação pelo notch'}).click();
  await page.getByRole('button',{name:'Automações',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Automações',exact:true}).getAttribute('aria-pressed'),'true');
  await page.locator('.companion-automation-card').first().waitFor();assert.equal(await page.locator('.companion-automation-card').count(),2);
  assert.equal(await page.getByRole('button',{name:'Executar Nova rotina vazia',exact:true}).isDisabled(),true);
  assert.equal(await page.locator('.companion-composer').count(),0);
  const front=page.locator('[data-automation-id=a] .automation-library-card-front');
  assert.ok(await front.evaluate(el=>el.scrollHeight<=el.clientHeight+2),JSON.stringify(await front.evaluate(el=>({scroll:el.scrollHeight,height:el.clientHeight}))));
  await page.screenshot({path:path.join(out,'notch-automations-front.png'),omitBackground:true});
  await page.getByRole('textbox',{name:'Buscar automação no assistente'}).fill('guias');assert.equal(await page.locator('.companion-automation-card').count(),1);
  await page.getByRole('button',{name:'Ver mapa de Emissão de guias FGTS',exact:true}).click();
  await page.locator('.companion-automation-card.is-flipped').waitFor();await page.getByRole('img',{name:'Mapa simplificado das seções e blocos'}).waitFor();
  const back=page.locator('[data-automation-id=a] .automation-library-card-back');
  assert.ok(await back.evaluate(el=>el.scrollHeight<=el.clientHeight+2),JSON.stringify(await back.evaluate(el=>({scroll:el.scrollHeight,height:el.clientHeight}))));
  assert.equal(await page.locator('.automation-preview-section').count(),2);assert.equal(await page.locator('.automation-preview-node').count(),5);
  assert.equal(await page.evaluate(()=>window.calls.some(c=>c.request.op==='automation_run')),false);
  const svg=page.getByRole('img',{name:'Mapa simplificado das seções e blocos'});await svg.scrollIntoViewIfNeeded();
  const bounds=await svg.boundingBox(),before=await svg.locator(':scope>g').getAttribute('transform');
  await page.mouse.move(bounds.x+20,bounds.y+bounds.height-20);await page.mouse.down();await page.mouse.move(bounds.x+48,bounds.y+bounds.height-65,{steps:5});await page.mouse.up();
  assert.notEqual(await svg.locator(':scope>g').getAttribute('transform'),before);
  await page.getByRole('button',{name:'Centralizar mapa da automação'}).click();
  await page.waitForTimeout(650);await page.screenshot({path:path.join(out,'notch-automations-back.png'),omitBackground:true});
  assert.equal(await page.evaluate(()=>snapshot.events[0].value),'Cliente');
  await page.getByRole('button',{name:'Executar Emissão de guias FGTS pelo mapa',exact:true}).click();
  await page.waitForFunction(()=>!!window.finishLaunch);assert.equal(await page.getByRole('button',{name:'Executar Emissão de guias FGTS pelo mapa',exact:true}).isDisabled(),true);
  const sent=await page.evaluate(()=>calls.filter(c=>c.request.op==='automation_run'));assert.equal(sent.length,1);assert.equal(sent[0].request.revision,'preview-r1');
  await page.evaluate(()=>finishLaunch(false));await page.getByRole('alert').filter({hasText:'O mapa mudou'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Executar Emissão de guias FGTS pelo mapa',exact:true}).isEnabled(),true);
  await page.getByRole('button',{name:'Executar Emissão de guias FGTS pelo mapa',exact:true}).click();
  await page.waitForFunction(()=>calls.filter(c=>c.request.op==='automation_run').length===2);await page.evaluate(()=>finishLaunch(true));
  await page.waitForFunction(()=>snapshot.open===false);assert.equal(await page.evaluate(()=>snapshot.events[0].value),'Cliente');
  await page.getByRole('button',{name:'Executar automação pelo notch'}).click();await page.locator('.companion-automation-card').first().waitFor();
  await page.getByRole('button',{name:'Construir',exact:true}).click();await page.locator('.companion-native-builder').waitFor();
  assert.equal(await page.evaluate(()=>snapshot.pending),'draft');
  assert.deepEqual(errors,[]);console.log('PASS assistant launcher cards, flip map, pan/zoom, search, guarded execution and draft preservation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
