// Monitor selection belongs to assisted execution, independently of any display tab.
export function createExecutionMonitors({invoke,isRunning,onError}){
  let monitors=[],selected='',started=false;
  try{selected=localStorage.getItem('itsflow-execution-monitor')||'';}catch{}
  const selects=()=>[...document.querySelectorAll('[data-execution-monitor]')];
  function publish(){for(const select of selects())select.disabled=isRunning();}
  function fill(){
    for(const select of selects()){
      select.replaceChildren(new Option('Todas as telas (padrão)',''));
      for(const m of monitors)select.add(new Option(m.name+(m.primary?' · Principal':''),m.id));
      if(selected&&!monitors.some(m=>m.id===selected))select.add(new Option('Tela desconectada — escolha outra',selected));
      select.value=selected;
    }
    publish();
  }
  async function refresh(){monitors=await invoke('execution_monitors');fill();return !selected||monitors.some(m=>m.id===selected);}
  async function init(){
    if(started)return;started=true;
    for(const select of selects())select.addEventListener('change',()=>{selected=select.value;try{localStorage.setItem('itsflow-execution-monitor',selected);}catch{}fill();});
    document.querySelector('#assistRefreshScreens')?.addEventListener('click',()=>refresh().then(ok=>{if(!ok)throw Error('A tela de execução foi desconectada. Escolha outra tela.');}).catch(onError));
    await refresh();
  }
  return {init,publish,async validate(){if(selected&&!await refresh())throw Error('A tela de execução foi desconectada. Escolha outra tela antes de iniciar.');},monitorContext(){const m=monitors.find(m=>m.id===selected);return m?{...m}:null;}};
}
