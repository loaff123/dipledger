// Sensitivity checks. Identical cadences and phases, with one assumption broken per scenario.
import {simulate} from '../scenarios.mjs'
import {search} from '../engine.mjs'
import {performance} from 'node:perf_hooks'
const methods=['ordinary','robust','pair']
const size=20000
const start=performance.now()
const max=search(Array.from({length:size},(_,i)=>[i/(size-1)*90,Math.sin(i)]),5)
const duration=performance.now()-start
const cases=[],summary={}
for(const kind of ['thirdDefect','redNoise','shortBaseline']){
  const totals=summary[kind]={ordinary:0,robust:0,pair:0,n:12}
  for(let i=0;i<totals.n;i++){
    const seed=1729+97531*i
    const {rows,hits,period,epoch}=simulate(seed,kind==='thirdDefect'?'double':'clean')
    const event=Array.from({length:20},(_,j)=>5.2+j*.96)
      .find(v=>Math.abs(v-epoch-period*Math.round((v-epoch)/period))>.2&&hits.every(t=>Math.abs(t-v)>1))
    let state=seed,drift=0
    const sample=rows.filter(([t])=>kind!=='shortBaseline'||t<8).map(([t,f])=>{
      state=(Math.imul(1664525,state)+1013904223)>>>0
      drift=.94*drift+(state/2**32-.5)*3.6
      if(kind==='redNoise')f+=drift
      if(kind==='thirdDefect'&&Math.abs(t-event)<1/24)f-=80
      return [t,f]
    })
    const r=search(sample)
    const record={seed,kind,period}
    for(const name of methods){
      const p=r[name]?.period??null
      record[name]=p
      if(p!==null&&Math.abs(p-period)<=.015)totals[name]++
    }
    cases.push(record)
  }
}
console.log(JSON.stringify({size,duration,cells:max.cells,summary,cases},null,2))
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const previous=JSON.parse(readFileSync(new URL('../stress.json',import.meta.url)))
assert.deepEqual(summary,previous.summary)
assert.deepEqual(cases,previous.cases)
