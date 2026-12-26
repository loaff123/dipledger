import {parse,trial} from './engine.mjs'
import {simulate} from './scenarios.mjs'
import {fold,periodogram} from './charts.mjs'
const $=id=>document.getElementById(id)
const copy={
 short:['Short record. Requiring four observed visits can hide long periods. Start with all visits.','观测跨度较短。要求四个有观测的窗口可能漏掉长周期，请先看全部事件。'],

 full:['Full phase','整个周期'],zoom:['Transit detail','凌星局部'],
 note:['The pair minimises the refitted score at this period and phase. Its visits may be genuine transits.','此处选择让当前周期和相位重拟合分数最低的一对事件。它们也可能是真实凌星。'],
 few:['Too few observed windows for this rule.','有观测的窗口不足，当前评分规则不适用。'],

 tag:['Light curves / transit audit','光变曲线 / 凌星核查'],title:['Does the dip repeat?','变暗会重复出现吗？'],
 intro:['Take out one or two visits and see which period still fits the data.','去掉一次或两次观测事件，看看哪个周期仍符合数据。'],
 save:['↓  Audit JSON','↓  导出 JSON'],source:['Light curve','光变曲线'],duration:['Box width (h)','窗口时长（小时）'],
 upload:['Open CSV','打开 CSV'],ordinary:['All visits','全部事件'],robust:['Worst single removal','剔除一次后的最低分'],pair:['Worst pair removal','剔除两次后的最低分'],
 fold:['Folded light curve','折叠光变曲线'],box:['In window','窗口内'],other:['Outside','窗口外'],held:['Removed','已剔除'],
 spectrum:['Period search','周期搜索'],rank:['Best score over phases for the active method. Use the slider to inspect other periods.','每个周期显示所选方法在各相位中的最高分。拖动滑块探索其他周期。'],
 inspect:['Trial period','试验周期'],peak:['Return to peak','回到峰值'],read:['How to read this','解读结果'],
 warning:['Noise also has peaks. A rank alone cannot establish a detection or a planet.','噪声同样有峰值。仅凭排名无法认定检测到信号或发现行星。'],
 events:['Event ledger','事件明细'],pick:['Remove up to two visits. Only the score below is refitted. The period and phase stay fixed.','可剔除最多两次事件。下方分数重新拟合，周期和相位保持不变。'],
 worst:['Show worst pair','查看最不利的一对'],clear:['Restore','恢复'],table:['After = score without that visit alone','末列为只剔除该事件后的分数'],
 omit:['Omit','剔除'],time:['Day','日'],depth:['Depth (ppt)','深度 (ppt)'],after:['After','余分'],
 method:['Scoring & CSV format','评分与 CSV 格式'],
 how:['Each card selects a different ranking rule across the same period and phase grid. The ordinary score is the square root of the reduction in squared residuals for a downward box, in ppt. The other two maximise the minimum refitted score after removing any one or any two observed windows. They require three and four observed windows respectively. Only samples inside an omitted window are removed.','三张卡片在相同周期和相位网格上采用不同排名。普通分数为向下箱形拟合减少的残差平方和的平方根，单位为 ppt。其余两项分别将剔除任一次或任两次事件后重拟合的最低分最大化，至少需要三次或四次有观测的事件。剔除仅涉及窗口内的观测。'],
 format:['Use a UTF-8 CSV with header day,ppt and strictly increasing times in days. Flux is a signed deviation from baseline in parts per thousand. Uploads stay in this tab. Use 24–20,000 samples, at least five days and at most 1.5 MB. Shorten long series if the search exceeds its work limit.','使用 UTF-8 CSV，首行为 day,ppt。时间以日为单位严格递增，亮度为相对基线的千分偏差。文件仅在本标签页处理。要求 24–20,000 个观测点，跨度至少五天，文件不超过 1.5 MB。如超出计算上限，请缩短时间范围。'],
 example:['Download example CSV','下载示例 CSV'],credit:['Kepler Q1 observations · NASA / MAST / STScI','Kepler 第一季度观测 · NASA / MAST / STScI'],
 data:['Data and credits','数据与署名'],working:['Scanning periods…','正在扫描周期…'],
 invalid:['Cannot read this input. Check CSV format, order, span and search limits.','无法处理输入，请检查 CSV 格式、时间顺序、跨度和计算规模。'],
 budget:['Search budget exceeded. Shorten the series or increase the box width.','超过计算上限。请缩短序列或增大窗口。'],
 none:['No positive score','没有正分候选'],single:['Simulation · one artefact','模拟 · 一次异常'],double:['Simulation · two artefacts','模拟 · 两次异常'],
 noise:['Simulation · noise only','模拟 · 纯噪声'],local:['Local CSV','本地 CSV'],score:['Score','分数'],
 hourAxis:['Hours from centre','距中心的小时数'],dayAxis:['Period (days)','周期（日）'],live:['Computed here','本地计算'],
 observed:['Observed','实测'],unknown:['Local CSV. No reference period supplied.','本地 CSV 无参考周期。'],
 noSignal:['Seed 7 contains noise only. Any selected signal is spurious.','种子 7 仅含噪声，选中的信号均为误报。'],
 failed:['Computation unavailable. Check the static server and module files.','无法计算。请检查静态服务和模块文件。']
}
const refs={tres:['TrES-2 b',2.47063],k4:['Kepler-4 b',3.21366],k6:['Kepler-6 b',3.234699],k7:['Kepler-7 b',4.885489]}
const methods=['ordinary','robust','pair']
const epochKey={ordinary:'epochOrdinary',robust:'epochRobust',pair:'epochPair'}
let full=false,zh=0,active='pair',index=0,selected=new Set(),model,current,worker,request=0,local,busy=false,notice=''
const t=k=>copy[k][zh], days=x=>x.toFixed(5)+(zh?' 日':' d')
const name=k=>refs[k]?t('observed')+' · '+refs[k][0]:t(k)
function translate(){
  document.documentElement.lang=zh?'zh-CN':'en'
  $('language').textContent=zh?'English':'简体中文'
  document.querySelectorAll('[data-k]').forEach(e=>e.textContent=t(e.dataset.k))
  const old=$('source').value
  $('source').replaceChildren(...[...Object.keys(refs),'single','double','noise',...(local?['local']:[])].map(k=>new Option(name(k),k)))
  $('source').value=old||'tres'
}
function status(){
  $('save').disabled=busy||!current
  $('limit').hidden=busy||!current?.result.shortSpan
  $('output').hidden=busy||!model
  $('empty').hidden=busy||!current||!!model
  $('error').textContent=notice?t(notice):''
  $('status').textContent=busy?t('working'):!current?'':name(current.key)+' · '+t('live')+' · '+
    current.rows.length+(zh?' 个点 · ':' samples · ')+current.result.cells.toLocaleString(zh?'zh':'en')+(zh?' 个试验':' trials')
}
function reject(reason){
  notice=reason;busy=false
  if(current){$('source').value=current.key;$('duration').value=current.result.hours}
  status()
}
async function run(key,rows){
  const token=++request
  if(worker)worker.terminate()
  busy=true;notice='';status()
  const hours=Number($('duration').value)
  try{
    if(!rows){
      if(refs[key]) rows=parse(await (await fetch('./'+key+'.csv')).text())
      else if(key==='local')rows=local
      else rows=simulate(7,key).rows
    }
    if(request!==token)return
    worker=new Worker('./worker.mjs',{type:'module'})
    worker.onmessage=({data})=>{
      if(request!==token)return
      worker.terminate()
      if(data.error)return reject(data.error==='budget'?'budget':'invalid')
      current={rows,key,result:data.result}
      if(key==='local'){local=rows;translate()}
      $('source').value=key;busy=false;notice=''
      const first=(data.result.shortSpan?methods:['pair','robust','ordinary']).find(k=>current.result[k])
      selected.clear();full=false
      if(!first){active=null;model=null;status();return}
      model=current.result[first]
      status();choose(first)
    }
    worker.onerror=()=>{if(token===request)reject('failed')}
    worker.postMessage({rows,hours})
  }catch{if(request===token)reject('failed')}
}
function choose(k){
  active=k
  const {result}=current
  const winner=result[k]
  const j=result.profile.findIndex(p=>p.period===winner.period)
  index=j
  $('period').max=result.profile.length-1
  $('period').value=j
  inspect()
}
function inspect(){
  selected.clear()
  const {rows,result}=current,p=result.profile[index]
  model=trial(rows,p.period,p[epochKey[active]],result.hours/24)
  render()
}
function render(){
  const {key,result}=current
  const restore=document.activeElement?.dataset?.method
  $('board').replaceChildren()
  for(const k of methods){
    const button=document.createElement('button'),main=document.createElement('strong'),score=document.createElement('span')
    button.dataset.method=k
    button.setAttribute('aria-pressed',active===k)
    button.textContent=t(k)
    const candidate=result[k]
    button.disabled=!candidate
    main.textContent=candidate?days(candidate.period):'—'
    score.textContent=candidate?t('score')+' '+candidate[k].toFixed(2):t('none')
    button.append(main,score);button.onclick=()=>choose(k);$('board').append(button)
    if(restore===k)button.focus({preventScroll:true})
  }
  $('day').textContent=days(model.period)
  $('rule').textContent=model.events.length<({pair:4,robust:3,ordinary:1})[active]?t('few'):t(active)+' · '+t('score')+' '+model[active].toFixed(3)
  $('period').setAttribute('aria-valuetext',days(model.period))
  const value=model.depth===null?'—':model.depth.toFixed(3)+' ppt'
  $('summary').textContent=days(model.period)+' · '+model.events.length+'/'+model.expected+(zh?' 个窗口有观测 · 深度 ':' windows observed · depth ')+value
  $('context').textContent=refs[key]?(zh?'目录参考周期 ':'Catalogue reference ')+days(refs[key][1])+
    (zh?'。当前绝对偏差 ':' · Absolute difference ')+Math.round(Math.abs(refs[key][1]-model.period)*86400)+' s':
    key==='local'?t('unknown'):key==='noise'?t('noSignal'):
    (zh?'种子 7 的已知模拟周期 ':'Seed 7 · Injected period ')+days(simulate(7,key).period)
  $('rows').replaceChildren()
  for(const [i,e] of model.events.entries()){
    const tr=document.createElement('tr'),cb=document.createElement('input')
    cb.type='checkbox';cb.checked=selected.has(i)
    cb.setAttribute('aria-label',t('omit')+' '+e.center.toFixed(4))
    cb.onchange=()=>{if(cb.checked)selected.add(i);else selected.delete(i);update()}
    tr.insertCell().append(cb)
    for(const v of [e.center.toFixed(3),e.n,e.depth?.toFixed(2)??'—',e.after.toFixed(2)])tr.insertCell().textContent=v
    $('rows').append(tr)
  }
  $('worst').disabled=!model.weakestPair.length
  update()
}
function held(){
  const omit=new Set()
  for(const i of selected){
    const event=model.events[i]
    for(let j=event.first;j<event.end;j++)omit.add(j)
  }
  return omit
}
function refit(){
  const omit=held(),keep=current.rows.filter((_,i)=>!omit.has(i))
  return keep.length?trial(keep,model.period,model.epoch,model.duration).ordinary:0
}
function update(){
  for(const cb of $('rows').querySelectorAll('input'))cb.disabled=selected.size===2&&!cb.checked
  $('change').textContent=t('score')+' '+model.ordinary.toFixed(3)+' → '+refit().toFixed(3)+' · '+selected.size+(zh?' 次剔除':' removed')
  draw()
}
function draw(){
  if(!model)return
  $('curve').setAttribute('aria-label',t('fold')+' · '+$('summary').textContent)
  $('profile').setAttribute('aria-label',t('spectrum')+' · '+t(active)+' · '+t('score')+' '+model[active].toFixed(3))
  $('extent').textContent=t(full?'zoom':'full')
  fold($('curve'),current.rows,model,held(),t('hourAxis')+' · Y (ppt)',full)
  periodogram($('profile'),current.result.profile,active,index,t('dayAxis'))
}
$('source').onchange=()=>run($('source').value)
$('duration').onchange=()=>run($('source').value)
$('period').oninput=()=>{index=Number($('period').value);inspect()}
$('extent').onclick=()=>{full=!full;draw()}
$('peak').onclick=()=>choose(active)
$('language').onclick=()=>{zh=1-zh;translate();status();if(model)render()}
$('clear').onclick=()=>{selected.clear();render()}
$('worst').onclick=()=>{selected=new Set(model.weakestPair);render()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value=''
  if(!f)return
  const id=++request;worker?.terminate();busy=true;notice='';status()
  try{
    if(f.size>1500000)throw Error()
    const rows=parse(await f.text())
    if(id===request)run('local',rows)
  }catch{if(id===request)reject('invalid')}
}
$('save').onclick=()=>{
  const a=document.createElement('a')
  const body={source:current.key,seed:['single','double','noise'].includes(current.key)?7:null,
    units:'days, ppt',ranking:active,selected:model,removed:[...selected],refitScore:model?refit():null,...current.result}
  a.download='dipledger.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(body)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
window.addEventListener('resize',draw)
translate();run('tres')
