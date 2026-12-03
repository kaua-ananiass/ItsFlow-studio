const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

test('execution notch reuses Sync orb, updates status and replays after returning from Chrome',async()=>{
 const root=path.resolve(__dirname,'../tauri_gerador/web');
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
  const ext=path.extname(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[ext]||'application/octet-stream');
  res.end(fs.readFileSync(file));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:320,height:82}});const errors=[];
  await page.addInitScript(()=>{window.__itsflowExecutionStart=41;});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/execution-notch.html`);
  await page.waitForFunction(()=>document.querySelector('small')?.textContent.includes('Entrando'));
  assert.equal(await page.locator('canvas').count(),1);
  assert.equal(await page.locator('.execution-notch').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await page.waitForFunction(()=>document.querySelector('small')?.textContent==='Executando no Desktop');
  await page.evaluate(()=>window.startExecutionNotch(41));
  assert.equal(await page.locator('small').textContent(),'Executando no Desktop');
  await page.evaluate(()=>{document.body.classList.add('execution-leave');window.__itsflowExecutionStart=42;window.startExecutionNotch(42);});
  await page.waitForFunction(()=>!document.body.classList.contains('execution-leave')&&document.querySelector('small')?.textContent.includes('Entrando'));
  await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=180;canvas.height=45;const ctx=canvas.getContext('2d');ctx.fillStyle='#102c39';ctx.fillRect(0,0,180,45);ctx.fillStyle='#b7e9dc';ctx.font='18px sans-serif';ctx.fillText('Pesquisar',16,29);window.__preview=canvas.toDataURL();window.updateExecutionNotch({phase:'searching',engine:'chrome',order:3,title:'Pesquisar',recognition:true,preview_src:window.__preview});});
  await page.locator('.execution-notch[data-engine=chrome][data-phase=searching]').waitFor();
  assert.match(await page.locator('small').textContent(),/Tentando reconhecer/);assert.match(await page.locator('em').textContent(),/Chrome.*03/);
  await page.waitForFunction(()=>document.querySelector('.execution-notch-preview img')?.naturalWidth===180);
  const preview=await page.locator('.execution-notch-preview').boundingBox();assert.ok(preview.width<=46&&preview.height<=42);
  fs.mkdirSync(path.join(root,'../../output/execution-notch'),{recursive:true});
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('small')).opacity)>.99);
  await page.screenshot({path:path.join(root,'../../output/execution-notch/preview-search.png'),omitBackground:true});
  await page.evaluate(()=>window.updateExecutionNotch({phase:'found',engine:'chrome',order:3,title:'Pesquisar',recognition:true,preview_src:window.__preview}));
  await page.locator('.execution-notch[data-phase=found]').waitFor();
  assert.equal(await page.locator('small').textContent(),'Bloco encontrado');
  assert.equal((await page.locator('.execution-notch').evaluate(el=>getComputedStyle(el).getPropertyValue('--notch-color'))).trim(),'#68e8a6');
  await page.evaluate(()=>window.updateExecutionNotch({phase:'validation',engine:'desktop',order:4,title:'Conferir aviso',recognition:true,validation:true}));
  assert.equal(await page.locator('.execution-notch').getAttribute('data-phase'),'found');
  await page.locator('.execution-notch[data-phase=validation]').waitFor();
  assert.equal(await page.locator('.execution-notch-preview').count(),0);
  assert.equal((await page.locator('.execution-notch').evaluate(el=>getComputedStyle(el).getPropertyValue('--notch-color'))).trim(),'#f6cf6b');
  await page.evaluate(()=>window.updateExecutionNotch({phase:'not_found',engine:'desktop',order:4,title:'Conferir aviso',recognition:true}));
  await page.locator('.execution-notch[data-phase=not_found]').waitFor();
  assert.equal((await page.locator('.execution-notch').evaluate(el=>getComputedStyle(el).getPropertyValue('--notch-color'))).trim(),'#fb818d');
  fs.mkdirSync(path.join(root,'../../output/execution-notch'),{recursive:true});
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('small')).opacity)>.99);
  await page.screenshot({path:path.join(root,'../../output/execution-notch/not-found.png'),omitBackground:true});
  await page.evaluate(()=>window.updateExecutionNotch({phase:'done',engine:'chrome'}));
  await page.locator('.execution-notch[data-phase=done]').waitFor();
  assert.equal(await page.locator('small').textContent(),'Automação concluída');
  await page.reload();
  await page.evaluate(()=>{window.__itsflowExecutionState={phase:'validation',engine:'chrome',order:8,title:'Validar nota'};window.__itsflowExecutionStart=43;window.startExecutionNotch(43);});
  await page.locator('.execution-notch[data-phase=validation][data-engine=chrome]').waitFor();
  assert.equal(await page.locator('canvas').count(),1);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
