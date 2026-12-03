const statuses={idle:'Pronto para começar',running:'Em execução',done:'Processo concluído',failed:'Execução com falha',stopped:'Execução interrompida'};
export function mountLiveDisplay(root){
  root.innerHTML=`<div class="live-heading"><span><i></i> AO VIVO</span><strong data-live-name>Seu processo, em movimento</strong><small data-live-company></small></div><div class="live-card-space"><article class="live-card"><div class="live-card-top"><span data-live-order>—</span><span data-live-section>Seu fluxo</span></div><div class="live-media"><img data-live-image hidden alt="Referência do bloco atual"><div data-live-value>Pronto</div></div><h2 data-live-title>Aguardando execução</h2><p data-live-caption>Inicie a automação para acompanhar cada bloco.</p></article></div><div class="live-progress"><div><strong data-live-status>Pronto para começar</strong><span data-live-count></span><b data-live-percent>0%</b></div><div class="live-track" role="progressbar" aria-label="Progresso da execução" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><p data-live-detail>Os blocos aparecem conforme são executados.</p></div>`;
  let key='',pending=null,animation=null;
  const card=root.querySelector('.live-card');
  function draw(block={}){
    const text=(s,v)=>root.querySelector(s).textContent=v||'';
    text('[data-live-order]',block.order?String(block.order).padStart(2,'0'):'—');
    text('[data-live-section]',block.section||'Seu fluxo');text('[data-live-title]',block.title||'Aguardando execução');
    text('[data-live-caption]',block.caption||'');
    const img=root.querySelector('[data-live-image]'),value=root.querySelector('[data-live-value]');
    img.hidden=!block.image;value.hidden=!!block.image;
    if(block.image)img.src=block.image;else img.removeAttribute('src');
    img.onerror=()=>{img.hidden=true;value.hidden=false;};
    value.textContent=block.value||block.title||'Pronto';
  }
  return snapshot=>{
    const s=snapshot||{},b=s.block||{};
    root.dataset.mode=s.mode||'idle';
    root.querySelector('[data-live-name]').textContent=s.name||'Seu processo, em movimento';
    root.querySelector('[data-live-company]').textContent=s.company||'';
    root.querySelector('[data-live-status]').textContent=statuses[s.mode]||statuses.idle;
    const percent=Math.min(100,Math.max(0,Number(s.percent)||0));
    root.querySelector('[data-live-percent]').textContent=`${Math.round(percent)}%`;
    root.querySelector('[data-live-count]').textContent=s.total?`${s.current||0} de ${s.total}`:'';
    root.querySelector('[data-live-detail]').textContent=s.description||'Os blocos aparecem conforme são executados.';
    root.querySelector('.live-track span').style.width=`${percent}%`;
    root.querySelector('.live-track').setAttribute('aria-valuenow',String(Math.round(percent)));
    const next=JSON.stringify([s.run,s.current,b.order,b.title,b.image,b.value,b.section]);
    if(next===key)return;
    const first=!key;key=next;pending=b;
    animation?.cancel();
    if(first||matchMedia('(prefers-reduced-motion: reduce)').matches){draw(b);return;}
    animation=card.animate([{transform:'rotateY(0deg)',opacity:1},{transform:'rotateY(-88deg)',opacity:.15}],{duration:170,easing:'ease-in',fill:'forwards'});
    animation.onfinish=()=>{draw(pending);animation=card.animate([{transform:'rotateY(88deg)',opacity:.15},{transform:'rotateY(0deg)',opacity:1}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});};
  };
}

export function createLiveExecution({invoke,events,getSnapshot,isRunning,onError}){
  const root=document.querySelector('#liveDisplay');
  const render=mountLiveDisplay(root);
  let monitors=[],selected='',display='',started=false,lastEmit='';
  const executionSelects=()=>[...document.querySelectorAll('[data-execution-monitor]')];
  const output=document.querySelector('#liveDisplayMonitor');
  const message=document.querySelector('#liveScreenMessage');
  const read=(key)=>{try{return localStorage.getItem(key)||'';}catch{return '';}};
  selected=read('itsflow-execution-monitor');display=read('itsflow-display-monitor');
  const remember=()=>{try{localStorage.setItem('itsflow-execution-monitor',selected);localStorage.setItem('itsflow-display-monitor',display);}catch{}};
  function fill(){
    for(const select of executionSelects()){
      select.replaceChildren(new Option('Todas as telas (padrão)',''));
      for(const m of monitors)select.add(new Option(m.name+(m.primary?' · Principal':''),m.id));
      if(selected&&!monitors.some(m=>m.id===selected))select.add(new Option('Tela desconectada — escolha outra',selected));
      select.value=selected;select.disabled=isRunning();
    }
    output.replaceChildren();for(const m of monitors)output.add(new Option(m.name,m.id));output.value=display;
    message.textContent=selected&&selected===display?'Exibição e execução estão na mesma tela. Prefira telas diferentes para manter a referência visível.':monitors.length>1?'Escolha uma tela para executar e outra para acompanhar.':'Uma tela detectada. A janela ao vivo também pode ser usada neste monitor.';
  }
  async function refresh(){
    monitors=await invoke('execution_monitors');
    if(!monitors.some(m=>m.id===display))display=(monitors.find(m=>m.id!==selected&&!m.primary)||monitors[0])?.id||'';
    if(selected&&!monitors.some(m=>m.id===selected)){fill();message.textContent='A tela de execução foi desconectada. Escolha outra tela.';return false;}
    fill();return true;
  }
  for(const select of executionSelects())select.addEventListener('change',()=>{selected=select.value;remember();fill();});
  output.addEventListener('change',()=>{display=output.value;remember();fill();});
  document.querySelector('#liveRefreshScreens').addEventListener('click',()=>refresh().catch(onError));
  document.querySelector('#liveOpenDisplay').addEventListener('click',async()=>{
    try{if(!await refresh())throw Error('Selecione uma tela de execução disponível.');if(!display)throw Error('Nenhuma tela disponível.');if(!selected||selected===display)throw Error('Escolha telas diferentes para execução e exibição. Você pode acompanhar nesta aba usando uma única tela.');await invoke('open_execution_display',{monitorId:display});}catch(e){onError(e);}
  });
  async function init(){if(started)return;started=true;await events?.listen('execution-live-request',()=>publish(true));await refresh().catch(e=>{message.textContent=String(e.message||e);});publish();}
  function publish(force=false){
    const snapshot=getSnapshot();render(snapshot);for(const select of executionSelects())select.disabled=isRunning();
    document.querySelector('#liveStart').disabled=isRunning();document.querySelector('#liveStop').disabled=!isRunning();
    const signature=JSON.stringify(snapshot);if(force||signature!==lastEmit){lastEmit=signature;events?.emit('execution-live-state',snapshot).catch(()=>{});}
  }
  return {init,publish,async validate(){if(selected&&!await refresh())throw Error('A tela de execução foi desconectada. Escolha outra tela antes de iniciar.');},monitorContext(){const m=monitors.find(m=>m.id===selected);return m?{...m}:null;}};
}

async function initDisplayWindow(){
  const render=mountLiveDisplay(document.querySelector('#liveDisplay'));
  const api=window.__TAURI__;
  const unlisten=await api.event.listen('execution-live-state',e=>render(e.payload));
  await api.event.emit('execution-live-request');
  document.querySelector('#liveExit').addEventListener('click',()=>api.window.getCurrentWindow().close());
  document.addEventListener('keydown',e=>{if(e.key==='Escape')api.window.getCurrentWindow().setFullscreen(false);if(e.key==='F11'){e.preventDefault();const w=api.window.getCurrentWindow();w.isFullscreen().then(v=>w.setFullscreen(!v));}});
  window.addEventListener('beforeunload',unlisten,{once:true});
}
if(document.body.dataset.liveWindow==='true')initDisplayWindow().catch(e=>{document.querySelector('[data-live-detail]').textContent=String(e.message||e);});
