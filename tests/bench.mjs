import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'
import {parse,search} from '../engine.mjs'
import {simulate} from '../scenarios.mjs'
const pilot=process.argv.includes('--pilot')
const rows=parse(readFileSync(new URL('../tres.csv',import.meta.url),'utf8'))
assert.equal(rows.length,1410)
const times=[]
let real
for(let i=0;i<=20;i++){
  const start=performance.now()
  const r=search(rows)
  times.push(performance.now()-start)
  assert(Math.abs(r.robust.period-2.47063)<.01 && Math.abs(r.ordinary.period-2.47063)<.01)
  real={n:rows.length,cells:r.cells,ordinary:r.ordinary.period,robust:r.robust.period,events:r.robust.events.length,
    pair:r.pair.period,pairScore:r.pair.pair,score:r.ordinary.ordinary,floor:r.robust.robust}
}
const sorted=times.slice(1).sort((a,b)=>a-b)
const timing={cold:times[0],p95:sorted[18],median:(sorted[9]+sorted[10])/2,times}
assert(timing.p95<3000)
const cases=[],summary={}
for(const kind of ['clean','single','double','noise','flat','artifact']){
  const hasSignal=['clean','single','double'].includes(kind)
  const count=hasSignal?40:kind==='flat'?1:8
  const out=summary[kind]={count,ordinaryHits:hasSignal?0:null,robustHits:hasSignal?0:null,pairHits:hasSignal?0:null,ordinaryNull:0,robustNull:0,pairNull:0}
  for(let i=0;i<count;i++){
    const seed=((pilot?7:982451653)+Math.imul(i,2654435761))>>>0
    const {rows,period}=simulate(seed,kind)
    const result=search(rows)
    const sample={seed,kind,truth:hasSignal?period:null}
    for(const name of ['ordinary','robust','pair']){
      const pick=result[name]
      if(!pick)out[name+'Null']++
      if(hasSignal&&pick&&Math.abs(pick.period-period)<=.015)out[name+'Hits']++
      sample[name]=pick?.period??null
      sample[name+'Score']=pick?.[name]??null
    }
    cases.push(sample)
  }
  console.error(kind,out)
}
console.log(JSON.stringify({environment:{node:process.version,cpu:cpus()[0].model,platform:process.platform},real,timing,summary,cases},null,2))
assert(summary.single.robustHits>=32 && summary.single.robustHits>summary.single.ordinaryHits)
assert.equal(summary.flat.robustNull,1)
assert(Math.abs(real.pair-2.47063)<.01)
assert(summary.double.pairHits>=32&&summary.clean.pairHits>=36)
// A rerun must reproduce every non-timing field in the published holdout.
if(!pilot){
  const saved=JSON.parse(readFileSync(new URL('../results.json',import.meta.url)))
  assert.deepEqual(cases,saved.cases)
  assert.deepEqual(summary,saved.summary)
  assert.deepEqual(real,saved.real)
}
