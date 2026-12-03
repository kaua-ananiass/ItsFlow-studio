const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const esbuild=require('../tauri_gerador/node_modules/esbuild');
const source=esbuild.buildSync({entryPoints:[path.join(__dirname,'../tauri_gerador/lib/companion-route-path.ts')],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
const context={module:{exports:{}},exports:{}};vm.runInNewContext(source,context);
const {routePoints,roundedRoute}=context.module.exports;
const origin={x:18,y:68,width:164,height:186};
const cards=[origin,...Array.from({length:12},(_,i)=>({x:278+i%2*258,y:60+Math.floor(i/2)*240,width:164,height:186}))];
const start=r=>({x:r.x+r.width,y:r.y+r.height/2}),end=r=>({x:r.x,y:r.y+r.height/2});
function assertClear(points,rects){
 assert.ok(points.length>=2,'Path must exist');
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];assert.ok(a.x===b.x||a.y===b.y,'Segments must follow corridors');
  for(const r of rects){const crosses=a.x===b.x?a.x>r.x&&a.x<r.x+r.width&&Math.max(a.y,b.y)>r.y&&Math.min(a.y,b.y)<r.y+r.height:a.y>r.y&&a.y<r.y+r.height&&Math.max(a.x,b.x)>r.x&&Math.min(a.x,b.x)<r.x+r.width;assert.equal(crosses,false,`Link crosses card ${JSON.stringify(r)}`);}
 }
}
test('forward, backward, row-wrap, cross-section and self links avoid every card',()=>{
 for(const [a,b] of [[1,2],[2,3],[5,1],[2,12],[12,1],[1,1],[0,12],[0,1],[1,11]]){
  const points=routePoints(start(cards[a]),end(cards[b]),cards);assertClear(points,cards);
  assert.equal(points[0].x,start(cards[a]).x);assert.equal(points.at(-1).y,end(cards[b]).y);
  assert.ok(roundedRoute(points).startsWith('M'));assert.ok(!roundedRoute(points).includes('NaN'));
 }
});
test('both recognition ports reach every block through free corridors',()=>{
 for(const y of [218,240])for(const card of cards.slice(1))assertClear(routePoints({x:182,y},end(card),cards),cards);
});
test('rounded corners stay inside the clearance left around cards',()=>{
 const points=routePoints(start(cards[12]),end(cards[1]),cards);
 const near=cards.map(r=>({...r,x:r.x-6,y:r.y-6,width:r.width+12,height:r.height+12}));
 // Exclude the two terminal stubs, whose endpoints belong to their cards.
 assertClear(points.slice(1,-1),near);
 assert.match(roundedRoute(points),/ Q/);
});
