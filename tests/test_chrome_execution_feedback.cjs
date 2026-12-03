const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../flowdetect_chrome/service_worker.js'),'utf8');
const ctx=vm.createContext({});vm.runInContext(source.match(/^function pushExecutionFeedback\(.*?^}/ms)[0],ctx);
test('Chrome feedback preserves source order, engine, actual outcome and validation',()=>{
 const run={},step={source_order:23,title:'Conferir mensagem',type:'ocr_text',sync_validation:true,sync_image_ref:'imagens/aviso.png'};
 for(const phase of ['validation','found','not_found'])ctx.pushExecutionFeedback(run,step,phase);
 assert.deepEqual(Array.from(run.feedbackEvents,e=>e.phase),['validation','found','not_found']);
 for(const event of run.feedbackEvents){assert.equal(event.order,23);assert.equal(event.engine,'chrome');assert.equal(event.recognition,true);assert.equal(event.validation,true);}
 assert.deepEqual(Array.from(run.feedbackEvents,e=>e.serial),[1,2,3]);
 assert.equal(run.feedbackEvents.at(-1).image_ref,'imagens/aviso.png');
});
test('Chrome keeps a bounded ordered buffer so fast steps survive status polling',()=>{
 const run={};for(let i=0;i<100;i++)ctx.pushExecutionFeedback(run,{source_order:i,type:'focused_text'},'found');
 assert.equal(run.feedbackEvents.length,64);assert.equal(run.feedbackEvents[0].serial,37);assert.equal(run.feedbackEvents.at(-1).order,99);
 assert.equal(run.feedbackEvents.at(-1).recognition,false);
 assert.match(source,/feedbackEvents:run.feedbackEvents/);
});
