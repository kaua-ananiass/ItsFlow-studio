const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

test('Chrome monitor mapping handles second screens with a different DPI and negative origins',async()=>{
 const {resolveExecutionDisplay}=await import(pathToFileURL(path.resolve(__dirname,'../flowdetect_chrome/execution-monitor.js')));
 const screens=[{id:'primary',isPrimary:true,bounds:{left:0,top:0,width:1920,height:1080}},{id:'left',isPrimary:false,bounds:{left:-1536,top:0,width:1536,height:864}}];
 assert.equal(resolveExecutionDisplay({primary:false,left:-1920,top:0,width:1920,height:1080,logical_width:1536,logical_height:864},screens).id,'left');
 assert.equal(resolveExecutionDisplay({primary:true},screens).id,'primary');
 assert.throws(()=>resolveExecutionDisplay({primary:false,logical_width:1280,logical_height:720,display_count:3,layout_rank:2},[screens[0],{...screens[1],id:'a'},{...screens[1],id:'b'}]),/configuração de telas mudou/);
});
