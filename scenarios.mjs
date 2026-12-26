// Controlled injections, unrelated to any real target. Values in ppt.
export function simulate(seed,kind='single'){
  if(!['clean','single','double','flat','noise','artifact'].includes(kind))throw Error('scenario')
  let x=seed>>>0
  const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
  const period=2.15+rng()*1.45,epoch=rng()*period
  const rows=[],hits=[]
  const phase=t=>Math.abs(t-epoch-Math.round((t-epoch)/period)*period)
  for(let i=0;i<2;i++){
    let t
    do{t=3+rng()*23}while(phase(t)<.18||hits.some(v=>Math.abs(v-t)<3))
    hits.push(t)
  }
  for(let i=0;i<=1440;i++){
    const t=(i+rng()*.08)/48
    if(rng()<.07||(t>11.5&&t<12.3))continue
    let y=(rng()+rng()+rng()-1.5)*1.2
    if(['clean','single','double'].includes(kind)&&phase(t)<1/24)y-=5
    if(['single','double','artifact'].includes(kind)&&Math.abs(t-hits[0])<1/24)y-=80
    if(kind==='double'&&Math.abs(t-hits[1])<1/24)y-=80
    rows.push([t,kind==='flat'?0:y])
  }
  return {seed,period,epoch,hits,rows}
}
