import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react';
import {Maximize2,Minus,Plus,RefreshCw} from 'lucide-react';
import type {CompanionSection} from './companion-section-map';
import {cardRoute} from '../lib/companion-route-path';

export type RouteTarget={order:number;id:string};
export type RouteChoice={action:string;target?:RouteTarget};
type Outcome='success'|'failure';
type Point={x:number;y:number};
type Props={sections:CompanionSection[];title:string;image?:string;success:RouteChoice;failure:RouteChoice;disabled:boolean;loading:boolean;onChange:(outcome:Outcome,route:RouteChoice)=>void;onRefresh:()=>void};
const CARD_W=164,CARD_H=186,origin={x:18,y:68,width:CARD_W,height:CARD_H};
const port=(outcome:Outcome):Point=>({x:origin.x+CARD_W,y:outcome==='success'?218:240});
const curve=(a:Point,b:Point)=>`M${a.x},${a.y} C${a.x+Math.max(45,Math.abs(b.x-a.x)*.45)},${a.y} ${b.x-55},${b.y} ${b.x},${b.y}`;
const kindLabel=(type?:string)=>type?.includes('ocr')||type?.includes('imagem')?'RECONHECIMENTO':type==='texto_livre'?'TEXTO':type==='tecla'||type==='atalho'?'TECLA':type?.includes('planilha')?'PLANILHA':'BLOCO';
const lines=(text:string,size=22)=>{const words=text.split(/\s+/);let a='';while(words.length&&(a+' '+words[0]).trim().length<=size)a+=(a?' ':'')+words.shift();const b=words.join(' ');return [a||text.slice(0,size),b.length>size?b.slice(0,size-1)+'…':b];};

export function CompanionRouteMap({sections,title,image,success,failure,disabled,loading,onChange,onRefresh}:Props){
 const svg=useRef<SVGSVGElement>(null),drag=useRef<{id:number;mode:'pan'|'wire';x:number;y:number;pan:Point;outcome?:Outcome}|null>(null);
 const [view,setView]=useState({x:8,y:18,zoom:.48}),[active,setActive]=useState<Outcome|null>(null),[pointer,setPointer]=useState<Point|null>(null),[hover,setHover]=useState<number>();
 const [width,setWidth]=useState(340);
 const [previews,setPreviews]=useState<Record<string,string>>({});
 const imageIds=JSON.stringify([...new Set(sections.flatMap(s=>s.blocks.map(b=>b.image||'')).filter(Boolean))]);
 useEffect(()=>{let live=true;const ids=JSON.parse(imageIds) as string[];const tauri=(window as any).__TAURI__;
  void Promise.allSettled(ids.map(async id=>{if(id.startsWith('data:image/'))return [id,id];const response=await tauri?.core.invoke('get_recognition_image_preview',{imageId:id.replaceAll('\\','/').split('/').at(-1)});return [id,response?.src||''];})).then(results=>{if(live)setPreviews(Object.fromEntries(results.flatMap(r=>r.status==='fulfilled'?[r.value]:[])));});
  return()=>{live=false;};
 },[imageIds]);
 useEffect(()=>{const element=svg.current;if(!element)return;const observer=new ResizeObserver(()=>setWidth(element.clientWidth||340));observer.observe(element);return()=>observer.disconnect();},[]);
 const groups=useMemo(()=>sections.reduce<{section:CompanionSection;y:number;height:number}[]>((all,section)=>{
  const y=all.length?all.at(-1)!.y+all.at(-1)!.height+22:12;
  all.push({section,y,height:54+Math.max(1,Math.ceil(section.blocks.length/2))*240});return all;
 },[]),[sections]);
 const nodes=useMemo(()=>groups.flatMap(({section,y})=>section.blocks.map((block,index)=>({...block,section:section.name,x:278+index%2*258,y:y+48+Math.floor(index/2)*240}))),[groups]);
 const obstacles=useMemo(()=>[origin,...nodes.map(n=>({x:n.x,y:n.y,width:CARD_W,height:CARD_H}))],[nodes]);
 const existing=useMemo(()=>sections.flatMap(section=>(section.insertion?.edges||[]).map((edge,index)=>{
  const a=nodes.find(n=>n.order===edge.source),b=nodes.find(n=>n.order===edge.target);
  return a&&b?{key:`${section.id}-${index}`,label:edge.label,d:cardRoute({x:a.x+CARD_W,y:a.y+CARD_H/2},{x:b.x,y:b.y+CARD_H/2},obstacles)}:null;
 })).filter((edge):edge is NonNullable<typeof edge>=>!!edge),[sections,nodes,obstacles]);
 const connected=useMemo(()=>Object.fromEntries((['success','failure'] as const).map(outcome=>{const route=outcome==='success'?success:failure,target=nodes.find(n=>n.order===route.target?.order&&String(n.id||'')===route.target?.id);return [outcome,route.action==='ir_para_bloco'&&target?cardRoute(port(outcome),{x:target.x,y:target.y+CARD_H/2},obstacles):''];})),[nodes,obstacles,success.action,success.target?.order,success.target?.id,failure.action,failure.target?.order,failure.target?.id]);
 const world=(clientX:number,clientY:number)=>{const rect=svg.current!.getBoundingClientRect();return {x:(clientX-rect.left-view.x)/view.zoom,y:(clientY-rect.top-view.y)/view.zoom};};
 const hit=(p:Point)=>nodes.find(node=>p.x>=node.x-10&&p.x<=node.x+CARD_W+10&&p.y>=node.y-8&&p.y<=node.y+CARD_H+8);
 function connect(outcome:Outcome,node:typeof nodes[number]){if(disabled)return;onChange(outcome,{action:'ir_para_bloco',target:{order:node.order,id:node.id||''}});setActive(null);setPointer(null);setHover(undefined);}
 function reset(){setView({x:8,y:18,zoom:Math.min(.62,(width-18)/740)});setActive(null);setPointer(null);setHover(undefined);}
 function zoom(factor:number){setView(v=>{const next=Math.max(.25,Math.min(1.6,v.zoom*factor));return {zoom:next,x:width/2-(width/2-v.x)*next/v.zoom,y:150-(150-v.y)*next/v.zoom};});}
 function down(event:PointerEvent<SVGSVGElement>){
  if(disabled||event.button!==0)return;
  const element=event.target as Element,outcome=element.closest('[data-route-port]')?.getAttribute('data-route-port') as Outcome|null;
  if(element.closest('[data-route-node]')&&!outcome)return;
  const mode=outcome?'wire':'pan';drag.current={id:event.pointerId,mode,x:event.clientX,y:event.clientY,pan:{x:view.x,y:view.y},outcome:outcome||undefined};
  if(outcome){setActive(outcome);setPointer(world(event.clientX,event.clientY));}
  else{setActive(null);setPointer(null);setHover(undefined);}
  event.currentTarget.setPointerCapture(event.pointerId);event.preventDefault();
 }
 function move(event:PointerEvent<SVGSVGElement>){
  const current=drag.current;
  if(current?.id===event.pointerId&&current.mode==='pan'){setView(v=>({...v,x:current.pan.x+event.clientX-current.x,y:current.pan.y+event.clientY-current.y}));return;}
  if(active){const p=world(event.clientX,event.clientY);setPointer(p);setHover(hit(p)?.order);}
 }
 function up(event:PointerEvent<SVGSVGElement>){
  const current=drag.current;drag.current=null;
  if(current?.mode==='wire'&&current.outcome){const node=hit(world(event.clientX,event.clientY));if(node)connect(current.outcome,node);else setPointer(null);}
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
 }
 const routes={success,failure};
 return <section className="companion-route-map" aria-label="Ligações de reconhecimento">
  <div className="companion-route-toolbar"><span>Conecte os resultados</span><div><button type="button" aria-label="Diminuir mini mapa" onClick={()=>zoom(.8)}><Minus size={12}/></button><button type="button" aria-label="Ampliar mini mapa" onClick={()=>zoom(1.25)}><Plus size={12}/></button><button type="button" aria-label="Centralizar mini mapa" onClick={reset}><Maximize2 size={12}/></button><button type="button" aria-label="Atualizar ligações" disabled={disabled||loading} onClick={onRefresh}><RefreshCw size={12}/></button></div></div>
  <div className="companion-route-outcomes">{(['success','failure'] as const).map(outcome=><button type="button" data-outcome={outcome} aria-pressed={active===outcome} disabled={disabled} key={outcome} onClick={()=>{setActive(active===outcome?null:outcome);setPointer(null);}}><i/>{outcome==='success'?'Quando aparecer':'Se não aparecer'}</button>)}</div>
  <svg ref={svg} className="companion-route-canvas" height="292" role="group" aria-label="Mini mapa: arraste as saídas até um bloco" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null;setActive(null);setPointer(null);setHover(undefined);}} onKeyDown={event=>{if(event.key==='Escape'){setActive(null);setPointer(null);setHover(undefined);}}} onWheel={event=>{event.preventDefault();zoom(event.deltaY>0?.9:1.1);}}>
   <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
    <defs><linearGradient id="route-card-fill" x2="0" y2="1"><stop stopColor="#0e2530"/><stop offset="1" stopColor="#091320"/></linearGradient></defs>
    {groups.map(({section,y,height},index)=><g key={section.id} className="route-section" data-engine={section.engine}><rect x="250" y={y} width="478" height={height} rx="14"/><text className="route-section-number" x="266" y={y+16}>SEÇÃO {String(index+1).padStart(2,'0')} · {section.engine==='chrome'?'CHROME':'DESKTOP'}</text><text x="266" y={y+34}>{section.name.slice(0,40)}</text>{!section.blocks.length&&<text className="route-empty" x="278" y={y+100}>Seção vazia</text>}</g>)}
    {existing.map(edge=><path key={edge.key} className="route-existing" data-existing-link={edge.key} d={edge.d}><title>{edge.label}</title></path>)}
    <g className="route-origin"><rect className="route-card-shell" x={origin.x} y={origin.y} width={CARD_W} height={CARD_H} rx="14"/><rect className="route-card-number" x="28" y="78" width="23" height="18" rx="6"/><text className="route-card-order" x="35" y="91">+</text><rect className="route-card-badge" x="57" y="78" width="114" height="18" rx="9"/><text className="route-card-kind" x="66" y="90">NOVO BLOCO</text><rect className="route-preview-frame" x="28" y="104" width="144" height="82" rx="9"/>{image&&<image href={image} x="34" y="110" width="132" height="70" preserveAspectRatio="xMidYMid meet"/>}<text className="route-card-title" x="28" y="203">{title.slice(0,23)||'Seu novo bloco'}</text><text className="route-port-label" x="28" y="222">ENCONTRADO</text><text className="route-port-label" x="28" y="244">NÃO ENCONTRADO</text></g>
    {(['success','failure'] as const).map(outcome=>{const route=routes[outcome],target=nodes.find(n=>n.order===route.target?.order&&String(n.id||'')===route.target?.id),start=port(outcome);return <g key={outcome} data-outcome={outcome}>
     {connected[outcome]&&<path className="route-wire" d={connected[outcome]}/>}
     {active===outcome&&pointer&&<path className="route-wire is-dragging" d={curve(start,pointer)}/>}
     <g data-route-port={outcome} role="button" aria-label={outcome==='success'?'Conectar quando aparecer':'Conectar se não aparecer'} tabIndex={disabled?-1:0} aria-disabled={disabled} onKeyDown={event=>{if(!disabled&&(event.key==='Enter'||event.key===' ')){event.preventDefault();setActive(outcome);}}}><circle className="route-port-hit" cx={start.x} cy={start.y} r="19"/><circle className="route-port" cx={start.x} cy={start.y} r="7"/></g>
    </g>;})}
    {nodes.map(node=><g key={node.order} transform={`translate(${node.x},${node.y})`} data-route-node={node.order} data-hover={hover===node.order} role="button" tabIndex={disabled?-1:0} aria-label={`Ligar ao bloco ${node.order}: ${node.title}`} aria-disabled={disabled} onClick={()=>{if(active)connect(active,node);}} onKeyDown={event=>{if(active&&(event.key==='Enter'||event.key===' ')){event.preventDefault();connect(active,node);}}}>
     <rect className="route-card-shell" width={CARD_W} height={CARD_H} rx="14"/><rect className="route-card-number" x="10" y="10" width="23" height="18" rx="6"/><text className="route-card-order" x="14" y="23">{String(node.order).padStart(2,'0')}</text><rect className="route-card-badge" x="39" y="10" width="115" height="18" rx="9"/><text className="route-card-kind" x="46" y="22">{kindLabel(node.type)}</text><rect className="route-preview-frame" x="10" y="36" width="144" height="92" rx="9"/>
     {node.image&&previews[node.image]?<image href={previews[node.image]} x="16" y="42" width="132" height="80" preserveAspectRatio="xMidYMid meet"/>:<text className="route-preview-value" textAnchor="middle" x="82" y="80">{lines(node.keys?.length?node.keys.join(' + '):node.text||(!node.image?node.title:'Prévia indisponível'),19).map((line,index)=><tspan key={index} x="82" dy={index?16:0}>{line}</tspan>)}</text>}
     <text className="route-card-title" x="10" y="147">{lines(node.title,24).map((line,index)=><tspan key={index} x="10" dy={index?13:0}>{line}</tspan>)}</text><path className="route-card-divider" d="M10,168 H154"/><text className="route-card-footer" x="10" y="180">Conectar a este bloco</text><title>{node.title}</title><circle cx="0" cy={CARD_H/2} r="5"/><circle className="route-output-dot" cx={CARD_W} cy={CARD_H/2} r="4"/>
    </g>)}
   </g>
  </svg>
  <p className="companion-route-hint" role="status">{loading?'Atualizando mapa…':active?'Solte a corda no bloco de destino ou clique nele.':'Arraste uma saída até um bloco. Arraste o fundo para navegar.'}</p>
  {!nodes.length&&<p className="companion-route-hint">Ainda não há blocos de destino. Você pode continuar ou parar e conectar depois no mapa.</p>}
  <div className="companion-route-fallbacks">{(['success','failure'] as const).map(outcome=>{const route=routes[outcome],node=nodes.find(n=>n.order===route.target?.order&&String(n.id||'')===route.target?.id);return <div key={outcome} data-outcome={outcome}><span>{outcome==='success'?'Apareceu':'Não apareceu'}</span><strong>{route.action==='ir_para_bloco'?(node?`Bloco ${node.order} · ${node.title}`:'Destino removido · reconecte'):route.action==='parar'?'Parar automação':'Continuar'}</strong><div>{['continuar','parar'].map(action=><button type="button" key={action} disabled={disabled} aria-pressed={route.action===action} onClick={()=>{onChange(outcome,{action});setActive(null);setPointer(null);}}>{action==='continuar'?'Continuar':'Parar'}</button>)}</div></div>;})}</div>
 </section>;
}
