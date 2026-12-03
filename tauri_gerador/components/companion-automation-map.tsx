import {useMemo,useRef,useState,type PointerEvent} from 'react';
import {Maximize2,Minus,Plus} from 'lucide-react';
import type {CompanionSection} from './companion-section-map';
import {cardRoute} from '../lib/companion-route-path';

export function CompanionAutomationMap({sections}:{sections:CompanionSection[]}){
 const [view,setView]=useState({x:8,y:8,zoom:.8}),drag=useRef<{id:number;x:number;y:number;ox:number;oy:number}|null>(null);
 const groups=useMemo(()=>sections.reduce<{section:CompanionSection;y:number;height:number}[]>((all,section)=>{
  const y=all.length?all.at(-1)!.y+all.at(-1)!.height+20:8;
  all.push({section,y,height:44+Math.max(1,Math.ceil(section.blocks.length/3))*84});return all;
 },[]),[sections]);
 const nodes=useMemo(()=>groups.flatMap(({section,y})=>section.blocks.map((block,index)=>({...block,x:22+index%3*118,y:y+37+Math.floor(index/3)*84}))),[groups]);
 const paths=useMemo(()=>sections.flatMap(section=>(section.insertion?.edges||[]).map((edge,index)=>{
  const a=nodes.find(n=>n.order===edge.source),b=nodes.find(n=>n.order===edge.target);if(!a||!b)return null;
  return {id:`${section.id}-${index}`,label:edge.label,failure:/falha|não|nao/i.test(edge.label),d:cardRoute({x:a.x+88,y:a.y+29},{x:b.x,y:b.y+29},nodes.map(n=>({x:n.x,y:n.y,width:88,height:58})))};
 })).filter((p):p is NonNullable<typeof p>=>!!p),[nodes,sections]);
 function zoom(f:number){setView(v=>{const z=Math.max(.35,Math.min(1.8,v.zoom*f));return {zoom:z,x:165-(165-v.x)*z/v.zoom,y:94-(94-v.y)*z/v.zoom};});}
 function down(e:PointerEvent<SVGSVGElement>){if(e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,ox:view.x,oy:view.y};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();}
 return <div className="companion-automation-map">
  <div className="companion-automation-map-toolbar"><span>MAPA DA AUTOMAÇÃO</span><div><button type="button" aria-label="Diminuir mapa da automação" onClick={()=>zoom(.8)}><Minus size={11}/></button><button type="button" aria-label="Ampliar mapa da automação" onClick={()=>zoom(1.25)}><Plus size={11}/></button><button type="button" aria-label="Centralizar mapa da automação" onClick={()=>setView({x:8,y:8,zoom:.8})}><Maximize2 size={11}/></button></div></div>
  <svg height="204" role="img" aria-label="Mapa simplificado das seções e blocos" onPointerDown={down} onPointerMove={e=>{const d=drag.current;if(d?.id===e.pointerId)setView(v=>({...v,x:d.ox+e.clientX-d.x,y:d.oy+e.clientY-d.y}));}} onPointerUp={e=>{drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onPointerCancel={()=>{drag.current=null;}} onWheel={e=>{e.preventDefault();zoom(e.deltaY>0?.9:1.1);}}>
   <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
    {groups.map(({section,y,height},i)=><g className="automation-preview-section" data-engine={section.engine||'desktop'} key={section.id}><rect x="5" y={y} width="358" height={height} rx="10"/><text x="17" y={y+15} className="automation-preview-engine">SEÇÃO {String(i+1).padStart(2,'0')} · {section.engine==='chrome'?'CHROME':'DESKTOP'}</text><text x="17" y={y+29}>{section.name.slice(0,46)}</text>{!section.blocks.length&&<text className="automation-preview-empty" x="123" y={y+72}>Seção vazia</text>}</g>)}
    {paths.map(p=><path key={p.id} className="automation-preview-link" data-failure={p.failure} d={p.d}><title>{p.label}</title></path>)}
    {nodes.map(n=><g key={n.order} transform={`translate(${n.x} ${n.y})`} className="automation-preview-node"><rect width="88" height="58" rx="8"/><text x="7" y="13" className="automation-preview-order">{String(n.order).padStart(2,'0')}</text><text x="27" y="13" className="automation-preview-type">{n.type?.includes('imagem')||n.type?.includes('ocr')?'RECONHECER':n.type==='texto_livre'?'TEXTO':n.type==='tecla'?'TECLA':'BLOCO'}</text><text x="7" y="31">{n.title.slice(0,16)}</text>{n.title.length>16&&<text x="7" y="43">{n.title.slice(16,30)}{n.title.length>30?'…':''}</text>}<title>Bloco {n.order} · {n.title}</title></g>)}
   </g>
  </svg><small>Arraste para navegar · Role para ampliar</small>
 </div>;
}
