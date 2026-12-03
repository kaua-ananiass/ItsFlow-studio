import {useEffect,useRef,useState} from 'react';
import {Layers,Play,RefreshCw,Search} from 'lucide-react';
import {CompanionAutomationMap} from './companion-automation-map';
import type {CompanionSection} from './companion-section-map';

type Automation={id:string;nome:string;descricao?:string;categoria?:string;active?:boolean;command_count:number;sequence_count?:number;section_count?:number;vezes_executada?:number;atualizado_em?:string;ultima_execucao?:string};
type Preview={automation:Automation;revision:string;sections:CompanionSection[]};
type Props={busy:boolean;onLaunching:(active:boolean)=>void};
const tauri=(window as any).__TAURI__;
const date=(value?:string)=>{if(!value)return 'Nunca executada';const result=new Date(value);return Number.isNaN(result.valueOf())?'—':result.toLocaleDateString('pt-BR');};
function AutomationCard({item,flipped,disabled,launching,onFlip,onRun}:{item:Automation;flipped:boolean;disabled:boolean;launching:boolean;onFlip:()=>void;onRun:(revision?:string)=>void}){
 const [preview,setPreview]=useState<Preview>(),[loading,setLoading]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  if(!flipped)return;let live=true;setLoading(true);setError('');setPreview(undefined);
  void tauri.core.invoke('desktop_assistant_action',{request:{op:'automation_preview',id:item.id}}).then((data:Preview)=>{if(live)setPreview(data);}).catch((e:unknown)=>{if(live)setError(String(e));}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[flipped,item.id,item.atualizado_em]);
 const canRun=!disabled&&item.command_count>0;
 return <article className={`automation-library-card companion-automation-card${flipped?' is-flipped':''}${item.active?' is-active':''}`} data-automation-id={item.id} data-library-theme={item.categoria?.toLowerCase().includes('chrome')?'cyan':'blue'}>
  <div className="automation-library-card-stage">
   <section className="automation-library-card-face automation-library-card-front" aria-hidden={flipped} inert={flipped}>
    <div className="automation-library-top"><div><p className="panel-kicker">{item.categoria||'Outros'}</p><h3>{item.nome}</h3></div><div className="automation-library-top-side">{item.active&&<span className="library-active-chip">Em edição</span>}<button type="button" className="launcher-flip-trigger" disabled={disabled} aria-label={`Ver mapa de ${item.nome}`} onClick={onFlip}>Virar <Layers size={10}/></button></div></div>
    <p className="automation-library-description">{item.descricao||'Sem descrição curta.'}</p>
    <div className="automation-library-quick-meta">{[['Comandos',item.command_count],['Sequências',item.sequence_count??1],['Seções',item.section_count??0],['Execuções',item.vezes_executada??0]].map(([label,value])=><span key={label}><small>{label}</small><strong>{value}</strong></span>)}</div>
    <div className="automation-library-front-footer"><span>Atualizada: {date(item.atualizado_em)}</span><span>Última: {date(item.ultima_execucao)}</span></div>
    <div className="automation-library-actions"><button type="button" className="companion-automation-map-button" disabled={disabled} onClick={onFlip}><Layers size={12}/>Ver mapa</button><button type="button" className="companion-automation-run" aria-label={`Executar ${item.nome}`} disabled={!canRun} onClick={()=>onRun()}><Play size={12}/>{launching?'Iniciando…':'Executar'}</button></div>
   </section>
   <section className="automation-library-card-face automation-library-card-back" aria-hidden={!flipped} inert={!flipped}>
    <div className="automation-library-top"><div><p className="panel-kicker">{item.categoria||'Outros'}</p><h3>{item.nome}</h3></div><button type="button" className="launcher-flip-trigger" disabled={disabled} aria-label={`Voltar ao card ${item.nome}`} onClick={onFlip}>Voltar</button></div>
    {loading?<div className="companion-automation-map-loading" role="status"><RefreshCw size={17}/>Carregando mapa…</div>:error?<p className="companion-automation-card-error" role="alert">{error}</p>:preview?<CompanionAutomationMap sections={preview.sections}/>:null}
    {preview&&<p className="companion-automation-summary">{preview.sections.length} seções · {preview.sections.reduce((total,s)=>total+s.blocks.length,0)} blocos · {preview.sections.some(s=>s.engine==='chrome')?'Chrome':'Desktop'}{preview.sections.some(s=>s.engine==='chrome')&&preview.sections.some(s=>s.engine!=='chrome')?' + Desktop':''}</p>}
    <div className="automation-library-actions"><button type="button" className="companion-automation-run" aria-label={`Executar ${item.nome} pelo mapa`} disabled={!canRun||loading||!preview||!!error} onClick={()=>onRun(preview?.revision)}><Play size={12}/>{launching?'Iniciando…':'Executar automação'}</button></div>
   </section>
  </div>
 </article>;
}

export function CompanionAutomations({busy,onLaunching}:Props){
 const [items,setItems]=useState<Automation[]>([]),[query,setQuery]=useState(''),[flipped,setFlipped]=useState<string>(),[loading,setLoading]=useState(false),[launching,setLaunching]=useState<string>(),[error,setError]=useState(''),[running,setRunning]=useState(false);
 const live=useRef(true),launchLock=useRef(false);
 async function refresh(){setLoading(true);setError('');try{const data=await tauri.core.invoke('desktop_assistant_action',{request:{op:'automation_catalog'}});if(live.current){setItems(data.items||[]);setFlipped(undefined);}}catch(e){if(live.current)setError(String(e));}finally{if(live.current)setLoading(false);}}
 useEffect(()=>{live.current=true;let off:(()=>void)|undefined;
  void refresh();void tauri.core.invoke('get_test_execution_state').then((s:{running:boolean})=>{if(live.current)setRunning(!!s.running);}).catch(()=>{});
  void tauri.event.listen('test-execution-state',(event:{payload:{running:boolean}})=>{if(live.current)setRunning(!!event.payload.running);}).then((unlisten:()=>void)=>{if(live.current)off=unlisten;else unlisten();});
  return()=>{live.current=false;off?.();};
 },[]);
 async function run(item:Automation,revision?:string){
  if(busy||launchLock.current||running||!item.command_count)return;
  launchLock.current=true;setLaunching(item.id);setError('');onLaunching(true);
  try{await tauri.core.invoke('desktop_assistant_action',{request:{op:'automation_run',id:item.id,...(revision?{revision}:{})}});}
  catch(e){if(live.current)setError(String(e));}
  finally{launchLock.current=false;if(live.current)setLaunching(undefined);onLaunching(false);}
 }
 const disabled=busy||!!launching||running;
 const filtered=items.filter(item=>`${item.nome} ${item.categoria||''} ${item.descricao||''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 return <section className="companion-automations" aria-label="Biblioteca de automações do assistente">
  <header className="companion-automations-heading"><div><small>SEUS PROCESSOS</small><h2>Automações</h2></div><button type="button" title="Atualizar automações" aria-label="Atualizar automações" disabled={disabled||loading} onClick={()=>void refresh()}><RefreshCw size={15}/></button></header>
  <label className="companion-automations-search"><Search size={13}/><input aria-label="Buscar automação no assistente" placeholder="Buscar automação…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  {running&&<p className="companion-automation-notice" role="status">Uma automação está em execução. Acompanhe pelo notch.</p>}
  {error&&<p className="companion-automation-card-error" role="alert">{error}</p>}
  {loading&&<p className="companion-automation-notice" role="status">Carregando suas automações…</p>}
  {!loading&&!filtered.length&&<p className="companion-automation-notice">{query?'Nenhuma automação encontrada.':'Salve uma automação no Studio para vê-la aqui.'}</p>}
  <div className="companion-automation-grid">{filtered.map(item=><AutomationCard key={item.id} item={item} disabled={disabled} launching={launching===item.id} flipped={flipped===item.id} onFlip={()=>setFlipped(flipped===item.id?undefined:item.id)} onRun={revision=>void run(item,revision)}/>)}</div>
 </section>;
}
