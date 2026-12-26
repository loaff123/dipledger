// Canvas traces have textual alternatives in the summary and event table.
function frame(canvas,lo,hi,y0,y1,xLabel,format){
  const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio)
  canvas.width=width*dpr;canvas.height=height*dpr
  const c=canvas.getContext('2d')
  c.scale(dpr,dpr)
  const x=v=>62+(width-82)*(v-lo)/(hi-lo)
  const y=v=>16+(height-62)*(1-(v-y0)/(y1-y0))
  c.font='12px system-ui';c.textBaseline='middle'
  c.strokeStyle='#343852';c.fillStyle='#bec4dd'
  for(let i=0;i<=4;i++){
    const v=y0+(y1-y0)*i/4
    c.textAlign='right';c.fillText(v.toFixed(Math.abs(v)>100?0:2),54,y(v))
    c.beginPath();c.moveTo(62,y(v));c.lineTo(width-20,y(v));c.stroke()
    const t=lo+(hi-lo)*i/4
    c.textAlign='center';c.fillText(format(t),x(t),height-32)
  }
  c.fillText(xLabel,(width+42)/2,height-10)
  return {x,y,c}
}
export function fold(canvas,rows,model,held,label,full){
  const {period:p,epoch:e,duration:d}=model
  const inTransit=new Uint8Array(rows.length)
  for(const e of model.events)inTransit.fill(1,e.first,e.end)
  const limit=full?12*p:48*d
  const points=rows.map(([t,f],i)=>{
    const h=t-e-Math.round((t-e)/p)*p
    return [h*24,f,held.has(i)?2:inTransit[i]]
  }).filter(([h])=>full||Math.abs(h)<=limit)
  const values=points.map(a=>a[1])
  const lo=values.length?Math.min(...values):0,hi=values.length?Math.max(...values):1
  const pad=Math.max(.001,(hi-lo)*.1)
  const {x,y,c}=frame(canvas,-limit,limit,lo-pad,hi+pad,label,t=>t.toFixed(0))
  c.fillStyle='#9be5da0f'
  c.fillRect(x(-12*d),16,x(12*d)-x(-12*d),canvas.clientHeight-62)
  c.strokeStyle='#85cdc5';c.setLineDash([4,5])
  for(const t of [-12*d,12*d]){
    c.beginPath();c.moveTo(x(t),16);c.lineTo(x(t),canvas.clientHeight-46);c.stroke()
  }
  for(let j=0;j<3;j++){
    c.fillStyle=['#b2bbefaa','#9be5da','#ffc18e'][j]
    for(const [h,f,k] of points)if(k===j){
      c.beginPath();c.arc(x(h),y(f),k===2?4:k===1?3:2.1,0,Math.PI*2);c.fill()
    }
  }
}
export function periodogram(canvas,profile,method,index,label){
  const top=Math.max(.001,...profile.map(v=>v[method]))
  const {x,y,c}=frame(canvas,1.5,5.5,0,top*1.05,label,t=>t.toFixed(1))
  c.beginPath()
  for(const v of profile)c.lineTo(x(v.period),y(v[method]))
  c.strokeStyle='#9be5da';c.lineWidth=1.3;c.stroke()
  const p=profile[index]
  c.strokeStyle='#ffc18e';c.beginPath();c.moveTo(x(p.period),16);c.lineTo(x(p.period),y(0));c.stroke()
  c.fillStyle='#ffc18e';c.beginPath();c.arc(x(p.period),y(p[method]),4,0,Math.PI*2);c.fill()
}
