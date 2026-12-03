// Map physical Windows monitors to Chrome's logical display coordinates.
export function resolveExecutionDisplay(m,displays){
  const active=displays.filter(d=>d.isEnabled!==false&&d.activeState!=='inactive');
  const candidates=active.filter(d=>!!d.isPrimary===!!m.primary);
  if(candidates.length===1)return candidates[0];
  const sized=candidates.filter(d=>Math.abs(d.bounds.width-m.logical_width)<3&&Math.abs(d.bounds.height-m.logical_height)<3);
  if(sized.length===1)return sized[0];
  const sorted=[...active].sort((a,b)=>a.bounds.left-b.bounds.left||a.bounds.top-b.bounds.top);
  const ranked=sorted[m.layout_rank];
  if(active.length===m.display_count&&ranked&&candidates.includes(ranked)&&sized.includes(ranked))return ranked;
  throw new Error('A configuração de telas mudou. Atualize a lista no Studio antes de executar.');
}
