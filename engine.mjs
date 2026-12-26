// Times in days, flux deviations in parts per thousand. No interpolation.
function prepare(rows){
  if(!Array.isArray(rows)||rows.length<1||rows.length>20000)throw Error('size')
  const t=new Float64Array(rows.length), sum=new Float64Array(rows.length+1)
  for(let i=0;i<rows.length;i++){
    const row=rows[i]
    if(!Array.isArray(row)||row.length!==2||!row.every(Number.isFinite)||
        Math.abs(row[0])>1e7||Math.abs(row[1])>1e5)throw Error('range')
    if(i&&row[0]<=t[i-1])throw Error('order')
    t[i]=row[0]
  }
  const offset=rows.map(r=>r[1]).sort((a,b)=>a-b)[rows.length>>1]
  let correction=0
  for(let i=0;i<rows.length;i++){
    const y=(rows[i][1]-offset)-correction
    sum[i+1]=sum[i]+y
    correction=(sum[i+1]-sum[i])-y
  }
  return {t,sum,offset}
}
export function parse(text){
  if(typeof text!=='string'||text.length>1500000)throw Error('size')
  const lines=text.trim().split(/\r?\n/)
  if(lines.shift()?.trim()!=='day,ppt')throw Error('header')
  const rows=lines.map(line=>line.split(',').map(cell=>{
    if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(cell.trim()))throw Error('number')
    return Number(cell)
  }))
  prepare(rows)
  return rows
}
function lower(t,x){
  let a=0,b=t.length
  while(a<b){
    const i=(a+b)>>>1
    if(t[i]<x)a=i+1
    else b=i
  }
  return a
}
function gain(n,s,m,out){
  const v=n>0 && m>0 ? Math.max(0,out-s/n)*Math.sqrt(n*m/(n+m)) : 0
  return v>1e-9?v:0
}
function scratch(n){
  return {counts:new Int32Array(n),sums:new Float64Array(n),bins:new Int32Array(n+1),
    best:new Int32Array(n),second:new Int32Array(n),ordinary:0,robust:0,pair:0}
}
// Cache each observed visit's sufficient statistics, then refit in O(1) per deletion.
function score(data,p,e,d,tmp,detail,cursors){
  const {t,sum,offset}=data
  const first=Math.floor((t[0]-e)/p),last=Math.ceil((t[t.length-1]-e)/p)
  const half=d/2
  let count=0,inside=0,k=0
  for(let cycle=first;cycle<=last;cycle++){
    const center=e+cycle*p
    let a,b
    if(cursors){
      // For a fixed period each cycle moves only to the right as phase increases.
      // Trial epochs belong to [start,start+p), hence cycle >= -1.
      const j=2*(cycle+1)
      a=cursors[j]
      b=cursors[j+1]
      while(a<t.length && t[a]<center-half)a++
      while(b<t.length && t[b]<center+half)b++
      cursors[j]=a;cursors[j+1]=b
    }else{
      a=lower(t,center-half);b=lower(t,center+half)
    }
    if(b===a)continue
    tmp.counts[k]=b-a
    tmp.sums[k]=sum[b]-sum[a]
    count+=b-a;inside+=tmp.sums[k]
    if(detail)detail.push({center,n:b-a,first:a,end:b,mean:offset+tmp.sums[k]/(b-a)})
    k++
  }
  const m=t.length-count, out=m?(sum[t.length]-inside)/m:0
  tmp.ordinary=gain(count,inside,m,out)
  let floor=Infinity
  for(let i=0;i<k;i++){
    const after=gain(count-tmp.counts[i],inside-tmp.sums[i],m,out)
    if(after<floor)floor=after
    if(detail){
      detail[i].after=after
      detail[i].depth=m?offset+out-detail[i].mean:null
    }
  }
  tmp.robust=k>=3?floor:0
  // For the same number of removed rows the denominator is constant.
  // The smallest removed flux sum leaves the shallowest dip. Keep the
  // two lowest-sum visits in each size class, then try all class pairs.
  let x=-1,y=-1,pair=Infinity
  if(k>=4){
    let classes=0
    for(let i=0;i<k;i++){
      const size=tmp.counts[i], slot=tmp.bins[size]-1
      if(slot<0){
        tmp.bins[size]=classes+1
        tmp.best[classes]=i
        tmp.second[classes++]=-1
      }else if(tmp.sums[i]<tmp.sums[tmp.best[slot]]){
        tmp.second[slot]=tmp.best[slot]
        tmp.best[slot]=i
      }else if(tmp.second[slot]<0||tmp.sums[i]<tmp.sums[tmp.second[slot]])tmp.second[slot]=i
    }
    for(let u=0;u<classes;u++){
      const i=tmp.best[u]
      tmp.bins[tmp.counts[i]]=0
      for(let v=u;v<classes;v++){
        const j=u===v?tmp.second[u]:tmp.best[v]
        if(j<0)continue
        const f=gain(count-tmp.counts[i]-tmp.counts[j],inside-(tmp.sums[i]+tmp.sums[j]),m,out)
        if(f<pair){pair=f;x=i;y=j}
      }
    }
  }
  tmp.pair=k>=4?pair:0
  if(detail)return {pair:tmp.pair,weakestPair:x<0?[]:[x,y],period:p,epoch:e,duration:d,ordinary:tmp.ordinary,robust:tmp.robust,
    inCount:count,outCount:m,expected:last-first+1-
      Number(e+first*p+half<=t[0])-Number(e+last*p-half>t.at(-1)),
    depth:count&&m?out-inside/count:null,events:detail}
}
export function trial(rows,period,epoch,duration){
  const data=prepare(rows)
  if(![period,epoch,duration].every(Number.isFinite)||period<1e-5||period>1e7||
     duration<1e-7||duration>=period||Math.abs(epoch)>1e7||
     (data.t.at(-1)-data.t[0])/period>100000)throw Error('trial')
  return score(data,period,epoch,duration,scratch(rows.length),[])
}
export function search(rows,hours=2){
  const data=prepare(rows),start=data.t[0],span=data.t.at(-1)-start
  if(!Number.isFinite(hours)||hours<1||hours>5)throw Error('hours')
  if(rows.length<24||span<5)throw Error('span')
  const d=hours/24, low=1/5.5,high=1/1.5
  const steps=Math.ceil((high-low)*4*span*5.5/d)
  if(steps>10000)throw Error('budget')
  const grid=[]
  let cost=0,cells=0
  for(let i=0;i<=steps;i++){
    const p=1/(high-(high-low)*i/steps), phases=Math.ceil(4*p/d)
    cost+=phases*(Math.ceil(span/p)+3)
    if(cost>1.2e7)throw Error('budget')
    grid.push({p,phases});cells+=phases
  }
  const tmp=scratch(rows.length),profile=[]
  let ordinary=null,robust=null,pair=null
  for(const {p,phases} of grid){
    const cursors=new Uint32Array(2*(Math.ceil(span/p)+4))
    for(let k=-1;k<=Math.ceil(span/p);k++){
      const begin=lower(data.t,start+k*p-d/2)
      cursors[2*(k+1)]=begin;cursors[2*(k+1)+1]=begin
    }
    const best={period:p,ordinary:0,robust:0,epochOrdinary:start,epochRobust:start,pair:0,epochPair:start}
    for(let j=0;j<phases;j++){
      const e=start+p*j/phases
      score(data,p,e,d,tmp,null,cursors)
      if(tmp.ordinary>best.ordinary){best.ordinary=tmp.ordinary;best.epochOrdinary=e}
      if(tmp.pair>best.pair){best.pair=tmp.pair;best.epochPair=e}
      if(tmp.robust>best.robust){best.robust=tmp.robust;best.epochRobust=e}
    }
    if(best.pair>(pair?.pair??0))pair=best
    profile.push(best)
    if(best.ordinary>(ordinary?.ordinary??0))ordinary=best
    if(best.robust>(robust?.robust??0))robust=best
  }
  // Four windows may not even fit near the long-period edge on short records.
  const shortSpan=span<3*5.5
  return {hours,cells,windowsBudget:cost,profile,span,shortSpan,
    pair:pair&&trial(rows,pair.period,pair.epochPair,d),
    ordinary:ordinary&&trial(rows,ordinary.period,ordinary.epochOrdinary,d),
    robust:robust&&trial(rows,robust.period,robust.epochRobust,d)}
}
