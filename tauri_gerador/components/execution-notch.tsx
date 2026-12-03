import {useEffect,useRef,useState} from 'react';
import {AIThinkingOrb} from './ui/ai-thiking-orb-and-input';

type Feedback={phase:string;engine?:string;order?:number;title?:string;recognition?:boolean;validation?:boolean;preview_src?:string|null};
const labels:Record<string,string>={starting:'Preparando automação…',running:'Executando bloco…',searching:'Tentando reconhecer…',validation:'Validando condição…',found:'Bloco encontrado',not_found:'Bloco não encontrado',failed:'Falha na execução',done:'Automação concluída',stopped:'Execução interrompida'};
export function ExecutionNotch(){
 const [entering,setEntering]=useState(true),[revision,setRevision]=useState(0),[state,setState]=useState<Feedback>();
 const [failedPreview,setFailedPreview]=useState('');
 const lastStart=useRef<number|null>(null),current=useRef<Feedback|undefined>(undefined),appliedAt=useRef(0),pending=useRef<Feedback|undefined>(undefined),hold=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>{
  const surface=window as any;
  function apply(next:Feedback){current.current=next;appliedAt.current=Date.now();setState(next);}
  surface.updateExecutionNotch=(next:Feedback)=>{
   if(!next||!labels[next.phase])return;
   const settled=current.current&&['found','not_found'].includes(current.current.phase),terminal=['done','failed','stopped'].includes(next.phase);
   if(settled&&!terminal&&Date.now()-appliedAt.current<650){pending.current=next;if(!hold.current)hold.current=setTimeout(()=>{hold.current=undefined;if(pending.current){apply(pending.current);pending.current=undefined;}},650-(Date.now()-appliedAt.current));return;}
   if(hold.current){clearTimeout(hold.current);hold.current=undefined;}pending.current=undefined;apply(next);
  };
  surface.startExecutionNotch=(generation=Date.now())=>{
   if(lastStart.current===generation)return;
   lastStart.current=generation;
   document.body.classList.remove('execution-leave');setEntering(true);setRevision(v=>v+1);
   if(surface.__itsflowExecutionState)surface.updateExecutionNotch(surface.__itsflowExecutionState);
  };
  // Native entry can arrive before React mounts; replay that request exactly once.
  if(surface.__itsflowExecutionStart!=null)surface.startExecutionNotch(surface.__itsflowExecutionStart);
  else if(surface.__itsflowExecutionState)surface.updateExecutionNotch(surface.__itsflowExecutionState);
  return()=>{if(hold.current)clearTimeout(hold.current);delete surface.startExecutionNotch;delete surface.updateExecutionNotch;};
 },[]);
 useEffect(()=>{const timer=setTimeout(()=>setEntering(false),2200);return()=>clearTimeout(timer);},[revision]);
 const phase=state?.phase||'running',engine=state?.engine==='chrome'?'Chrome':state?.engine==='pending'?'Preparando':'Desktop';
 const text=state?(phase==='found'&&!state.recognition?'Bloco concluído':labels[phase]):entering?'Entrando no Desktop…':'Executando no Desktop';
 return <div className="execution-notch" role="status" aria-live="polite" data-phase={phase} data-engine={state?.engine||'desktop'}>
  <AIThinkingOrb size={54} active={!['found','not_found','failed','done','stopped'].includes(phase)} completed={phase==='found'||phase==='done'} />
  <span><strong>Sync <em>{engine}{state?.order?` · Bloco ${String(state.order).padStart(2,'0')}`:''}</em></strong><small key={text}>{text}</small>{state?.title&&<p title={state.title}>{state.title}</p>}</span>
  {state?.preview_src&&state.preview_src!==failedPreview&&/^data:image\//.test(state.preview_src)&&<div className="execution-notch-preview" key={state.preview_src}><img src={state.preview_src} alt={`Alvo do bloco ${state.order||''}`} onError={()=>setFailedPreview(state.preview_src||'')}/></div>}
  <i aria-hidden="true" />
 </div>;
}
