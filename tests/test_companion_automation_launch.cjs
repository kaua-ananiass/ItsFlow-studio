const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../tauri_gerador/web/main.js'),'utf8');
const fn=name=>source.match(new RegExp(`^async function ${name}\\(.*?^}`,'ms'))[0];
function fixture({revision='current',previewRevision='current',run=true,running=false,saveError=false}={}){
 const calls=[],state={testLaunchPending:false,insertPanel:{},library:{},assist:{},roadmap:{}};
 const context=vm.createContext({Error,Number,String,state,messageBar:{textContent:'Falha simulada'},isTestExecutionActive:()=>running,
  persistCommandMapDraftsForExecution:async()=>{calls.push('persist');if(saveError)throw Error('Bloco inválido');},
  executionMonitors:{validate:async()=>calls.push('monitors')},
  invoke:async(name,args)=>{calls.push([name,args]);if(name==='list_saved_automations')return {items:[{id:'a',command_count:3}]};if(name==='open_saved_automation')return {events:[]};if(args?.request?.op==='automation_preview')return {revision:previewRevision};return {};},
  applyPersistedRoadmap:r=>calls.push('apply'),refreshAutomationLibrary:async()=>{},refreshWorkbookMeta:async()=>{},refreshTestLoopData:async()=>{},setWorkspaceTab:t=>calls.push(['tab',t]),startAutoExecution:async assisted=>{calls.push(['launch',assisted]);return run;}
 });
 vm.runInContext('let companionExecutionPending=false;\n'+fn('runCompanionAutomation'),context);
 return {calls,context,request:{id:'a',request_id:'token',revision}};
}
test('notch execution persists current drafts before opening, then uses assisted execution',async()=>{
 const {calls,context,request}=fixture();assert.equal(await context.runCompanionAutomation(request),true);
 assert.equal(calls[0],'persist');assert.equal(calls[1],'monitors');
 const opened=calls.findIndex(c=>Array.isArray(c)&&c[0]==='open_saved_automation'),launch=calls.findIndex(c=>Array.isArray(c)&&c[0]==='launch');
 assert.ok(opened>0&&launch>opened);assert.equal(calls[launch][1],true);
 assert.ok(calls.some(c=>c[1]?.request?.collapse===true));
});
test('running automation, failed draft save and stale preview cannot launch another process',async()=>{
 for(const options of [{running:true},{saveError:true},{previewRevision:'changed'}]){
  const {calls,context,request}=fixture(options);await assert.rejects(context.runCompanionAutomation(request));
  assert.equal(calls.some(c=>Array.isArray(c)&&c[0]==='launch'),false);
  assert.equal(calls.some(c=>Array.isArray(c)&&c[0]==='open_saved_automation'),false);
 }
});
test('launch failures propagate to the notch and clear the duplicate-start guard',async()=>{
 const {context,request}=fixture({run:false});await assert.rejects(context.runCompanionAutomation(request),/Falha simulada/);
 await assert.rejects(context.runCompanionAutomation(request),/Falha simulada/);
});
test('loop selection returns the real launch outcome',async()=>{
 for(const loop of [false,true]){
  const calls=[],context=vm.createContext({hasSpreadsheetLoopBlock:()=>loop,startLoopTestExecution:async a=>{calls.push(['loop',a]);return true;},startQuickTestExecution:async a=>{calls.push(['quick',a]);return true;}});
  vm.runInContext(fn('startAutoExecution'),context);assert.equal(await context.startAutoExecution(true),true);assert.deepEqual(calls,[[loop?'loop':'quick',true]]);
 }
});
