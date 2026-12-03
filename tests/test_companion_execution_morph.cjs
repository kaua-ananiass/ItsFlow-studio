const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
test('assistant morphs into execution in the same page, ignores late recorder panels, restores draft',async()=>{
 const root=path.resolve(__dirname,'../tauri_gerador/web');
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:420,height:740}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const listeners={};window.snapshot={open:false,busy:false,status:'Pronto',events:[{id:'draft',kind:'manual_text',description:'Preservar',value:'Cliente',builder_stage:0}],pending:'draft',messages:[]};
   window.publish=next=>{window.snapshot={...window.snapshot,...next};for(const f of listeners['desktop-assistant-state']||[])f({payload:structuredClone(window.snapshot)});};
   window.__TAURI__={event:{listen:async(name,fn)=>{(listeners[name]||=[]).push(fn);return()=>{};}},core:{invoke:async(name,args)=>{if(args?.request?.op==='status')return structuredClone(window.snapshot);return {};}}};
   window.beginExecution=(generation,state)=>{window.__itsflowExecutionState=state;window.__itsflowExecutionStart=generation;window.__itsflowCompanionExecution=true;window.setCompanionExecution?.(true);window.startExecutionNotch?.(generation);window.updateExecutionNotch?.(state);};
   window.endExecution=()=>{window.__itsflowCompanionExecution=false;delete window.__itsflowExecutionState;delete window.__itsflowExecutionStart;window.setCompanionExecution(false);};
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/desktop-assistant.html`);
  await page.locator('.companion-notch').waitFor();
  for(let run=1;run<=2;run++){
   await page.evaluate(run=>window.beginExecution(run,{phase:'starting',engine:'pending'}),run);
   await page.locator('.execution-notch[data-phase=starting]').waitFor();
   assert.equal(await page.locator('.companion-notch').count(),0);
   assert.equal(await page.locator('canvas').count(),1);
   // Recorder updates can arrive after the Studio launch acknowledgement.
   await page.evaluate(()=>window.publish({open:true,busy:false}));
   assert.equal(await page.locator('.companion-panel').count(),0);
   await page.evaluate(()=>{window.__itsflowExecutionState={phase:'searching',engine:'desktop',order:7,title:'Downloads'};window.updateExecutionNotch(window.__itsflowExecutionState);});
   await page.locator('.execution-notch[data-phase=searching]').waitFor();
   const box=await page.locator('.execution-notch').boundingBox();assert.ok(Math.abs(box.x+box.width/2-210)<2);
   assert.equal(await page.locator('.execution-notch').count(),1);
   await page.evaluate(()=>window.updateExecutionNotch({phase:'done',engine:'chrome'}));
   await page.locator('.execution-notch[data-phase=done]').waitFor();
   await page.evaluate(()=>window.endExecution());
   await page.locator('.companion-notch-stage[data-expanded=false]').waitFor();
   assert.equal(await page.locator('.execution-notch').count(),0);
   assert.equal(await page.locator('canvas').count(),1);
   assert.equal(await page.evaluate(()=>window.snapshot.events[0].value),'Cliente');
  }
  assert.equal(browser.contexts().flatMap(c=>c.pages()).length,1);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
