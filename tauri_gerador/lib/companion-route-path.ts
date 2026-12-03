export type Point={x:number;y:number};
export type Obstacle={x:number;y:number;width:number;height:number};

/** Route on the empty corridors around cards, including reverse and self links. */
export function routePoints(start:Point,end:Point,cards:Obstacle[]):Point[]{
 const margin=14,stub=26;
 const boxes=cards.map(r=>({left:r.x-margin,right:r.x+r.width+margin,top:r.y-margin,bottom:r.y+r.height+margin}));
 const a={x:start.x+stub,y:start.y},b={x:end.x-stub,y:end.y};
 const xs=[...new Set([a.x,b.x,...boxes.flatMap(r=>[r.left,r.right])])].sort((a,b)=>a-b);
 const ys=[...new Set([a.y,b.y,...boxes.flatMap(r=>[r.top,r.bottom])])].sort((a,b)=>a-b);
 xs.unshift(xs[0]-32);xs.push(xs.at(-1)!+32);ys.unshift(ys[0]-32);ys.push(ys.at(-1)!+32);
 const nx=xs.length,origin=ys.indexOf(a.y)*nx+xs.indexOf(a.x),goal=ys.indexOf(b.y)*nx+xs.indexOf(b.x);
 const point=(id:number):Point=>({x:xs[id%nx],y:ys[Math.floor(id/nx)]});
 const clear=(p:Point,q:Point)=>!boxes.some(r=>p.x===q.x?p.x>r.left&&p.x<r.right&&Math.max(p.y,q.y)>r.top&&Math.min(p.y,q.y)<r.bottom:p.y>r.top&&p.y<r.bottom&&Math.max(p.x,q.x)>r.left&&Math.min(p.x,q.x)<r.right);
 const costs=new Map<number,number>(),previous=new Map<number,number>(),open:{key:number;score:number}[]=[];
 function push(item:{key:number;score:number}){open.push(item);let i=open.length-1;while(i>0){const parent=(i-1)>>1;if(open[parent].score<=item.score)break;open[i]=open[parent];i=parent;}open[i]=item;}
 function pop(){const first=open[0],last=open.pop()!;if(open.length){let i=0;while(i*2+1<open.length){let child=i*2+1;if(child+1<open.length&&open[child+1].score<open[child].score)child++;if(open[child].score>=last.score)break;open[i]=open[child];i=child;}open[i]=last;}return first;}
 // Direction is part of state so the shortest route also minimizes bends.
 const initial=origin*3;costs.set(initial,0);push({key:initial,score:0});let finish:number|undefined;
 while(open.length){
  const {key}=pop(),id=Math.floor(key/3),direction=key%3,p=point(id),cost=costs.get(key)!;
  if(id===goal){finish=key;break;}
  const x=id%nx,y=Math.floor(id/nx),neighbors=[...(x?[id-1]:[]),...(x<nx-1?[id+1]:[]),...(y?[id-nx]:[]),...(y<ys.length-1?[id+nx]:[])];
  for(const next of neighbors){const q=point(next);if(!clear(p,q))continue;const dir=p.y===q.y?1:2,k=next*3+dir;
   const value=cost+Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+(direction&&direction!==dir?18:0);
   if(value>=(costs.get(k)??Infinity))continue;costs.set(k,value);previous.set(k,key);push({key:k,score:value+Math.abs(q.x-b.x)+Math.abs(q.y-b.y)});
  }
 }
 if(finish===undefined)return [];
 const path:Point[]=[];for(let key:number|undefined=finish;key!==undefined;key=previous.get(key))path.unshift(point(Math.floor(key/3)));
 const points=[start,...path,end];
 return points.filter((p,i)=>!i||i===points.length-1||!((points[i-1].x===p.x&&p.x===points[i+1].x)||(points[i-1].y===p.y&&p.y===points[i+1].y)));
}

export function roundedRoute(points:Point[]):string{
 if(!points.length)return '';
 let d=`M${points[0].x},${points[0].y}`;
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],p=points[i],b=points[i+1],before=Math.hypot(p.x-a.x,p.y-a.y),after=Math.hypot(b.x-p.x,b.y-p.y),r=Math.min(7,before/2,after/2);
  if(!before||!after)continue;
  const x=p.x+(a.x-p.x)*r/before,y=p.y+(a.y-p.y)*r/before,xx=p.x+(b.x-p.x)*r/after,yy=p.y+(b.y-p.y)*r/after;
  d+=` L${x},${y} Q${p.x},${p.y} ${xx},${yy}`;
 }
 return d+` L${points.at(-1)!.x},${points.at(-1)!.y}`;
}

export const cardRoute=(a:Point,b:Point,cards:Obstacle[])=>roundedRoute(routePoints(a,b,cards));
