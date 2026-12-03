const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
test('assisted execution keeps monitor choice with the live tab removed',async()=>{
 const root=path.resolve(__dirname,'../tauri_gerador/web'),index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.doesNotMatch(index,/id="live(?:TabButton|Panel|Display)"/);assert.doesNotMatch(index,/execution-live.css/);
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 const server=http.createServer((req,res)=>{
  if(req.url==='/execution-monitors.js'){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(path.join(root,'execution-monitors.js')));return;}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<select data-execution-monitor aria-label="Tela de execução"></select><button id="assistRefreshScreens">Atualizar</button><script type="module">import {createExecutionMonitors} from './execution-monitors.js';window.running=false;window.screens=[{id:'a',name:'Tela 1',primary:true},{id:'b',name:'Tela 2',primary:false}];window.errors=[];window.control=createExecutionMonitors({invoke:async()=>screens,isRunning:()=>running,onError:e=>errors.push(String(e))});await control.init();window.ready=true;</script>`);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>window.ready);
  const select=page.getByRole('combobox',{name:'Tela de execução'});assert.equal(await select.locator('option').count(),3);
  await select.selectOption('b');assert.equal(await page.evaluate(()=>control.monitorContext().id),'b');
  await page.reload();await page.waitForFunction(()=>window.ready);assert.equal(await select.inputValue(),'b');
  await page.evaluate(()=>{running=true;control.publish();});assert.equal(await select.isDisabled(),true);
  await page.evaluate(()=>{running=false;screens=[{id:'a',name:'Tela 1',primary:true}];control.publish();});await page.getByRole('button',{name:'Atualizar'}).click();
  await page.waitForFunction(()=>errors.length===1);assert.equal(await select.inputValue(),'b');
  assert.equal(await page.evaluate(async()=>{try{await control.validate();return false;}catch{return true;}}),true);
  await select.selectOption('a');assert.equal(await page.evaluate(()=>control.monitorContext().id),'a');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
